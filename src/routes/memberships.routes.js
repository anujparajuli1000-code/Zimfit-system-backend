const express = require('express');
const router = express.Router();
const {
  getAllMemberships,
  getMemberMemberships,
  createMembership,
  updateMembership,
} = require('../controllers/memberships.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/', protect, allowRoles('admin'), getAllMemberships);
router.get('/member/:memberId', protect, allowRoles('admin'), getMemberMemberships);
router.post('/', protect, allowRoles('admin'), createMembership);
router.put('/:id', protect, allowRoles('admin'), updateMembership);

module.exports = router;