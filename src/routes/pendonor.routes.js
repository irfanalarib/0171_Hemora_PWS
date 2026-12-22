const express = require('express');
const { verifikasiToken, izinkanPeran } = require('../middleware/auth');
const {
  daftarPendonor,
  detailPendonor,
  tambahPendonor,
  ubahPendonor,
  verifikasiPendonor,
  hapusPendonor,
} = require('../controllers/pendonor.controller');

const router = express.Router();

// Semua endpoint pendonor khusus Admin
router.use(verifikasiToken, izinkanPeran('admin'));

router.get('/', daftarPendonor);
router.get('/:id', detailPendonor);
router.post('/', tambahPendonor);
router.put('/:id/verifikasi', verifikasiPendonor);
router.put('/:id', ubahPendonor);
router.delete('/:id', hapusPendonor);

module.exports = router;