const express = require('express');
const router = express.Router();

const profilController = require('../controller/profilController');
const { verifikasiToken, izinkanPeran } = require('../middleware/authMiddleware');

// Khusus Pendonor dan Pemohon
router.use(verifikasiToken, izinkanPeran('pendonor', 'pemohon'));

router.get('/', profilController.lihatProfil);
router.put('/', profilController.ubahProfil);

module.exports = router;
