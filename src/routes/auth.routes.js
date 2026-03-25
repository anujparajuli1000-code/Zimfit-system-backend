const express = require('express');
const router = express.Router();


const {
  register,
  login,
  refreshToken,
  logout,
  getMe,
  changePassword,
  resetPassword,
} = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/roles');

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/password', protect, changePassword);
router.post('/reset-password', protect, allowRoles('admin'), resetPassword);

module.exports = router;

