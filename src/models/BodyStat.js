const mongoose = require('mongoose');

const bodyStatSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: true,
    },
    weightKg: {
      type: Number,
    },
    heightCm: {
      type: Number,
    },
    notes: {
      type: String,
    },
    measuredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('BodyStat', bodyStatSchema);