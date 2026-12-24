const express = require('express');
const router = express.Router();

const stokController = require('../controller/stokController');
const { verifikasiToken, izinkanPeran } = require('../middleware/authMiddleware');
const { validasiId } = require('../middleware/validasiMiddleware');

router.use(verifikasiToken);

// Admin dan Pemohon
router.get('/', izinkanPeran('admin', 'pemohon'), stokController.daftarStok);
router.get('/:id', izinkanPeran('admin', 'pemohon'), validasiId, stokController.detailStok);

// Khusus Admin
router.post('/', izinkanPeran('admin'), stokController.tambahStok);
router.put('/:id', izinkanPeran('admin'), validasiId, stokController.ubahStok);
router.delete('/:id', izinkanPeran('admin'), validasiId, stokController.hapusStok);

module.exports = router;
