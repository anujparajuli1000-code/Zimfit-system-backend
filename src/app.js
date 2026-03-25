const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'ZimFit API is running' });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/members', require('./routes/members.routes'));
app.use('/api/trainers', require('./routes/trainers.routes'));
app.use('/api/memberships', require('./routes/memberships.routes'));
app.use('/api/workout-plans', require('./routes/workoutPlans.routes'));
app.use('/api/workout-days', require('./routes/workoutDays.routes'));
app.use('/api/exercises', require('./routes/exercises.routes'));
app.use('/api/workout-logs', require('./routes/workoutLogs.routes'));
app.use('/api/attendance', require('./routes/attendance.routes'));
app.use('/api/reports', require('./routes/reports.routes'));
app.use('/api/notifications', require('./routes/notifications.routes'));
app.use('/api/gym', require('./routes/gym.routes'));

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

module.exports = app;