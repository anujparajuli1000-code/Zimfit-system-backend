const express = require('express');
const router = express.Router();
const {
  getAllMembers,
  getMyProfile,
  getMyDashboard,
  getMemberById,
  createMember,
  updateMyProfile,
  updateMember,
  deactivateMember,
  reactivateMember,
  assignTrainer,
  removeTrainer,
  assignPlan,
  setMyActivePlan,
  getMyMembership,
  getMyTrainer,
  getMyStreak,
  getMyBodyStats,
  addBodyStat,
  deleteBodyStat,
  getProgressSummary,
} = require('../controllers/members.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/', protect, allowRoles('admin'), getAllMembers);
router.get('/me', protect, allowRoles('member'), getMyProfile);
router.get('/me/dashboard', protect, allowRoles('member'), getMyDashboard);
router.get('/me/membership', protect, allowRoles('member'), getMyMembership);
router.get('/me/trainer', protect, allowRoles('member'), getMyTrainer);
router.get('/me/streak', protect, allowRoles('member'), getMyStreak);
router.get('/me/stats', protect, allowRoles('member', 'admin'), getMyBodyStats);
router.get('/me/progress-summary', protect, allowRoles('member'), getProgressSummary);
router.post('/me/stats', protect, allowRoles('member'), addBodyStat);
router.delete('/me/stats/:id', protect, allowRoles('member'), deleteBodyStat);
router.put('/me', protect, allowRoles('member'), updateMyProfile);
router.patch('/me/active-plan', protect, allowRoles('member'), setMyActivePlan);
router.get('/:id', protect, allowRoles('admin', 'trainer'), getMemberById);
router.post('/', protect, allowRoles('admin'), createMember);
router.put('/:id', protect, allowRoles('admin'), updateMember);
router.patch('/:id/deactivate', protect, allowRoles('admin'), deactivateMember);
router.patch('/:id/reactivate', protect, allowRoles('admin'), reactivateMember);
router.patch('/:id/assign-trainer', protect, allowRoles('admin'), assignTrainer);
router.patch('/:id/remove-trainer', protect, allowRoles('admin'), removeTrainer);
router.patch('/:id/assign-plan', protect, allowRoles('admin', 'trainer'), assignPlan);

module.exports = router;