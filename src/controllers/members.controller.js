const User = require('../models/User');
const Member = require('../models/Member');
const Membership = require('../models/Membership');
const WorkoutLog = require('../models/WorkoutLog');
const AttendanceLog = require('../models/AttendanceLog');
const BodyStat = require('../models/BodyStat');
const Notification = require('../models/Notification');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const bcrypt = require('bcryptjs');
const WorkoutPlan = require('../models/WorkoutPlan');

const generateMemberCode = async () => {
  const count = await Member.countDocuments();
  return `ZIM${String(count + 1).padStart(3, '0')}`;
};

// @route  GET /api/members
// @access Admin
const getAllMembers = async (req, res) => {
  try {
    const { search, status } = req.query;

    let members = await Member.find()
      .populate('userId', 'fullName email phone avatarUrl isActive')
      .populate('trainerId', 'userId')
      .populate('activeMembershipId')
      .populate('activeWorkoutPlanId', 'title planType');

    if (search) {
      const s = search.toLowerCase();
      members = members.filter(
        (m) =>
          m.userId?.fullName?.toLowerCase().includes(s) ||
          m.userId?.email?.toLowerCase().includes(s) ||
          m.userId?.phone?.toLowerCase().includes(s) ||
          m.memberCode?.toLowerCase().includes(s)
      );
    }

    if (status === 'active') {
      members = members.filter((m) => {
        if (!m.activeMembershipId) return false;
        return new Date(m.activeMembershipId.endDate) > new Date();
      });
    } else if (status === 'expired') {
      members = members.filter((m) => {
        if (!m.activeMembershipId) return true;
        return new Date(m.activeMembershipId.endDate) <= new Date();
      });
    } else if (status === 'expiring') {
      const sevenDays = new Date();
      sevenDays.setDate(sevenDays.getDate() + 7);
      members = members.filter((m) => {
        if (!m.activeMembershipId) return false;
        const end = new Date(m.activeMembershipId.endDate);
        return end > new Date() && end <= sevenDays;
      });
    }

    return sendSuccess(res, 200, 'Members fetched', { members });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me
// @access Member
const getMyProfile = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id })
      .populate('userId', 'fullName email phone avatarUrl')
      .populate('trainerId')
      .populate('activeMembershipId')
      .populate('activeWorkoutPlanId', 'title planType durationDays');

    if (!member) {
      return sendError(res, 404, 'Member profile not found');
    }

    return sendSuccess(res, 200, 'Profile fetched', { member });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me/dashboard
