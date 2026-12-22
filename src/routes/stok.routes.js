const express = require('express');
const { verifikasiToken, izinkanPeran } = require('../middleware/auth');
const {
  daftarStok,
  detailStok,
  tambahStok,
  ubahStok,
  hapusStok,
} = require('../controllers/stok.controller');

const router = express.Router();

// Semua endpoint stok wajib login (REQ-11)
router.use(verifikasiToken);

// Lihat dan cari: Admin dan Pemohon (REQ-30, REQ-31)
router.get('/', izinkanPeran('admin', 'pemohon'), daftarStok);
router.get('/:id', izinkanPeran('admin', 'pemohon'), detailStok);

// Tambah, ubah, hapus: hanya Admin (REQ-38)
router.post('/', izinkanPeran('admin'), tambahStok);
router.put('/:id', izinkanPeran('admin'), ubahStok);
router.delete('/:id', izinkanPeran('admin'), hapusStok);

module.exports = router;