const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/apiResponse');

const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 401, 'Not authorized, no token');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return sendError(res, 401, 'Not authorized, token invalid or expired');
  }
};

module.exports = { protect };