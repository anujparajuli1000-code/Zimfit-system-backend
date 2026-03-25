const User = require('../models/User');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');
const { generateAccessToken, generateRefreshToken } = require('../utils/generateToken');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const jwt = require('jsonwebtoken');

const generateMemberCode = async () => {
  const count = await Member.countDocuments();
  return `ZIM${String(count + 1).padStart(3, '0')}`;
};

const register = async (req, res) => {
  try {
    const { fullName, email, password, phone, role } = req.body;

    if (!fullName || !email || !password) {
      return sendError(res, 400, 'Full name, email and password are required');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendError(res, 400, 'User with this email already exists');
    }

    const user = await User.create({
      fullName,
      email,
      passwordHash: password,
      phone,
      role: role || 'member',
    });

    if (user.role === 'member') {
      const memberCode = await generateMemberCode();
      await Member.create({
        userId: user._id,
        memberCode,
      });
    }

    if (user.role === 'trainer') {
      await Trainer.create({
        userId: user._id,
      });
    }

    const accessToken = generateAccessToken({
      id: user._id,
      role: user.role,
    });

    const refreshToken = generateRefreshToken({
      id: user._id,
      role: user.role,
    });

    user.refreshToken = refreshToken;
    await user.save();

    return sendSuccess(res, 201, 'Account created successfully', {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, 'Email and password are required');
    }

    const user = await User.findOne({ email });
    if (!user) {
      return sendError(res, 401, 'Invalid email or password');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'Your account has been deactivated. Contact admin.');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 401, 'Invalid email or password');
    }

    const accessToken = generateAccessToken({
      id: user._id,
      role: user.role,
    });

    const refreshToken = generateRefreshToken({
      id: user._id,
      role: user.role,
    });

    user.refreshToken = refreshToken;
    await user.save();

    let profileId = null;
    if (user.role === 'member') {
      const member = await Member.findOne({ userId: user._id });
      profileId = member?._id;
    }
    if (user.role === 'trainer') {
      const trainer = await Trainer.findOne({ userId: user._id });
      profileId = trainer?._id;
    }

    return sendSuccess(res, 200, 'Login successful', {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        profileId,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return sendError(res, 400, 'Refresh token is required');
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return sendError(res, 401, 'Invalid or expired refresh token');
    }

    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return sendError(res, 401, 'Invalid refresh token');
    }

    const newAccessToken = generateAccessToken({
      id: user._id,
      role: user.role,
    });

    return sendSuccess(res, 200, 'Token refreshed', {
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

const logout = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user) {
      user.refreshToken = null;
      await user.save();
    }
    return sendSuccess(res, 200, 'Logged out successfully');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash -refreshToken');
    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    let profile = null;
    if (user.role === 'member') {
      profile = await Member.findOne({ userId: user._id });
    }
    if (user.role === 'trainer') {
      profile = await Trainer.findOne({ userId: user._id });
    }

    return sendSuccess(res, 200, 'User fetched', {
      user,
      profile,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return sendError(res, 400, 'Current password and new password are required');
    }

    const user = await User.findById(req.user.id);
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return sendError(res, 401, 'Current password is incorrect');
    }

    user.passwordHash = newPassword;
    await user.save();

    return sendSuccess(res, 200, 'Password changed successfully');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

const resetPassword = async (req, res) => {
  try {
    const { userId, newPassword } = req.body;

    if (!userId || !newPassword) {
      return sendError(res, 400, 'User ID and new password are required');
    }

    const user = await User.findById(userId);
    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    user.passwordHash = newPassword;
    await user.save();

    return sendSuccess(res, 200, 'Password reset successfully');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  getMe,
  changePassword,
  resetPassword,
};