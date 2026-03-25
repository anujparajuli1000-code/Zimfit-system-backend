const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutDay = require('../models/WorkoutDay');
const Member = require('../models/Member');
const Trainer = require('../models/Trainer');
const Notification = require('../models/Notification');
const WorkoutLog = require('../models/WorkoutLog');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/workout-plans
// @access Admin, Trainer, Member
const getAllWorkoutPlans = async (req, res) => {
  try {
    const { plan_type, created_by } = req.query;
    const filter = {};

    if (req.user.role === 'trainer') {
      const trainer = await Trainer.findOne({ userId: req.user.id });
      filter.createdById = trainer?.userId;
    }

    if (req.user.role === 'member') {
      const member = await Member.findOne({ userId: req.user.id });
      filter.$or = [
        { assignedToMemberId: member?._id },
        { createdById: req.user.id, planType: 'member_custom' },
        { planType: 'default' },
      ];
    }

    if (plan_type) filter.planType = plan_type;
    if (created_by === 'me') filter.createdById = req.user.id;

    const plans = await WorkoutPlan.find(filter)
      .populate('createdById', 'fullName role')
      .populate('assignedToMemberId', 'memberCode')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Workout plans fetched', { plans });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/workout-plans/templates
// @access Trainer, Admin
const getPlanTemplates = async (req, res) => {
  try {
    const plans = await WorkoutPlan.find({
      createdById: req.user.id,
      assignedToMemberId: null,
    }).sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Templates fetched', { plans });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/workout-plans/:id
// @access Admin, Trainer, Member
const getWorkoutPlanById = async (req, res) => {
  try {
    const plan = await WorkoutPlan.findById(req.params.id)
      .populate('createdById', 'fullName role')
      .populate('assignedToMemberId', 'memberCode userId');

    if (!plan) {
      return sendError(res, 404, 'Workout plan not found');
    }

    const days = await WorkoutDay.find({ workoutPlanId: plan._id })
      .populate('exercises.exerciseId')
      .sort({ dayNumber: 1 });

    return sendSuccess(res, 200, 'Workout plan fetched', { plan, days });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/workout-plans/:id/days
// @access All
const getPlanDays = async (req, res) => {
  try {
    const days = await WorkoutDay.find({ workoutPlanId: req.params.id })
      .populate('exercises.exerciseId')
      .sort({ dayNumber: 1 });

    return sendSuccess(res, 200, 'Plan days fetched', { days });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/members/me/today-workout
// @access Member
const getTodayWorkout = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    let activePlanId = member.activeWorkoutPlanId;

    if (!activePlanId) {
      const defaultPlan = await WorkoutPlan.findOne({ planType: 'default', isActive: true });
      if (!defaultPlan) {
        return sendSuccess(res, 200, 'No workout plan found', { day: null, plan: null, dayNumber: 1 });
      }
      activePlanId = defaultPlan._id;
    }

    const plan = await WorkoutPlan.findById(activePlanId);
    if (!plan) {
      return sendError(res, 404, 'Active plan not found');
    }

    const lastLog = await WorkoutLog.findOne({ memberId: member._id })
      .sort({ createdAt: -1 });

    let nextDayNumber = 1;
    if (lastLog) {
      nextDayNumber = (lastLog.dayNumberCompleted % plan.durationDays) + 1;
    }

    const day = await WorkoutDay.findOne({
      workoutPlanId: plan._id,
      dayNumber: nextDayNumber,
    }).populate('exercises.exerciseId');

    return sendSuccess(res, 200, 'Today workout fetched', {
      plan,
      day,
      dayNumber: nextDayNumber,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/workout-plans
// @access Admin, Trainer, Member
const createWorkoutPlan = async (req, res) => {
  try {
    const { title, planType, description, durationDays, assignedToMemberId } = req.body;

    if (!title || !durationDays) {
      return sendError(res, 400, 'Title and duration days are required');
    }

    const plan = await WorkoutPlan.create({
      createdById: req.user.id,
      title,
      planType: planType || 'default',
      description,
      durationDays,
      assignedToMemberId: assignedToMemberId || null,
    });

    if (assignedToMemberId) {
      const member = await Member.findById(assignedToMemberId);
      if (member) {
        await Notification.create({
          userId: member.userId,
          title: 'New workout plan assigned',
          message: `A new workout plan "${title}" has been assigned to you.`,
        });
      }
    }

    return sendSuccess(res, 201, 'Workout plan created', { plan });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/workout-plans/:id/duplicate
// @access Admin, Trainer
const duplicateWorkoutPlan = async (req, res) => {
  try {
    const original = await WorkoutPlan.findById(req.params.id);
    if (!original) {
      return sendError(res, 404, 'Plan not found');
    }

    const newPlan = await WorkoutPlan.create({
      createdById: req.user.id,
      title: `${original.title} (copy)`,
      planType: original.planType,
      description: original.description,
      durationDays: original.durationDays,
    });

    const originalDays = await WorkoutDay.find({ workoutPlanId: original._id })
      .sort({ dayNumber: 1 });

    for (const day of originalDays) {
      await WorkoutDay.create({
        workoutPlanId: newPlan._id,
        dayNumber: day.dayNumber,
        label: day.label,
        focus: day.focus,
        notes: day.notes,
        exercises: day.exercises,
      });
    }

    return sendSuccess(res, 201, 'Plan duplicated', { plan: newPlan });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/workout-plans/:id/set-default
// @access Admin
const setDefaultPlan = async (req, res) => {
  try {
    await WorkoutPlan.updateMany(
      { planType: 'default' },
      { isActive: false }
    );

    const plan = await WorkoutPlan.findByIdAndUpdate(
      req.params.id,
      { planType: 'default', isActive: true },
      { new: true }
    );

    if (!plan) {
      return sendError(res, 404, 'Plan not found');
    }

    return sendSuccess(res, 200, 'Default plan set', { plan });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/workout-plans/:id
// @access Admin, Trainer, Member
const updateWorkoutPlan = async (req, res) => {
  try {
    const plan = await WorkoutPlan.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!plan) {
      return sendError(res, 404, 'Plan not found');
    }

    return sendSuccess(res, 200, 'Plan updated', { plan });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  DELETE /api/workout-plans/:id
// @access Admin, Trainer, Member
const deleteWorkoutPlan = async (req, res) => {
  try {
    await WorkoutPlan.findByIdAndDelete(req.params.id);
    await WorkoutDay.deleteMany({ workoutPlanId: req.params.id });

    return sendSuccess(res, 200, 'Plan deleted');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getAllWorkoutPlans,
  getPlanTemplates,
  getWorkoutPlanById,
  getPlanDays,
  getTodayWorkout,
  createWorkoutPlan,
  duplicateWorkoutPlan,
  setDefaultPlan,
  updateWorkoutPlan,
  deleteWorkoutPlan,
};