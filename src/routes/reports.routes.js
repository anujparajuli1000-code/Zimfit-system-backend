const express = require('express');
const router = express.Router();
const {
  getRevenueReport,
  getAttendanceReport,
  getAdminDashboard,
  getAdminAlerts,
} = require('../controllers/reports.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/revenue', protect, allowRoles('admin'), getRevenueReport);
router.get('/attendance', protect, allowRoles('admin'), getAttendanceReport);
router.get('/admin/dashboard', protect, allowRoles('admin'), getAdminDashboard);
router.get('/admin/alerts', protect, allowRoles('admin'), getAdminAlerts);

module.exports = router;