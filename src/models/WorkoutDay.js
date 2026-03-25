const mongoose = require('mongoose');

const workoutDayExerciseSchema = new mongoose.Schema({
  exerciseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exercise',
    required: true,
  },
  orderIndex: {
    type: Number,
    default: 0,
  },
  sets: {
    type: Number,
    required: true,
  },
  reps: {
    type: String,
    required: true,
  },
  restSeconds: {
    type: String,
  },
  notes: {
    type: String,
  },
});

const workoutDaySchema = new mongoose.Schema({
  workoutPlanId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkoutPlan',
    required: true,
  },
  dayNumber: {
    type: Number,
    required: true,
  },
  label: {
    type: String,
    required: true,
    trim: true,
  },
  focus: {
    type: String,
  },
  notes: {
    type: String,
  },
  exercises: [workoutDayExerciseSchema],
});

module.exports = mongoose.model('WorkoutDay', workoutDaySchema);