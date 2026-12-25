const { Op } = require('sequelize');
const db = require('../models');
const { kosong, rapikanTeks, bilanganValid, polaCari } = require('../utils/validasi');
const { hariIni, tanggalValid } = require('../utils/tanggal');
const { masihDirujuk } = require('../utils/kesalahan');

const JadwalDonor = db.JadwalDonor;

const STATUS_JADWAL = ['aktif', 'penuh', 'selesai', 'dibatalkan'];
const PESAN_STATUS = `Status harus salah satu dari: ${STATUS_JADWAL.join(', ')}`;
const PESAN_TIDAK_ADA = 'Data jadwal tidak ditemukan';

// Merapikan isian jadwal dari body
function ambilIsian(body) {
  const { nama_lokasi, alamat_lokasi, tanggal_jadwal, waktu_jadwal, kuota } = body || {};
  return {
    nama_lokasi: rapikanTeks(nama_lokasi),
    alamat_lokasi: rapikanTeks(alamat_lokasi),
    tanggal_jadwal: rapikanTeks(tanggal_jadwal),
    waktu_jadwal: rapikanTeks(waktu_jadwal),
    kuota
  };
}

// Mengembalikan pesan kesalahan, atau null jika isian benar
function cekIsian({ nama_lokasi, alamat_lokasi, tanggal_jadwal, waktu_jadwal, kuota }) {
  if (!nama_lokasi || nama_lokasi.length > 150) return 'Nama lokasi wajib diisi, maksimal 150 karakter';
  if (!alamat_lokasi || alamat_lokasi.length > 255) return 'Alamat lokasi wajib diisi, maksimal 255 karakter';
  if (!tanggalValid(tanggal_jadwal)) return 'Tanggal jadwal harus berformat YYYY-MM-DD';
  if (!waktu_jadwal || waktu_jadwal.length > 50) return 'Waktu jadwal wajib diisi, maksimal 50 karakter';
  if (!bilanganValid(kuota, 1)) return 'Kuota harus bilangan bulat minimal 1';
  return null;
}

// GET /api/jadwal?cari=&tanggal=&status=
async function daftarJadwal(req, res, next) {
  try {
    const { cari, tanggal, status } = req.query;
    const where = {};

    if (!kosong(cari)) {
      where[Op.or] = [
        { nama_lokasi: { [Op.iLike]: polaCari(cari) } },
        { alamat_lokasi: { [Op.iLike]: polaCari(cari) } }
      ];
    }
    if (!kosong(tanggal)) {
      where.tanggal_jadwal = rapikanTeks(tanggal);
      if (!tanggalValid(where.tanggal_jadwal)) {
        return res.status(400).json({ pesan: 'Tanggal harus berformat YYYY-MM-DD' });
      }
    }

    // Pendonor hanya melihat jadwal aktif, penyaring status hanya untuk Admin (REQ-36, REQ-37)
    if (req.pengguna.peran === 'pendonor') {
      where.status_jadwal = 'aktif';
    } else if (!kosong(status)) {
      where.status_jadwal = rapikanTeks(status).toLowerCase();
      if (!STATUS_JADWAL.includes(where.status_jadwal)) {
        return res.status(400).json({ pesan: PESAN_STATUS });
      }
    }

    const jadwal = await JadwalDonor.findAll({
      where,
      order: [['tanggal_jadwal', 'ASC'], ['id_jadwal', 'ASC']]
    });
    return res.status(200).json({ pesan: 'Berhasil', data: jadwal });
  } catch (err) {
    next(err);
  }
}

// GET /api/jadwal/:id
async function detailJadwal(req, res, next) {
  try {
    const jadwal = await JadwalDonor.findByPk(req.params.id);
    if (!jadwal) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }
    if (req.pengguna.peran === 'pendonor' && jadwal.status_jadwal !== 'aktif') {
      return res.status(403).json({ pesan: 'Pendonor hanya dapat melihat jadwal yang aktif' });
    }
    return res.status(200).json({ pesan: 'Berhasil', data: jadwal });
  } catch (err) {
    next(err);
  }
}

// POST /api/jadwal
async function tambahJadwal(req, res, next) {
  try {
    const isian = ambilIsian(req.body);
    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }
    if (isian.tanggal_jadwal < hariIni()) {
      return res.status(400).json({ pesan: 'Tanggal jadwal tidak boleh sudah lewat' });
    }

    const jadwal = await JadwalDonor.create({
      ...isian,
      kuota: Number(isian.kuota),
      id_admin: req.pengguna.id,
      status_jadwal: 'aktif'
    });
    return res.status(201).json({ pesan: 'Jadwal berhasil ditambahkan', data: jadwal });
  } catch (err) {
    next(err);
  }
}

// PUT /api/jadwal/:id
async function ubahJadwal(req, res, next) {
  try {
    // Tanggal lewat boleh di sini, karena jadwal lama perlu ditandai 'selesai'
    const isian = ambilIsian(req.body);
    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }

    const jadwal = await JadwalDonor.findByPk(req.params.id);
    if (!jadwal) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }

    // Jika status tidak dikirim, status lama dipertahankan
    const status_jadwal = rapikanTeks(req.body.status_jadwal).toLowerCase() || jadwal.status_jadwal;
    if (!STATUS_JADWAL.includes(status_jadwal)) {
      return res.status(400).json({ pesan: PESAN_STATUS });
    }

    await jadwal.update({ ...isian, kuota: Number(isian.kuota), status_jadwal });
    return res.status(200).json({ pesan: 'Jadwal berhasil diperbarui', data: jadwal });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/jadwal/:id
async function hapusJadwal(req, res, next) {
  try {
    const jadwal = await JadwalDonor.findByPk(req.params.id);
    if (!jadwal) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }
    await jadwal.destroy();
    return res.status(200).json({ pesan: 'Jadwal berhasil dihapus' });
  } catch (err) {
    if (masihDirujuk(err)) {
      return res.status(409).json({ pesan: 'Jadwal tidak dapat dihapus karena dirujuk riwayat donor' });
    }
    next(err);
  }
}

module.exports = {
  daftarJadwal,
  detailJadwal,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal
};
