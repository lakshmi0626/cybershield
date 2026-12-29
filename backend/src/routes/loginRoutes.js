const express = require('express');
const loginController = require('../controllers/loginController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', loginController.listLogins);
router.get('/:id', loginController.getLoginById);

module.exports = router;
