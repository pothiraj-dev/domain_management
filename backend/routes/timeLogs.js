const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { validateTimeLog, validateId } = require('../middleware/validation');
const {
  getAllTimeLogs,
  createTimeLog,
  updateTimeLog,
  deleteTimeLog
} = require('../controllers/timeLogController');

// Get all time logs
router.get('/', authenticateToken, getAllTimeLogs);

// Create a new time log
router.post('/', authenticateToken, validateTimeLog, createTimeLog);

// Update a time log
router.put('/:id', authenticateToken, validateId, validateTimeLog, updateTimeLog);

// Delete a time log
router.delete('/:id', authenticateToken, validateId, deleteTimeLog);

module.exports = router; 