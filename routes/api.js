const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth'));
router.use('/profil', require('./profil'));
router.use('/pendonor', require('./pendonor'));
router.use('/stok', require('./stok'));
router.use('/permintaan', require('./permintaan'));
router.use('/jadwal', require('./jadwal'));
router.use('/riwayat', require('./riwayat'));

module.exports = router;
