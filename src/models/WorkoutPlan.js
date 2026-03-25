const mongoose = require('mongoose');

const workoutPlanSchema = new mongoose.Schema(
  {
    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedToMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    planType: {
      type: String,
      enum: ['default', 'trainer_assigned', 'member_custom'],
      default: 'default',
    },
    description: {
      type: String,
    },
    durationDays: {
      type: Number,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WorkoutPlan', workoutPlanSchema);