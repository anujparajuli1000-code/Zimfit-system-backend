const express = require('express');
const router = express.Router();
const {
  getGymProfile,
  updateGymProfile,
} = require('../controllers/gym.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/profile', protect, getGymProfile);
router.put('/profile', protect, allowRoles('admin'), updateGymProfile);

module.exports = router;