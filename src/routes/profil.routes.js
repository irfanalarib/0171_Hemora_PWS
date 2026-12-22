const express = require('express');
const { verifikasiToken, izinkanPeran } = require('../middleware/auth');
const { lihatProfil, perbaruiProfil } = require('../controllers/profil.controller');

const router = express.Router();

// Hanya Pendonor dan Pemohon; Admin mendapat 403 (REQ-14)
router.get('/', verifikasiToken, izinkanPeran('pendonor', 'pemohon'), lihatProfil);
router.put('/', verifikasiToken, izinkanPeran('pendonor', 'pemohon'), perbaruiProfil);

module.exports = router;