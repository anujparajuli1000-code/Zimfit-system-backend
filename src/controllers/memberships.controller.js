const Membership = require('../models/Membership');
const Member = require('../models/Member');
const Notification = require('../models/Notification');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/memberships
// @access Admin
const getAllMemberships = async (req, res) => {
  try {
    const { expiring_in } = req.query;

    let memberships = await Membership.find()
      .populate('memberId')
      .sort({ createdAt: -1 });

    if (expiring_in) {
      const days = parseInt(expiring_in);
      const future = new Date();
      future.setDate(future.getDate() + days);
      const now = new Date();

      memberships = memberships.filter((m) => {
        const end = new Date(m.endDate);
        return end > now && end <= future;
      });
    }

    return sendSuccess(res, 200, 'Memberships fetched', { memberships });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  GET /api/memberships/member/:memberId
// @access Admin
const getMemberMemberships = async (req, res) => {
  try {
    const memberships = await Membership.find({ memberId: req.params.memberId })
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Memberships fetched', { memberships });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  POST /api/memberships
// @access Admin
const createMembership = async (req, res) => {
  try {
    const {
      memberId,
      planType,
      pricePaid,
      startDate,
      endDate,
      includesTrainer,
      paymentMethod,
      notes,
    } = req.body;

    if (!memberId || !planType || !pricePaid || !startDate || !endDate) {
      return sendError(res, 400, 'Member, plan type, price, start and end date are required');
    }

    const membership = await Membership.create({
      memberId,
      planType,
      pricePaid,
      startDate,
      endDate,
      includesTrainer: includesTrainer || false,
      paymentMethod: paymentMethod || 'cash',
      notes,
    });

    const member = await Member.findById(memberId);
    if (member) {
      member.activeMembershipId = membership._id;
      await member.save();

      await Notification.create({
        userId: member.userId,
        title: 'Membership activated',
        message: `Your ${planType} membership is now active until ${new Date(endDate).toDateString()}.`,
      });
    }

    return sendSuccess(res, 201, 'Membership created successfully', { membership });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PUT /api/memberships/:id
// @access Admin
const updateMembership = async (req, res) => {
  try {
    const membership = await Membership.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!membership) {
      return sendError(res, 404, 'Membership not found');
    }

    return sendSuccess(res, 200, 'Membership updated', { membership });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getAllMemberships,
  getMemberMemberships,
  createMembership,
  updateMembership,
};