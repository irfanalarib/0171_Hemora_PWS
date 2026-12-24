const express = require('express');
const router = express.Router();

const pendonorController = require('../controller/pendonorController');
const { verifikasiToken, izinkanPeran } = require('../middleware/authMiddleware');
const { validasiId } = require('../middleware/validasiMiddleware');

// Khusus Admin
router.use(verifikasiToken, izinkanPeran('admin'));

router.get('/', pendonorController.daftarPendonor);
router.get('/:id', validasiId, pendonorController.detailPendonor);
router.post('/', pendonorController.tambahPendonor);
router.put('/:id', validasiId, pendonorController.ubahPendonor);
router.put('/:id/verifikasi', validasiId, pendonorController.verifikasiPendonor);
router.delete('/:id', validasiId, pendonorController.hapusPendonor);

module.exports = router;
