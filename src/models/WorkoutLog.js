const mongoose = require('mongoose');

const workoutLogExerciseSchema = new mongoose.Schema({
  exerciseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exercise',
  },
  setsCompleted: Number,
  repsCompleted: String,
  weightUsedKg: Number,
  notes: String,
});

const workoutLogSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: true,
    },
    workoutPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutPlan',
    },
    workoutDayId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutDay',
    },
    logDate: {
      type: Date,
      required: true,
    },
    dayNumberCompleted: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['completed', 'skipped', 'partial'],
      default: 'completed',
    },
    durationMinutes: {
      type: Number,
    },
    notes: {
      type: String,
    },
    exercises: [workoutLogExerciseSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);