const express = require('express');
const { verifikasiToken, izinkanPeran } = require('../middleware/auth');
const { unggahSurat } = require('../middleware/unggah');
const {
  daftarPermintaan,
  daftarAktif,
  detailPermintaan,
  unduhSurat,
  buatPermintaan,
  ubahPermintaan,
  hapusPermintaan,
  setujuiPermintaan,
  tolakPermintaan,
  tandaiTerpenuhi,
} = require('../controllers/permintaan.controller');

const router = express.Router();

// Semua endpoint permintaan wajib login (REQ-11)
router.use(verifikasiToken);

// Pendonor: permintaan aktif (ditulis sebelum /:id agar tidak dianggap id)
router.get('/aktif', izinkanPeran('pendonor'), daftarAktif);

// Admin: semua permintaan; Pemohon: miliknya
router.get('/', izinkanPeran('admin', 'pemohon'), daftarPermintaan);
router.get('/:id', izinkanPeran('admin', 'pemohon'), detailPermintaan);
router.get('/:id/surat', izinkanPeran('admin', 'pemohon'), unduhSurat);

// Pemohon: buat dan ubah permintaan beserta surat
router.post('/', izinkanPeran('pemohon'), unggahSurat, buatPermintaan);
router.put('/:id', izinkanPeran('pemohon'), unggahSurat, ubahPermintaan);

// Admin: verifikasi dan perubahan status (REQ-59)
router.put('/:id/setujui', izinkanPeran('admin'), setujuiPermintaan);
router.put('/:id/tolak', izinkanPeran('admin'), tolakPermintaan);
router.put('/:id/terpenuhi', izinkanPeran('admin'), tandaiTerpenuhi);

// Pemohon (status menunggu) dan Admin (status ditolak)
router.delete('/:id', izinkanPeran('admin', 'pemohon'), hapusPermintaan);

module.exports = router;