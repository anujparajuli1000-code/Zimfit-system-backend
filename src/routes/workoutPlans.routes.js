const express = require('express');
const router = express.Router();
const {
  getAllWorkoutPlans,
  getPlanTemplates,
  getWorkoutPlanById,
  getPlanDays,
  getTodayWorkout,
  createWorkoutPlan,
  duplicateWorkoutPlan,
  setDefaultPlan,
  updateWorkoutPlan,
  deleteWorkoutPlan,
} = require('../controllers/workoutPlans.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/', protect, getAllWorkoutPlans);
router.get('/templates', protect, allowRoles('admin', 'trainer'), getPlanTemplates);
router.get('/today', protect, allowRoles('member'), getTodayWorkout);
router.get('/:id', protect, getWorkoutPlanById);
router.get('/:id/days', protect, getPlanDays);
router.post('/', protect, createWorkoutPlan);
router.post('/:id/duplicate', protect, allowRoles('admin', 'trainer'), duplicateWorkoutPlan);
router.patch('/:id/set-default', protect, allowRoles('admin'), setDefaultPlan);
router.put('/:id', protect, updateWorkoutPlan);
router.delete('/:id', protect, deleteWorkoutPlan);

module.exports = router;