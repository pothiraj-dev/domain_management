const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { validateId, validateRegistrar } = require('../middleware/validation');
const registrarController = require('../controllers/registrarController');

router.get('/', authenticateToken, registrarController.getAllRegistrars);
router.get('/:id', authenticateToken, validateId, registrarController.getRegistrarById);
router.get('/:id/history', authenticateToken, validateId, registrarController.getRegistrarHistory);
router.post('/', authenticateToken, validateRegistrar, registrarController.createRegistrar);
router.put('/:id', authenticateToken, validateId, validateRegistrar, registrarController.updateRegistrar);
router.delete('/:id', authenticateToken, validateId, registrarController.deleteRegistrar);

module.exports = router; 