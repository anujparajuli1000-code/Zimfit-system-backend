const mongoose = require('mongoose');

const gymProfileSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
    },
    phone: {
      type: String,
    },
    logoUrl: {
      type: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GymProfile', gymProfileSchema);