const db = require('../models');
const { GOLONGAN_DARAH, kosong, rapikanTeks, bilanganValid } = require('../utils/validasi');

const StokDarah = db.StokDarah;

const PESAN_GOLONGAN = 'Golongan darah harus A, B, AB, atau O';
const PESAN_JUMLAH = 'Jumlah kantong dan batas minimum harus bilangan bulat 0 atau lebih';

// GET /api/stok?cari=
async function daftarStok(req, res, next) {
  try {
    const where = {};
    if (!kosong(req.query.cari)) {
      where.golongan_darah = rapikanTeks(req.query.cari).toUpperCase();
      if (!GOLONGAN_DARAH.includes(where.golongan_darah)) {
        return res.status(400).json({ pesan: PESAN_GOLONGAN });
      }
    }

    const stok = await StokDarah.findAll({ where, order: [['golongan_darah', 'ASC']] });
    return res.status(200).json({ pesan: 'Berhasil', data: stok });
  } catch (err) {
    next(err);
  }
}

// GET /api/stok/:id
async function detailStok(req, res, next) {
  try {
    const stok = await StokDarah.findByPk(req.params.id);
    if (!stok) {
      return res.status(404).json({ pesan: 'Data stok tidak ditemukan' });
    }
    return res.status(200).json({ pesan: 'Berhasil', data: stok });
  } catch (err) {
    next(err);
  }
}

// POST /api/stok
async function tambahStok(req, res, next) {
  const { jumlah_kantong, batas_minimum } = req.body || {};
  const golongan_darah = rapikanTeks(req.body?.golongan_darah).toUpperCase();
  try {
    if (!GOLONGAN_DARAH.includes(golongan_darah)) {
      return res.status(400).json({ pesan: PESAN_GOLONGAN });
    }
    if (!bilanganValid(jumlah_kantong) || !bilanganValid(batas_minimum)) {
      return res.status(400).json({ pesan: PESAN_JUMLAH });
    }

    const stok = await StokDarah.create({
      golongan_darah,
      jumlah_kantong: Number(jumlah_kantong),
      batas_minimum: Number(batas_minimum)
    });
    return res.status(201).json({ pesan: 'Stok berhasil ditambahkan', data: stok });
  } catch (err) {
    // Satu golongan darah hanya boleh punya satu baris stok (REQ-17)
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ pesan: `Stok golongan darah ${golongan_darah} sudah ada` });
    }
    next(err);
  }
}

// PUT /api/stok/:id
async function ubahStok(req, res, next) {
  try {
    const { jumlah_kantong, batas_minimum } = req.body || {};
    if (!bilanganValid(jumlah_kantong) || !bilanganValid(batas_minimum)) {
      return res.status(400).json({ pesan: PESAN_JUMLAH });
    }

    const stok = await StokDarah.findByPk(req.params.id);
    if (!stok) {
      return res.status(404).json({ pesan: 'Data stok tidak ditemukan' });
    }

    await stok.update({
      jumlah_kantong: Number(jumlah_kantong),
      batas_minimum: Number(batas_minimum),
      terakhir_diperbarui: new Date()
    });
    return res.status(200).json({ pesan: 'Stok berhasil diperbarui', data: stok });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/stok/:id
async function hapusStok(req, res, next) {
  try {
    const stok = await StokDarah.findByPk(req.params.id);
    if (!stok) {
      return res.status(404).json({ pesan: 'Data stok tidak ditemukan' });
    }
    await stok.destroy();
    return res.status(200).json({ pesan: 'Stok berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  daftarStok,
  detailStok,
  tambahStok,
  ubahStok,
  hapusStok
};
