const mongoose = require('mongoose');

const attendanceLogSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: true,
    },
    checkInTime: {
      type: Date,
      default: Date.now,
    },
    checkOutTime: {
      type: Date,
    },
    method: {
      type: String,
      enum: ['manual', 'qr_code', 'admin_manual'],
      default: 'manual',
    },
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AttendanceLog', attendanceLogSchema);