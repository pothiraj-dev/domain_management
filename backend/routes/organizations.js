const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { requireCreate, requireRead, requireUpdate, requireDelete, requireHistory } = require('../middleware/permissions');
const { validateOrganization, validateId } = require('../middleware/validation');
const organizationController = require('../controllers/organizationController');

// --- Define Routes ---

// Get all organizations
router.get('/', authenticateToken, requireRead('organizations'), organizationController.getAllOrganizations);

// Get a single organization by ID
router.get('/:id', authenticateToken, requireRead('organizations'), validateId, organizationController.getOrganizationById);

// Get organization history
router.get('/:id/history', authenticateToken, requireHistory('organizations'), validateId, organizationController.getOrganizationHistory);

// Get organization statistics
router.get('/:id/stats', authenticateToken, requireRead('organizations'), organizationController.getOrganizationStats);

// Create a new organization
router.post('/', authenticateToken, requireCreate('organizations'), validateOrganization, organizationController.createOrganization);

// Update an organization
router.put('/:id', authenticateToken, requireUpdate('organizations'), validateId, validateOrganization, organizationController.updateOrganization);

// Delete an organization
router.delete('/:id', authenticateToken, requireDelete('organizations'), validateId, organizationController.deleteOrganization);

module.exports = router; 