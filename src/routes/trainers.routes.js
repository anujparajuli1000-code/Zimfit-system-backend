const express = require('express');
const router = express.Router();
const {
  getAllTrainers,
  getMyTrainerProfile,
  getTrainerDashboard,
  getMyMembers,
  getTrainerById,
  createTrainer,
  updateMyTrainerProfile,
  updateTrainer,
  deactivateTrainer,
  reactivateTrainer,
} = require('../controllers/trainers.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/', protect, allowRoles('admin'), getAllTrainers);
router.get('/me', protect, allowRoles('trainer'), getMyTrainerProfile);
router.get('/me/dashboard', protect, allowRoles('trainer'), getTrainerDashboard);
router.get('/me/members', protect, allowRoles('trainer', 'admin'), getMyMembers);
router.get('/:id', protect, allowRoles('admin'), getTrainerById);
router.post('/', protect, allowRoles('admin'), createTrainer);
router.put('/me', protect, allowRoles('trainer'), updateMyTrainerProfile);
router.put('/:id', protect, allowRoles('admin'), updateTrainer);
router.patch('/:id/deactivate', protect, allowRoles('admin'), deactivateTrainer);
router.patch('/:id/reactivate', protect, allowRoles('admin'), reactivateTrainer);

module.exports = router;