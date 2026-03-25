const WorkoutLog = require('../models/WorkoutLog');
const Member = require('../models/Member');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  POST /api/workout-logs
// @access Member
const createWorkoutLog = async (req, res) => {
  try {
    const {
      workoutPlanId,
      workoutDayId,
      logDate,
      dayNumberCompleted,
      status,
      durationMinutes,
      notes,
      exercises,
    } = req.body;

    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const log = await WorkoutLog.create({
      memberId: member._id,
      workoutPlanId,
      workoutDayId,
      logDate: logDate || new Date(),
      dayNumberCompleted,
      status: status || 'completed',
      durationMinutes,
      notes,
      exercises: exercises || [],
    });

    return sendSuccess(res, 201, 'Workout logged', { log });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/workout-logs/me
// @access Member
const getMyWorkoutLogs = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const logs = await WorkoutLog.find({ memberId: member._id })
      .populate('workoutPlanId', 'title planType')
      .populate('workoutDayId', 'label focus')
      .populate('exercises.exerciseId', 'name muscleGroup')
      .sort({ logDate: -1 });

    return sendSuccess(res, 200, 'Workout logs fetched', { logs });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/workout-logs/member/:memberId
// @access Admin, Trainer
const getMemberWorkoutLogs = async (req, res) => {
  try {
    const logs = await WorkoutLog.find({ memberId: req.params.memberId })
      .populate('workoutPlanId', 'title planType')
      .populate('workoutDayId', 'label focus')
      .sort({ logDate: -1 });

    return sendSuccess(res, 200, 'Workout logs fetched', { logs });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/workout-logs/:id
// @access Member, Admin, Trainer
const getWorkoutLogById = async (req, res) => {
  try {
    const log = await WorkoutLog.findById(req.params.id)
      .populate('workoutPlanId', 'title')
      .populate('workoutDayId', 'label focus')
      .populate('exercises.exerciseId', 'name muscleGroup');

    if (!log) {
      return sendError(res, 404, 'Workout log not found');
    }

    return sendSuccess(res, 200, 'Workout log fetched', { log });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/workout-logs/:id
// @access Member
const updateWorkoutLog = async (req, res) => {
  try {
    const log = await WorkoutLog.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!log) {
      return sendError(res, 404, 'Workout log not found');
    }

    return sendSuccess(res, 200, 'Workout log updated', { log });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  DELETE /api/workout-logs/:id
// @access Admin
const deleteWorkoutLog = async (req, res) => {
  try {
    await WorkoutLog.findByIdAndDelete(req.params.id);
    return sendSuccess(res, 200, 'Workout log deleted');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  createWorkoutLog,
  getMyWorkoutLogs,
  getMemberWorkoutLogs,
  getWorkoutLogById,
  updateWorkoutLog,
  deleteWorkoutLog,
};