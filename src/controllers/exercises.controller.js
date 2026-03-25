const Exercise = require('../models/Exercise');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/exercises
// @access All
const getAllExercises = async (req, res) => {
  try {
    const { search, muscle_group, equipment, difficulty } = req.query;

    const filter = {};

    if (req.user.role !== 'admin') {
      filter.isActive = true;
    }

    if (muscle_group) filter.muscleGroup = muscle_group;
    if (equipment) filter.equipmentNeeded = equipment;
    if (difficulty) filter.difficulty = difficulty;

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    const exercises = await Exercise.find(filter)
      .populate('createdById', 'fullName')
      .sort({ name: 1 });

    return sendSuccess(res, 200, 'Exercises fetched', { exercises });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/exercises/filters
// @access All
const getExerciseFilters = async (req, res) => {
  try {
    const muscleGroups = await Exercise.distinct('muscleGroup', { isActive: true });
    const equipment = await Exercise.distinct('equipmentNeeded', { isActive: true });
    const difficulties = await Exercise.distinct('difficulty', { isActive: true });

    return sendSuccess(res, 200, 'Filters fetched', {
      muscleGroups,
      equipment,
      difficulties,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/exercises/:id
// @access All
const getExerciseById = async (req, res) => {
  try {
    const exercise = await Exercise.findById(req.params.id)
      .populate('createdById', 'fullName');

    if (!exercise) {
      return sendError(res, 404, 'Exercise not found');
    }

    return sendSuccess(res, 200, 'Exercise fetched', { exercise });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/exercises
// @access Admin, Trainer
const createExercise = async (req, res) => {
  try {
    const {
      name,
      muscleGroup,
      equipmentNeeded,
      difficulty,
      instructions,
      videoUrl,
      thumbnailUrl,
    } = req.body;

    if (!name || !muscleGroup) {
      return sendError(res, 400, 'Name and muscle group are required');
    }

    const isActive = req.user.role === 'admin';

    const exercise = await Exercise.create({
      createdById: req.user.id,
      name,
      muscleGroup,
      equipmentNeeded,
      difficulty,
      instructions,
      videoUrl,
      thumbnailUrl,
      isActive,
    });

    return sendSuccess(res, 201, 'Exercise created', { exercise });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/exercises/:id
// @access Admin
const updateExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!exercise) {
      return sendError(res, 404, 'Exercise not found');
    }

    return sendSuccess(res, 200, 'Exercise updated', { exercise });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/exercises/:id/activate
// @access Admin
const activateExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );

    if (!exercise) {
      return sendError(res, 404, 'Exercise not found');
    }

    return sendSuccess(res, 200, 'Exercise activated', { exercise });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/exercises/:id/deactivate
// @access Admin
const deactivateExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!exercise) {
      return sendError(res, 404, 'Exercise not found');
    }

    return sendSuccess(res, 200, 'Exercise deactivated', { exercise });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getAllExercises,
  getExerciseFilters,
  getExerciseById,
  createExercise,
  updateExercise,
  activateExercise,
  deactivateExercise,
};