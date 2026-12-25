const express = require('express');
const router = express.Router();

const jadwalController = require('../controller/jadwalController');
const { verifikasiToken, izinkanPeran } = require('../middleware/authMiddleware');
const { validasiId } = require('../middleware/validasiMiddleware');

router.use(verifikasiToken);

// Admin melihat semua jadwal, Pendonor hanya yang aktif
router.get('/', izinkanPeran('admin', 'pendonor'), jadwalController.daftarJadwal);
router.get('/:id', izinkanPeran('admin', 'pendonor'), validasiId, jadwalController.detailJadwal);

// Khusus Admin
router.post('/', izinkanPeran('admin'), jadwalController.tambahJadwal);
router.put('/:id', izinkanPeran('admin'), validasiId, jadwalController.ubahJadwal);
router.delete('/:id', izinkanPeran('admin'), validasiId, jadwalController.hapusJadwal);

module.exports = router;
