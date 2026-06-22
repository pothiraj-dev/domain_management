const express = require('express');
const router = express.Router();
const domainController = require('../controllers/domainController');
const { authenticateToken } = require('../middleware/auth');
const { validateDomain, validateId } = require('../middleware/validation');

// Apply auth middleware to all domain routes
router.use(authenticateToken);

// --- Define Routes ---
// General routes
router.get('/', domainController.getAllDomains);
router.post('/', domainController.createDomain);
router.post('/send-expiry-notifications', domainController.sendExpiryNotifications);
router.post('/send-details-email', domainController.sendDomainDetailsEmail);

// Routes with a dynamic ID
router.get('/:id/history', validateId, domainController.getDomainHistory);
router.get('/:id', validateId, domainController.getDomainById);
router.put('/:id', validateId, domainController.updateDomain);
router.delete('/:id', validateId, domainController.deleteDomain);

module.exports = router; 