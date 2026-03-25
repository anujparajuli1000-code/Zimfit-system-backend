const Notification = require('../models/Notification');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @route  GET /api/notifications
// @access All
const getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user.id })
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Notifications fetched', { notifications });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/notifications/:id/read
// @access All
const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return sendError(res, 404, 'Notification not found');
    }

    return sendSuccess(res, 200, 'Notification marked as read', { notification });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

// @route  PATCH /api/notifications/read-all
// @access All
const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user.id, isRead: false },
      { isRead: true }
    );

    return sendSuccess(res, 200, 'All notifications marked as read');
  } catch (error) {
    console.error(error);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
};