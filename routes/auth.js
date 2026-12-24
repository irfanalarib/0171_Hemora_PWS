const express = require('express');
const router = express.Router();

const authController = require('../controller/authController');

// Publik, tanpa access token
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);

module.exports = router;
