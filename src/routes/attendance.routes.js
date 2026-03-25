const express = require('express');
const router = express.Router();
const {
  checkIn,
  checkOut,
  checkTodayAttendance,
  getMyAttendance,
  getMemberAttendance,
  getAllAttendance,
  updateAttendance,
  deleteAttendance,
} = require('../controllers/attendance.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/', protect, allowRoles('admin'), getAllAttendance);
router.get('/today', protect, allowRoles('member'), checkTodayAttendance);
router.get('/me', protect, allowRoles('member'), getMyAttendance);
router.get('/member/:memberId', protect, allowRoles('admin', 'trainer'), getMemberAttendance);
router.post('/', protect, checkIn);
router.patch('/:id/checkout', protect, checkOut);
router.put('/:id', protect, allowRoles('admin'), updateAttendance);
router.delete('/:id', protect, allowRoles('admin'), deleteAttendance);

module.exports = router;