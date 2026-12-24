const express = require('express');
const router = express.Router();

const permintaanController = require('../controller/permintaanController');
const { verifikasiToken, izinkanPeran } = require('../middleware/authMiddleware');
const { validasiId } = require('../middleware/validasiMiddleware');

router.use(verifikasiToken);

// Admin melihat semua permintaan, Pemohon hanya miliknya
router.get('/', izinkanPeran('admin', 'pemohon'), permintaanController.daftarPermintaan);
router.get('/:id', izinkanPeran('admin', 'pemohon'), validasiId, permintaanController.detailPermintaan);
router.delete('/:id', izinkanPeran('admin', 'pemohon'), validasiId, permintaanController.hapusPermintaan);

// Khusus Pemohon
router.post('/', izinkanPeran('pemohon'), permintaanController.buatPermintaan);
router.put('/:id', izinkanPeran('pemohon'), validasiId, permintaanController.ubahPermintaan);

// Khusus Admin
router.put('/:id/setujui', izinkanPeran('admin'), validasiId, permintaanController.setujuiPermintaan);
router.put('/:id/tolak', izinkanPeran('admin'), validasiId, permintaanController.tolakPermintaan);
router.put('/:id/terpenuhi', izinkanPeran('admin'), validasiId, permintaanController.penuhiPermintaan);

module.exports = router;
