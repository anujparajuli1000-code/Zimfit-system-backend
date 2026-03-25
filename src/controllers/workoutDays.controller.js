const WorkoutDay = require('../models/WorkoutDay');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/workout-days/:id
// @access All
const getWorkoutDayById = async (req, res) => {
  try {
    const day = await WorkoutDay.findById(req.params.id)
      .populate('exercises.exerciseId');

    if (!day) {
      return sendError(res, 404, 'Workout day not found');
    }

    return sendSuccess(res, 200, 'Workout day fetched', { day });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/workout-plans/:planId/days
// @access Admin, Trainer, Member
const addDayToPlan = async (req, res) => {
  try {
    const { dayNumber, label, focus, notes } = req.body;

    if (!dayNumber || !label) {
      return sendError(res, 400, 'Day number and label are required');
    }

    const day = await WorkoutDay.create({
      workoutPlanId: req.params.planId,
      dayNumber,
      label,
      focus,
      notes,
      exercises: [],
    });

    return sendSuccess(res, 201, 'Day added to plan', { day });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/workout-days/:id
// @access Admin, Trainer, Member
const updateWorkoutDay = async (req, res) => {
  try {
    const { label, focus, notes } = req.body;

    const day = await WorkoutDay.findById(req.params.id);
    if (!day) {
      return sendError(res, 404, 'Workout day not found');
    }

    day.label = label || day.label;
    day.focus = focus || day.focus;
    day.notes = notes || day.notes;
    await day.save();

    return sendSuccess(res, 200, 'Workout day updated', { day });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  DELETE /api/workout-days/:id
// @access Admin, Trainer, Member
const deleteWorkoutDay = async (req, res) => {
  try {
    await WorkoutDay.findByIdAndDelete(req.params.id);
    return sendSuccess(res, 200, 'Workout day deleted');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/workout-days/:id/exercises
// @access Admin, Trainer, Member
const addExerciseToDay = async (req, res) => {
  try {
    const { exerciseId, sets, reps, restSeconds, notes, orderIndex } = req.body;

    if (!exerciseId || !sets || !reps) {
      return sendError(res, 400, 'Exercise, sets and reps are required');
    }

    const day = await WorkoutDay.findById(req.params.id);
    if (!day) {
      return sendError(res, 404, 'Workout day not found');
    }

    day.exercises.push({
      exerciseId,
      sets,
      reps,
      restSeconds,
      notes,
      orderIndex: orderIndex || day.exercises.length,
    });

    await day.save();
    await day.populate('exercises.exerciseId');

    return sendSuccess(res, 201, 'Exercise added to day', { day });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/workout-days/:id/exercises/:exerciseIndex
// @access Admin, Trainer, Member
const updateExerciseInDay = async (req, res) => {
  try {
    const { sets, reps, restSeconds, notes, orderIndex } = req.body;

    const day = await WorkoutDay.findById(req.params.id);
    if (!day) {
      return sendError(res, 404, 'Workout day not found');
    }

    const exercise = day.exercises.id(req.params.exerciseIndex);
    if (!exercise) {
      return sendError(res, 404, 'Exercise not found in day');
    }

    if (sets) exercise.sets = sets;
    if (reps) exercise.reps = reps;
    if (restSeconds) exercise.restSeconds = restSeconds;
    if (notes) exercise.notes = notes;
    if (orderIndex !== undefined) exercise.orderIndex = orderIndex;

    await day.save();

    return sendSuccess(res, 200, 'Exercise updated', { day });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  DELETE /api/workout-days/:id/exercises/:exerciseIndex
// @access Admin, Trainer, Member
const removeExerciseFromDay = async (req, res) => {
  try {
    const day = await WorkoutDay.findById(req.params.id);
    if (!day) {
      return sendError(res, 404, 'Workout day not found');
    }

    day.exercises = day.exercises.filter(
      (ex) => ex._id.toString() !== req.params.exerciseIndex
    );

    await day.save();

    return sendSuccess(res, 200, 'Exercise removed from day', { day });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/workout-days/:id/reorder
// @access Admin, Trainer, Member
const reorderExercises = async (req, res) => {
  try {
    const { ordered_ids } = req.body;

    const day = await WorkoutDay.findById(req.params.id);
    if (!day) {
      return sendError(res, 404, 'Workout day not found');
    }

    ordered_ids.forEach((id, index) => {
      const exercise = day.exercises.find((ex) => ex._id.toString() === id);
      if (exercise) exercise.orderIndex = index;
    });

    day.exercises.sort((a, b) => a.orderIndex - b.orderIndex);
    await day.save();

    return sendSuccess(res, 200, 'Exercises reordered', { day });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getWorkoutDayById,
  addDayToPlan,
  updateWorkoutDay,
  deleteWorkoutDay,
  addExerciseToDay,
  updateExerciseInDay,
  removeExerciseFromDay,
  reorderExercises,
};