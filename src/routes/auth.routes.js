const express = require('express');
const { register, login, refresh } = require('../controllers/auth.controller');

const router = express.Router();

// Endpoint publik (tanpa access token)
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);

module.exports = router;