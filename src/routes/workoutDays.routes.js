const express = require('express');
const router = express.Router();
const {
  getWorkoutDayById,
  addDayToPlan,
  updateWorkoutDay,
  deleteWorkoutDay,
  addExerciseToDay,
  updateExerciseInDay,
  removeExerciseFromDay,
  reorderExercises,
} = require('../controllers/workoutDays.controller');
const { protect } = require('../middleware/auth');

router.get('/:id', protect, getWorkoutDayById);
router.post('/plan/:planId', protect, addDayToPlan);
router.put('/:id', protect, updateWorkoutDay);
router.delete('/:id', protect, deleteWorkoutDay);
router.post('/:id/exercises', protect, addExerciseToDay);
router.put('/:id/exercises/:exerciseIndex', protect, updateExerciseInDay);
router.delete('/:id/exercises/:exerciseIndex', protect, removeExerciseFromDay);
router.patch('/:id/reorder', protect, reorderExercises);

module.exports = router;