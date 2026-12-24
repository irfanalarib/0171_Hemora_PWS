const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const db = require('../models');
const {
  GOLONGAN_DARAH, kosong, rapikanTeks, namaValid, emailValid, teleponValid, sandiValid, polaCari
} = require('../utils/validasi');
const { simpanDenganEmailUnik } = require('../utils/pengguna');
const { masihDirujuk } = require('../utils/kesalahan');

const Pendonor = db.Pendonor;

const STATUS_VERIFIKASI = ['menunggu', 'terverifikasi', 'ditolak'];
const TANPA_SANDI = { exclude: ['kata_sandi_hash'] };

// Merapikan isian pendonor dari body
function ambilIsian(body) {
  const { nama_lengkap, email, no_telepon, golongan_darah } = body || {};
  return {
    nama_lengkap: rapikanTeks(nama_lengkap),
    email: rapikanTeks(email).toLowerCase(),
    no_telepon: rapikanTeks(no_telepon),
    golongan_darah: rapikanTeks(golongan_darah).toUpperCase()
  };
}

// Mengembalikan pesan kesalahan, atau null jika isian benar
function cekIsian({ nama_lengkap, email, no_telepon, golongan_darah }) {
  if (!namaValid(nama_lengkap)) return 'Nama harus 3-120 karakter berisi huruf, spasi, titik, atau apostrof';
  if (!emailValid(email)) return 'Format email tidak valid';
  if (!teleponValid(no_telepon)) return 'Nomor telepon harus diawali 08 dan berisi 10-13 angka';
  if (!GOLONGAN_DARAH.includes(golongan_darah)) return 'Golongan darah harus A, B, AB, atau O';
  return null;
}

// GET /api/pendonor?cari=&golongan=&status=
async function daftarPendonor(req, res, next) {
  try {
    const { cari, golongan, status } = req.query;
    const where = {};

    if (!kosong(cari)) {
      where[Op.or] = [
        { nama_lengkap: { [Op.iLike]: polaCari(cari) } },
        { email: { [Op.iLike]: polaCari(cari) } }
      ];
    }
    if (!kosong(golongan)) {
      where.golongan_darah = rapikanTeks(golongan).toUpperCase();
      if (!GOLONGAN_DARAH.includes(where.golongan_darah)) {
        return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
      }
    }
    if (!kosong(status)) {
      where.status_verifikasi = rapikanTeks(status).toLowerCase();
      if (!STATUS_VERIFIKASI.includes(where.status_verifikasi)) {
        return res.status(400).json({ pesan: `Status harus salah satu dari: ${STATUS_VERIFIKASI.join(', ')}` });
      }
    }

    const pendonor = await Pendonor.findAll({
      where,
      attributes: TANPA_SANDI,
      order: [['nama_lengkap', 'ASC'], ['id_pendonor', 'ASC']]
    });
    return res.status(200).json({ pesan: 'Berhasil', data: pendonor });
  } catch (err) {
    next(err);
  }
}

// GET /api/pendonor/:id
async function detailPendonor(req, res, next) {
  try {
    const pendonor = await Pendonor.findByPk(req.params.id, { attributes: TANPA_SANDI });
    if (!pendonor) {
      return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
    }
    return res.status(200).json({ pesan: 'Berhasil', data: pendonor });
  } catch (err) {
    next(err);
  }
}

// POST /api/pendonor
async function tambahPendonor(req, res, next) {
  try {
    const isian = ambilIsian(req.body);
    const sandi = kosong(req.body?.kata_sandi) ? '' : String(req.body.kata_sandi);

    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }
    if (!sandiValid(sandi)) {
      return res.status(400).json({ pesan: 'Kata sandi harus 8-72 karakter tanpa spasi' });
    }

    const kata_sandi_hash = await bcrypt.hash(sandi, 10);
    const baru = await simpanDenganEmailUnik(isian.email, (transaction) => (
      Pendonor.create({ ...isian, kata_sandi_hash, status_verifikasi: 'menunggu' }, { transaction })
    ));
    if (!baru) {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }

    const { kata_sandi_hash: _, ...data } = baru.toJSON();
    return res.status(201).json({ pesan: 'Pendonor berhasil ditambahkan', data });
  } catch (err) {
    next(err);
  }
}

// PUT /api/pendonor/:id
async function ubahPendonor(req, res, next) {
  try {
    const isian = ambilIsian(req.body);
    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }

    const pendonor = await Pendonor.findByPk(req.params.id, { attributes: TANPA_SANDI });
    if (!pendonor) {
      return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
    }

    // Email miliknya sendiri boleh dipakai lagi
    const pemilik = { peran: 'pendonor', id: pendonor.id_pendonor };
    const hasil = await simpanDenganEmailUnik(isian.email, (transaction) => (
      pendonor.update(isian, { transaction })
    ), pemilik);
    if (!hasil) {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }
    return res.status(200).json({ pesan: 'Data pendonor berhasil diperbarui', data: hasil });
  } catch (err) {
    next(err);
  }
}

// PUT /api/pendonor/:id/verifikasi
async function verifikasiPendonor(req, res, next) {
  try {
    const status_verifikasi = rapikanTeks(req.body?.status_verifikasi).toLowerCase();
    if (status_verifikasi !== 'terverifikasi' && status_verifikasi !== 'ditolak') {
      return res.status(400).json({ pesan: "Status verifikasi harus 'terverifikasi' atau 'ditolak'" });
    }

    const pendonor = await Pendonor.findByPk(req.params.id);
    if (!pendonor) {
      return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
    }

    // Syarat status ikut di WHERE agar dua request bersamaan tidak saling menimpa
    const [jumlah] = await Pendonor.update(
      { status_verifikasi },
      { where: { id_pendonor: req.params.id, status_verifikasi: 'menunggu' } }
    );
    if (jumlah === 0) {
      return res.status(409).json({ pesan: "Status verifikasi hanya dapat diubah dari 'menunggu'" });
    }
    return res.status(200).json({
      pesan: 'Status verifikasi berhasil diperbarui',
      data: { id_pendonor: pendonor.id_pendonor, status_verifikasi }
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/pendonor/:id
async function hapusPendonor(req, res, next) {
  try {
    const pendonor = await Pendonor.findByPk(req.params.id);
    if (!pendonor) {
      return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
    }
    await pendonor.destroy();
    return res.status(200).json({ pesan: 'Pendonor berhasil dihapus' });
  } catch (err) {
    if (masihDirujuk(err)) {
      return res.status(409).json({ pesan: 'Pendonor tidak dapat dihapus karena memiliki riwayat donor' });
    }
    next(err);
  }
}

module.exports = {
  daftarPendonor,
  detailPendonor,
  tambahPendonor,
  ubahPendonor,
  verifikasiPendonor,
  hapusPendonor
};
