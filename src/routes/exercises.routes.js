const express = require('express');
const router = express.Router();
const {
  getAllExercises,
  getExerciseFilters,
  getExerciseById,
  createExercise,
  updateExercise,
  activateExercise,
  deactivateExercise,
} = require('../controllers/exercises.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.get('/', protect, getAllExercises);
router.get('/filters', protect, getExerciseFilters);
router.get('/:id', protect, getExerciseById);
router.post('/', protect, allowRoles('admin', 'trainer'), createExercise);
router.put('/:id', protect, allowRoles('admin'), updateExercise);
router.patch('/:id/activate', protect, allowRoles('admin'), activateExercise);
router.patch('/:id/deactivate', protect, allowRoles('admin'), deactivateExercise);

module.exports = router;