const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

// Get dashboard statistics
router.get('/stats', authenticateToken, dashboardController.getDashboardStats);

// Get time logs chart data
router.get('/time-logs/chart', authenticateToken, dashboardController.getTimeLogsChartData);

// Get recent activities
router.get('/recent-activities', authenticateToken, dashboardController.getRecentActivities);

module.exports = router; 