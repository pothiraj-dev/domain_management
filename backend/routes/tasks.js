const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { validateTask, validateId } = require('../middleware/validation');
taskController = require('../controllers/taskController');

// Get all tasks
router.get('/', authenticateToken, taskController.getAllTasks);

// Create a new task
router.post('/', authenticateToken, validateTask, taskController.createTask);

// Update a task
router.put('/:id', authenticateToken, validateId, validateTask, taskController.updateTask);

// Delete a task
router.delete('/:id', authenticateToken, validateId, taskController.deleteTask);

// Get task history
router.get('/:id/history', authenticateToken, validateId, taskController.getTaskHistory);

module.exports = router;
