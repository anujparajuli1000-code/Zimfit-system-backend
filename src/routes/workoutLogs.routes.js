const express = require('express');
const router = express.Router();
const {
  createWorkoutLog,
  getMyWorkoutLogs,
  getMemberWorkoutLogs,
  getWorkoutLogById,
  updateWorkoutLog,
  deleteWorkoutLog,
} = require('../controllers/workoutLogs.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.post('/', protect, allowRoles('member'), createWorkoutLog);
router.get('/me', protect, allowRoles('member'), getMyWorkoutLogs);
router.get('/member/:memberId', protect, allowRoles('admin', 'trainer'), getMemberWorkoutLogs);
router.get('/:id', protect, getWorkoutLogById);
router.put('/:id', protect, allowRoles('member', 'admin'), updateWorkoutLog);
router.delete('/:id', protect, allowRoles('admin'), deleteWorkoutLog);

module.exports = router;