const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      default: null,
    },
    activeMembershipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Membership',
      default: null,
    },
    activeWorkoutPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutPlan',
      default: null,
    },
    memberCode: {
      type: String,
      unique: true,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    weightKg: {
      type: Number,
    },
    heightCm: {
      type: Number,
    },
    fitnessGoal: {
      type: String,
      enum: ['build_muscle', 'lose_weight', 'stay_fit', 'increase_strength', 'improve_endurance'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Member', memberSchema);