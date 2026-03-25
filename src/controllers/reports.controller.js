const Member = require('../models/Member');
const Membership = require('../models/Membership');
const WorkoutLog = require('../models/WorkoutLog');
const AttendanceLog = require('../models/AttendanceLog');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/reports/revenue
// @access Admin
const getRevenueReport = async (req, res) => {
  try {
    const { month } = req.query;
    const filter = {};

    if (month) {
      const [year, m] = month.split('-');
      const start = new Date(year, m - 1, 1);
      const end = new Date(year, m, 1);
      filter.createdAt = { $gte: start, $lt: end };
    }

    const memberships = await Membership.find(filter)
      .populate('memberId');

    const totalRevenue = memberships.reduce(
      (sum, m) => sum + Number(m.pricePaid),
      0
    );

    const byPlanType = {};
    memberships.forEach((m) => {
      if (!byPlanType[m.planType]) byPlanType[m.planType] = 0;
      byPlanType[m.planType] += Number(m.pricePaid);
    });

    const monthlyBreakdown = {};
    memberships.forEach((m) => {
      const key = new Date(m.createdAt).toISOString().slice(0, 7);
      if (!monthlyBreakdown[key]) monthlyBreakdown[key] = 0;
      monthlyBreakdown[key] += Number(m.pricePaid);
    });

    return sendSuccess(res, 200, 'Revenue report fetched', {
      totalRevenue,
      totalMemberships: memberships.length,
      byPlanType,
      monthlyBreakdown,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/reports/attendance
// @access Admin
const getAttendanceReport = async (req, res) => {
  try {
    const allLogs = await AttendanceLog.find()
      .populate('memberId');

    const dayCount = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    allLogs.forEach((log) => {
      const day = new Date(log.checkInTime).getDay();
      dayCount[day]++;
    });

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const busiestDays = Object.entries(dayCount)
      .map(([day, count]) => ({ day: days[day], count }))
      .sort((a, b) => b.count - a.count);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const allMembers = await Member.find();
    const inactiveMembers = [];

    for (const member of allMembers) {
      const lastLog = await AttendanceLog.findOne({ memberId: member._id })
        .sort({ checkInTime: -1 });

      if (!lastLog || new Date(lastLog.checkInTime) < thirtyDaysAgo) {
        inactiveMembers.push(member);
      }
    }

    const totalMembers = await Member.countDocuments();
    const avgVisits = totalMembers > 0
      ? (allLogs.length / totalMembers).toFixed(1)
      : 0;

    return sendSuccess(res, 200, 'Attendance report fetched', {
      totalCheckIns: allLogs.length,
      busiestDays,
      avgVisitsPerMember: avgVisits,
      inactiveMembersCount: inactiveMembers.length,
      inactiveMembers,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/admin/dashboard
// @access Admin
const getAdminDashboard = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysLater = new Date();
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const totalMembers = await Member.countDocuments();

    const activeMemberships = await Membership.find({
      endDate: { $gt: now },
    });
    const activeMembers = activeMemberships.length;

    const expiringMemberships = await Membership.find({
      endDate: { $gt: now, $lte: sevenDaysLater },
    }).populate('memberId');

    const newJoinsThisMonth = await Member.countDocuments({
      createdAt: { $gte: startOfMonth },
    });

    const revenueThisMonth = await Membership.find({
      createdAt: { $gte: startOfMonth },
    });
    const revenue = revenueThisMonth.reduce(
      (sum, m) => sum + Number(m.pricePaid),
      0
    );

    const allMembers = await Member.find();
    const inactiveCount = [];
    for (const member of allMembers) {
      const lastLog = await AttendanceLog.findOne({ memberId: member._id })
        .sort({ checkInTime: -1 });
      if (!lastLog || new Date(lastLog.checkInTime) < thirtyDaysAgo) {
        inactiveCount.push(member._id);
      }
    }

    const membersWithNoPlan = await Member.countDocuments({
      activeWorkoutPlanId: null,
    });

    return sendSuccess(res, 200, 'Admin dashboard fetched', {
      totalMembers,
      activeMembers,
      expiringCount: expiringMemberships.length,
      expiringMemberships,
      newJoinsThisMonth,
      revenueThisMonth: revenue,
      inactiveMembersCount: inactiveCount.length,
      membersWithNoPlan,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/admin/alerts
// @access Admin
const getAdminAlerts = async (req, res) => {
  try {
    const now = new Date();
    const sevenDaysLater = new Date();
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const expiring = await Membership.find({
      endDate: { $gt: now, $lte: sevenDaysLater },
    }).populate('memberId');

    const membersWithNoPlan = await Member.find({
      activeWorkoutPlanId: null,
    }).populate('userId', 'fullName email');

    const allMembers = await Member.find();
    const inactive = [];
    for (const member of allMembers) {
      const lastLog = await AttendanceLog.findOne({ memberId: member._id })
        .sort({ checkInTime: -1 });
      if (!lastLog || new Date(lastLog.checkInTime) < thirtyDaysAgo) {
        inactive.push(member);
      }
    }

    return sendSuccess(res, 200, 'Alerts fetched', {
      expiringSoon: expiring,
      membersWithNoPlan,
      inactiveMembers: inactive,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getRevenueReport,
  getAttendanceReport,
  getAdminDashboard,
  getAdminAlerts,
};