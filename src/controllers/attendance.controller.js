const AttendanceLog = require('../models/AttendanceLog');
const Member = require('../models/Member');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  POST /api/attendance
// @access Member, Admin
const checkIn = async (req, res) => {
  try {
    const { memberId, method, notes } = req.body;

    let resolvedMemberId = memberId;

    if (req.user.role === 'member') {
      const member = await Member.findOne({ userId: req.user.id });
      if (!member) {
        return sendError(res, 404, 'Member not found');
      }
      resolvedMemberId = member._id;
    }

    const log = await AttendanceLog.create({
      memberId: resolvedMemberId,
      method: method || 'manual',
      notes,
    });

    return sendSuccess(res, 201, 'Checked in successfully', { log });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/attendance/:id/checkout
// @access Member, Admin
const checkOut = async (req, res) => {
  try {
    const log = await AttendanceLog.findByIdAndUpdate(
      req.params.id,
      { checkOutTime: new Date() },
      { new: true }
    );

    if (!log) {
      return sendError(res, 404, 'Attendance log not found');
    }

    return sendSuccess(res, 200, 'Checked out successfully', { log });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/attendance/today
// @access Member
const checkTodayAttendance = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const log = await AttendanceLog.findOne({
      memberId: member._id,
      checkInTime: { $gte: todayStart },
    });

    return sendSuccess(res, 200, 'Today attendance fetched', {
      checkedIn: !!log,
      log,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/attendance/me
// @access Member
const getMyAttendance = async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user.id });
    if (!member) {
      return sendError(res, 404, 'Member not found');
    }

    const { month } = req.query;
    const filter = { memberId: member._id };

    if (month) {
      const [year, m] = month.split('-');
      const start = new Date(year, m - 1, 1);
      const end = new Date(year, m, 1);
      filter.checkInTime = { $gte: start, $lt: end };
    }

    const logs = await AttendanceLog.find(filter).sort({ checkInTime: -1 });

    return sendSuccess(res, 200, 'Attendance fetched', { logs });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/attendance/member/:memberId
// @access Admin, Trainer
const getMemberAttendance = async (req, res) => {
  try {
    const logs = await AttendanceLog.find({ memberId: req.params.memberId })
      .sort({ checkInTime: -1 });

    return sendSuccess(res, 200, 'Attendance fetched', { logs });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/attendance
// @access Admin
const getAllAttendance = async (req, res) => {
  try {
    const { date } = req.query;
    const filter = {};

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      filter.checkInTime = { $gte: start, $lte: end };
    }

    const logs = await AttendanceLog.find(filter)
      .populate('memberId')
      .sort({ checkInTime: -1 });

    return sendSuccess(res, 200, 'All attendance fetched', { logs });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/attendance/:id
// @access Admin
const updateAttendance = async (req, res) => {
  try {
    const log = await AttendanceLog.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!log) {
      return sendError(res, 404, 'Attendance log not found');
    }

    return sendSuccess(res, 200, 'Attendance updated', { log });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  DELETE /api/attendance/:id
// @access Admin
const deleteAttendance = async (req, res) => {
  try {
    await AttendanceLog.findByIdAndDelete(req.params.id);
    return sendSuccess(res, 200, 'Attendance record deleted');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  checkIn,
  checkOut,
  checkTodayAttendance,
  getMyAttendance,
  getMemberAttendance,
  getAllAttendance,
  updateAttendance,
  deleteAttendance,
};