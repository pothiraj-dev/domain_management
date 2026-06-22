const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const reportController = require('../controllers/reportController');

// Get organizations report
router.get('/organizations', authenticateToken, reportController.getOrganizationsReport);

// Get domains report
router.get('/domains', authenticateToken, reportController.getDomainsReport);

// Get tasks report
router.get('/tasks', authenticateToken, reportController.getTasksReport);

// Get comprehensive report (all data)
router.get('/comprehensive', authenticateToken, reportController.getComprehensiveReport);

module.exports = router; 