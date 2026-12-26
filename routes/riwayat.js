const express = require('express');
const router = express.Router();

const riwayatController = require('../controller/riwayatController');
const { verifikasiToken, izinkanPeran } = require('../middleware/authMiddleware');
const { validasiId } = require('../middleware/validasiMiddleware');

router.use(verifikasiToken);

// Admin melihat semua riwayat, Pendonor hanya miliknya
router.get('/', izinkanPeran('admin', 'pendonor'), riwayatController.daftarRiwayat);
router.get('/:id', izinkanPeran('admin', 'pendonor'), validasiId, riwayatController.detailRiwayat);

// Khusus Admin
router.post('/', izinkanPeran('admin'), riwayatController.tambahRiwayat);
router.put('/:id', izinkanPeran('admin'), validasiId, riwayatController.ubahRiwayat);
router.delete('/:id', izinkanPeran('admin'), validasiId, riwayatController.hapusRiwayat);

module.exports = router;