// @access Member
const getMyDashboard = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id })
      .populate('userId', 'fullName email avatarUrl')
      .populate('activeMembershipId')
      .populate('activeWorkoutPlanId', 'title planType durationDays')
      .populate({
        path: 'trainerId',
        populate: { path: 'userId', select: 'fullName avatarUrl' },
      });

    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const sessionsThisMonth = await WorkoutLog.countDocuments({
      memberId: member._id,
      logDate: { $gte: startOfMonth },
      status: 'completed',
    });

    const attendanceLogs = await AttendanceLog.find({
      memberId: member._id,
    }).sort({ checkInTime: -1 });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const checkedInToday = attendanceLogs.some(
      (log) => new Date(log.checkInTime) >= todayStart
    );

    let streak = 0;
    const uniqueDays = [
      ...new Set(
        attendanceLogs.map((l) =>
          new Date(l.checkInTime).toDateString()
        )
      ),
    ];
    for (let i = 0; i < uniqueDays.length; i++) {
      const expected = new Date();
      expected.setDate(expected.getDate() - i);
      if (uniqueDays[i] === expected.toDateString()) {
        streak++;
      } else {
        break;
      }
    }

    let daysLeft = null;
    if (member.activeMembershipId) {
      const diff =
        new Date(member.activeMembershipId.endDate) - new Date();
      daysLeft = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    }

    let today = null;
    let activePlanId = member.activeWorkoutPlanId?._id;

    if (!activePlanId) {
      const defaultPlan = await WorkoutPlan.findOne({ planType: 'default', isActive: true });
      if (defaultPlan) activePlanId = defaultPlan._id;
    }

    if (activePlanId) {
      const plan = await WorkoutPlan.findById(activePlanId);
      if (plan) {
        const lastLog = await WorkoutLog.findOne({ memberId: member._id })
          .sort({ createdAt: -1 });

        let nextDayNumber = 1;
        if (lastLog) {
          nextDayNumber = (lastLog.dayNumberCompleted % plan.durationDays) + 1;
        }

        const WorkoutDay = require('../models/WorkoutDay');
        const day = await WorkoutDay.findOne({
          workoutPlanId: activePlanId,
          dayNumber: nextDayNumber,
        }).populate('exercises.exerciseId');

        today = { plan, day, dayNumber: nextDayNumber };
      }
    }

    return sendSuccess(res, 200, 'Dashboard fetched', {
      member,
      stats: {
        sessionsThisMonth,
        streak,
        checkedInToday,
        daysLeft,
        totalVisits: attendanceLogs.length,
      },
      today,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/:id
// @access Admin, Trainer (own members)
const getMemberById = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id)
      .populate('userId', 'fullName email phone avatarUrl isActive')
      .populate('activeMembershipId')
      .populate('activeWorkoutPlanId', 'title planType durationDays')
      .populate({
        path: 'trainerId',
        populate: { path: 'userId', select: 'fullName avatarUrl' },
      });

    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    if (req.user.role === 'trainer') {
      const { Trainer } = require('../models/Trainer');
      const trainer = await Trainer.findOne({ userId: req.user.id });
      if (!trainer || member.trainerId?.toString() !== trainer._id.toString()) {
        return sendError(res, 403, 'Access denied');
      }
    }

    return sendSuccess(res, 200, 'Member fetched', { member });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/members
// @access Admin
const createMember = async (req, res) => {
  try {
    const { fullName, email, password, phone, dateOfBirth, gender, fitnessGoal } = req.body;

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
      role: 'member',
    });

    const memberCode = await generateMemberCode();

    const member = await Member.create({
      userId: user._id,
      memberCode,
      dateOfBirth,
      gender,
      fitnessGoal,
    });

    await Notification.create({
      userId: user._id,
      title: 'Welcome to ZimFit!',
      message: 'Your account has been created. Start your fitness journey today.',
    });

    return sendSuccess(res, 201, 'Member created successfully', { member });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/members/me
// @access Member
const updateMyProfile = async (req, res) => {
  try {
    const { fullName, phone, dateOfBirth, gender, fitnessGoal } = req.body;

    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const userUpdate = {};
    if (fullName) userUpdate.fullName = fullName;
    if (phone) userUpdate.phone = phone;

    await User.findByIdAndUpdate(req.user.id, userUpdate, { new: true });

    if (dateOfBirth) member.dateOfBirth = dateOfBirth;
    if (gender) member.gender = gender;
    if (fitnessGoal) member.fitnessGoal = fitnessGoal;
    await member.save();

    const updatedMember = await Member.findOne({ userId: req.user.id })
      .populate('userId', 'fullName email phone avatarUrl');

    return sendSuccess(res, 200, 'Profile updated successfully', { member: updatedMember });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/members/:id
// @access Admin
const updateMember = async (req, res) => {
  try {
    const { fullName, phone, dateOfBirth, gender, fitnessGoal } = req.body;

    const member = await Member.findById(req.params.id);
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    await User.findByIdAndUpdate(member.userId, { fullName, phone });

    member.dateOfBirth = dateOfBirth || member.dateOfBirth;
    member.gender = gender || member.gender;
    member.fitnessGoal = fitnessGoal || member.fitnessGoal;
    await member.save();

    return sendSuccess(res, 200, 'Member updated successfully', { member });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/members/:id/deactivate
// @access Admin
const deactivateMember = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    await User.findByIdAndUpdate(member.userId, { isActive: false });

    return sendSuccess(res, 200, 'Member deactivated successfully');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/members/:id/reactivate
// @access Admin
const reactivateMember = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    await User.findByIdAndUpdate(member.userId, { isActive: true });

    return sendSuccess(res, 200, 'Member reactivated successfully');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/members/:id/assign-trainer
// @access Admin
const assignTrainer = async (req, res) => {
  try {
    const { trainerId } = req.body;

    const member = await Member.findById(req.params.id);
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    member.trainerId = trainerId;
    await member.save();

    await Notification.create({
      userId: member.userId,
      title: 'Trainer assigned',
      message: 'A trainer has been assigned to you. Check your profile.',
    });

    return sendSuccess(res, 200, 'Trainer assigned successfully', { member });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/members/:id/remove-trainer
// @access Admin
const removeTrainer = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    member.trainerId = null;
    await member.save();

    return sendSuccess(res, 200, 'Trainer removed successfully');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/members/:id/assign-plan
// @access Admin, Trainer
const assignPlan = async (req, res) => {
  try {
    const { workoutPlanId } = req.body;

    const member = await Member.findById(req.params.id);
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    member.activeWorkoutPlanId = workoutPlanId;
    await member.save();

    await Notification.create({
      userId: member.userId,
      title: 'New workout plan assigned',
      message: 'A new workout plan has been assigned to you. Check your workout tab.',
    });

    return sendSuccess(res, 200, 'Plan assigned successfully', { member });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/members/me/active-plan
// @access Member
const setMyActivePlan = async (req, res) => {
  try {
    const { workoutPlanId } = req.body;

    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    member.activeWorkoutPlanId = workoutPlanId;
    await member.save();

    return sendSuccess(res, 200, 'Active plan updated', { member });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me/membership
// @access Member
const getMyMembership = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id })
      .populate('activeMembershipId');

    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    return sendSuccess(res, 200, 'Membership fetched', {
      membership: member.activeMembershipId,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me/trainer
// @access Member
const getMyTrainer = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id })
      .populate({
        path: 'trainerId',
        populate: { path: 'userId', select: 'fullName email phone avatarUrl' },
      });

    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    return sendSuccess(res, 200, 'Trainer fetched', {
      trainer: member.trainerId,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me/streak
// @access Member
const getMyStreak = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const logs = await AttendanceLog.find({ memberId: member._id })
      .sort({ checkInTime: -1 });

    const uniqueDays = [
      ...new Set(logs.map((l) => new Date(l.checkInTime).toDateString())),
    ];

    let streak = 0;
    for (let i = 0; i < uniqueDays.length; i++) {
      const expected = new Date();
      expected.setDate(expected.getDate() - i);
      if (uniqueDays[i] === expected.toDateString()) {
        streak++;
      } else {
        break;
      }
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const visitsThisMonth = logs.filter(
      (l) => new Date(l.checkInTime) >= startOfMonth
    ).length;

    return sendSuccess(res, 200, 'Streak fetched', {
      streak,
      totalVisits: logs.length,
      visitsThisMonth,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me/stats
// @access Member, Trainer, Admin
const getMyBodyStats = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const stats = await BodyStat.find({ memberId: member._id })
      .sort({ measuredAt: -1 });

    return sendSuccess(res, 200, 'Body stats fetched', { stats });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/members/me/stats
// @access Member
const addBodyStat = async (req, res) => {
  try {
    const { weightKg, heightCm, notes } = req.body;

    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const stat = await BodyStat.create({
      memberId: member._id,
      weightKg,
      heightCm,
      notes,
    });

    return sendSuccess(res, 201, 'Body stat added', { stat });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  DELETE /api/members/me/stats/:id
// @access Member
const deleteBodyStat = async (req, res) => {
  try {
    await BodyStat.findByIdAndDelete(req.params.id);
    return sendSuccess(res, 200, 'Body stat deleted');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me/progress-summary
// @access Member
const getProgressSummary = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const sessionsThisMonth = await WorkoutLog.countDocuments({
      memberId: member._id,
      logDate: { $gte: startOfMonth },
      status: 'completed',
    });

    const totalSessions = await WorkoutLog.countDocuments({
      memberId: member._id,
      status: 'completed',
    });

    const logs = await WorkoutLog.find({ memberId: member._id });
    const muscleCount = {};
    logs.forEach((log) => {
      if (log.exercises) {
        log.exercises.forEach((ex) => {
          if (ex.muscleGroup) {
            muscleCount[ex.muscleGroup] = (muscleCount[ex.muscleGroup] || 0) + 1;
          }
        });
      }
    });

    const mostTrained = Object.keys(muscleCount).sort(
      (a, b) => muscleCount[b] - muscleCount[a]
    )[0] || null;

    return sendSuccess(res, 200, 'Progress summary fetched', {
      sessionsThisMonth,
      totalSessions,
      mostTrained,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getAllMembers,
  getMyProfile,
  getMyDashboard,
  getMemberById,
  createMember,
  updateMyProfile,
  updateMember,
  deactivateMember,
  reactivateMember,
  assignTrainer,
  removeTrainer,
  assignPlan,
  setMyActivePlan,
  getMyMembership,
  getMyTrainer,
  getMyStreak,
  getMyBodyStats,
  addBodyStat,
  deleteBodyStat,
  getProgressSummary,
};