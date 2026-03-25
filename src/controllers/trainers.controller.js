const User = require('../models/User');
const Trainer = require('../models/Trainer');
const Member = require('../models/Member');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/trainers
// @access Admin
const getAllTrainers = async (req, res) => {
  try {
    const trainers = await Trainer.find()
      .populate('userId', 'fullName email phone avatarUrl isActive');

    const trainersWithCount = await Promise.all(
      trainers.map(async (trainer) => {
        const memberCount = await Member.countDocuments({ trainerId: trainer._id });
        return { ...trainer.toObject(), memberCount };
      })
    );

    return sendSuccess(res, 200, 'Trainers fetched', { trainers: trainersWithCount });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/trainers/me
// @access Trainer
const getMyTrainerProfile = async (req, res) => {
  try {
    const trainer = await Trainer.findOne({ userId: req.user.id })
      .populate('userId', 'fullName email phone avatarUrl');

    if (!trainer) {
      return sendError(res, 404, 'Trainer profile not found');
    }

    const memberCount = await Member.countDocuments({ trainerId: trainer._id });

    return sendSuccess(res, 200, 'Trainer profile fetched', {
      trainer: { ...trainer.toObject(), memberCount },
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/trainers/me/dashboard
// @access Trainer
const getTrainerDashboard = async (req, res) => {
  try {
    const trainer = await Trainer.findOne({ userId: req.user.id });
    if (!trainer) {
      return sendError(res, 404, 'Trainer not found');
    }

    const members = await Member.find({ trainerId: trainer._id })
      .populate('userId', 'fullName email avatarUrl')
      .populate('activeWorkoutPlanId', 'title planType');

    const membersWithNoPlan = members.filter((m) => !m.activeWorkoutPlanId);

    return sendSuccess(res, 200, 'Dashboard fetched', {
      totalMembers: members.length,
      membersWithNoPlan: membersWithNoPlan.length,
      members,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/trainers/me/members
// @access Trainer, Admin
const getMyMembers = async (req, res) => {
  try {
    const trainer = await Trainer.findOne({ userId: req.user.id });
    if (!trainer) {
      return sendError(res, 404, 'Trainer not found');
    }

    const members = await Member.find({ trainerId: trainer._id })
      .populate('userId', 'fullName email phone avatarUrl')
      .populate('activeWorkoutPlanId', 'title planType')
      .populate('activeMembershipId', 'endDate planType');

    return sendSuccess(res, 200, 'Members fetched', { members });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/trainers/:id
// @access Admin
const getTrainerById = async (req, res) => {
  try {
    const trainer = await Trainer.findById(req.params.id)
      .populate('userId', 'fullName email phone avatarUrl isActive');

    if (!trainer) {
      return sendError(res, 404, 'Trainer not found');
    }

    const members = await Member.find({ trainerId: trainer._id })
      .populate('userId', 'fullName email avatarUrl');

    return sendSuccess(res, 200, 'Trainer fetched', {
      trainer,
      members,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/trainers
// @access Admin
const createTrainer = async (req, res) => {
  try {
    const { fullName, email, password, phone, specialization, bio } = req.body;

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
      role: 'trainer',
    });

    const trainer = await Trainer.create({
      userId: user._id,
      specialization,
      bio,
    });

    return sendSuccess(res, 201, 'Trainer created successfully', { trainer });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/trainers/me
// @access Trainer
const updateMyTrainerProfile = async (req, res) => {
  try {
    const { fullName, phone, specialization, bio } = req.body;

    const trainer = await Trainer.findOne({ userId: req.user.id });
    if (!trainer) {
      return sendError(res, 404, 'Trainer not found');
    }

    await User.findByIdAndUpdate(req.user.id, { fullName, phone });

    trainer.specialization = specialization || trainer.specialization;
    trainer.bio = bio || trainer.bio;
    await trainer.save();

    return sendSuccess(res, 200, 'Profile updated', { trainer });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/trainers/:id
// @access Admin
const updateTrainer = async (req, res) => {
  try {
    const { fullName, phone, specialization, bio } = req.body;

    const trainer = await Trainer.findById(req.params.id);
    if (!trainer) {
      return sendError(res, 404, 'Trainer not found');
    }

    await User.findByIdAndUpdate(trainer.userId, { fullName, phone });

    trainer.specialization = specialization || trainer.specialization;
    trainer.bio = bio || trainer.bio;
    await trainer.save();

    return sendSuccess(res, 200, 'Trainer updated', { trainer });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/trainers/:id/deactivate
// @access Admin
const deactivateTrainer = async (req, res) => {
  try {
    const trainer = await Trainer.findById(req.params.id);
    if (!trainer) {
      return sendError(res, 404, 'Trainer not found');
    }

    trainer.isActive = false;
    await trainer.save();
    await User.findByIdAndUpdate(trainer.userId, { isActive: false });

    return sendSuccess(res, 200, 'Trainer deactivated');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/trainers/:id/reactivate
// @access Admin
const reactivateTrainer = async (req, res) => {
  try {
    const trainer = await Trainer.findById(req.params.id);
    if (!trainer) {
      return sendError(res, 404, 'Trainer not found');
    }

    trainer.isActive = true;
    await trainer.save();
    await User.findByIdAndUpdate(trainer.userId, { isActive: true });

    return sendSuccess(res, 200, 'Trainer reactivated');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getAllTrainers,
  getMyTrainerProfile,
  getTrainerDashboard,
  getMyMembers,
  getTrainerById,
  createTrainer,
  updateMyTrainerProfile,
  updateTrainer,
  deactivateTrainer,
  reactivateTrainer,
};