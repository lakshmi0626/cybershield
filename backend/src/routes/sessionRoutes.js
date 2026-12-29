const express = require('express');
const sessionController = require('../controllers/sessionController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', sessionController.listSessions);
router.delete('/:id', sessionController.revokeSession);

module.exports = router;
