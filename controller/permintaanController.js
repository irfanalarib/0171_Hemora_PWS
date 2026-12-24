const { Op } = require('sequelize');
const db = require('../models');
const { GOLONGAN_DARAH, kosong, rapikanTeks, bilanganValid, polaCari } = require('../utils/validasi');

const PermintaanDarah = db.PermintaanDarah;

const STATUS_PERMINTAAN = ['menunggu', 'disetujui', 'ditolak', 'terpenuhi'];
const PESAN_TIDAK_ADA = 'Data permintaan tidak ditemukan';

// Data Pemohon yang ikut ditampilkan pada permintaan
const DENGAN_PEMOHON = {
  model: db.Pemohon,
  as: 'pemohon',
  attributes: ['id_pemohon', 'nama_lengkap', 'no_telepon']
};

// Pemohon hanya boleh mengakses permintaan miliknya, Admin boleh semuanya
function bukanPemilik(pengguna, permintaan) {
  return pengguna.peran === 'pemohon' && permintaan.id_pemohon !== pengguna.id;
}

// Merapikan isian permintaan dari body
function ambilIsian(body) {
  const { golongan_darah, jumlah_kantong, nama_rumah_sakit_atau_lokasi } = body || {};
  return {
    golongan_darah: rapikanTeks(golongan_darah).toUpperCase(),
    jumlah_kantong,
    nama_rumah_sakit_atau_lokasi: rapikanTeks(nama_rumah_sakit_atau_lokasi)
  };
}

// Mengembalikan pesan kesalahan, atau null jika isian benar
function cekIsian({ golongan_darah, jumlah_kantong, nama_rumah_sakit_atau_lokasi: lokasi }) {
  if (!GOLONGAN_DARAH.includes(golongan_darah)) return 'Golongan darah harus A, B, AB, atau O';
  if (!bilanganValid(jumlah_kantong, 1)) return 'Jumlah kantong harus bilangan bulat minimal 1';
  if (!lokasi || lokasi.length > 150) return 'Nama rumah sakit atau lokasi wajib diisi, maksimal 150 karakter';
  return null;
}

// GET /api/permintaan?cari=&golongan=&status=
async function daftarPermintaan(req, res, next) {
  try {
    const { cari, golongan, status } = req.query;
    const where = {};

    if (req.pengguna.peran === 'pemohon') {
      where.id_pemohon = req.pengguna.id;
    }
    if (!kosong(cari)) {
      where[Op.or] = [
        { nama_rumah_sakit_atau_lokasi: { [Op.iLike]: polaCari(cari) } },
        { '$pemohon.nama_lengkap$': { [Op.iLike]: polaCari(cari) } }
      ];
    }
    if (!kosong(golongan)) {
      where.golongan_darah = rapikanTeks(golongan).toUpperCase();
      if (!GOLONGAN_DARAH.includes(where.golongan_darah)) {
        return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
      }
    }
    if (!kosong(status)) {
      where.status_permintaan = rapikanTeks(status).toLowerCase();
      if (!STATUS_PERMINTAAN.includes(where.status_permintaan)) {
        return res.status(400).json({ pesan: `Status harus salah satu dari: ${STATUS_PERMINTAAN.join(', ')}` });
      }
    }

    const permintaan = await PermintaanDarah.findAll({
      where,
      include: [DENGAN_PEMOHON],
      order: [['tanggal_dibuat', 'DESC'], ['id_permintaan', 'DESC']]
    });
    return res.status(200).json({ pesan: 'Berhasil', data: permintaan });
  } catch (err) {
    next(err);
  }
}

// GET /api/permintaan/:id
async function detailPermintaan(req, res, next) {
  try {
    const permintaan = await PermintaanDarah.findByPk(req.params.id, { include: [DENGAN_PEMOHON] });
    if (!permintaan) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }
    if (bukanPemilik(req.pengguna, permintaan)) {
      return res.status(403).json({ pesan: 'Anda tidak berhak mengakses permintaan ini' });
    }
    return res.status(200).json({ pesan: 'Berhasil', data: permintaan });
  } catch (err) {
    next(err);
  }
}

// POST /api/permintaan
async function buatPermintaan(req, res, next) {
  try {
    const isian = ambilIsian(req.body);
    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }

    const permintaan = await PermintaanDarah.create({
      ...isian,
      jumlah_kantong: Number(isian.jumlah_kantong),
      id_pemohon: req.pengguna.id,
      status_permintaan: 'menunggu'
    });
    return res.status(201).json({ pesan: 'Permintaan berhasil dibuat', data: permintaan });
  } catch (err) {
    next(err);
  }
}

// PUT /api/permintaan/:id
async function ubahPermintaan(req, res, next) {
  try {
    const isian = ambilIsian(req.body);
    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }

    const permintaan = await PermintaanDarah.findByPk(req.params.id);
    if (!permintaan) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }
    if (bukanPemilik(req.pengguna, permintaan)) {
      return res.status(403).json({ pesan: 'Anda tidak berhak mengubah permintaan ini' });
    }

    // Syarat status ikut di WHERE karena Admin bisa menyetujui pada saat yang sama
    const [jumlah] = await PermintaanDarah.update(
      { ...isian, jumlah_kantong: Number(isian.jumlah_kantong) },
      { where: { id_permintaan: permintaan.id_permintaan, status_permintaan: 'menunggu' } }
    );
    if (jumlah === 0) {
      return res.status(409).json({ pesan: 'Permintaan hanya dapat diubah saat berstatus menunggu' });
    }
    await permintaan.reload();
    return res.status(200).json({ pesan: 'Permintaan berhasil diperbarui', data: permintaan });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/permintaan/:id
async function hapusPermintaan(req, res, next) {
  try {
    const permintaan = await PermintaanDarah.findByPk(req.params.id);
    if (!permintaan) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }
    if (bukanPemilik(req.pengguna, permintaan)) {
      return res.status(403).json({ pesan: 'Anda tidak berhak menghapus permintaan ini' });
    }

    // Pemohon hanya dapat menghapus yang 'menunggu', Admin hanya yang 'ditolak'.
    // Syaratnya ikut di WHERE agar permintaan yang baru disetujui tidak ikut terhapus.
    const status = req.pengguna.peran === 'pemohon' ? 'menunggu' : 'ditolak';
    const jumlah = await PermintaanDarah.destroy({
      where: { id_permintaan: permintaan.id_permintaan, status_permintaan: status }
    });
    if (jumlah === 0) {
      return res.status(409).json({ pesan: `Permintaan hanya dapat dihapus saat berstatus ${status}` });
    }
    return res.status(200).json({ pesan: 'Permintaan berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

// PUT /api/permintaan/:id/setujui
async function setujuiPermintaan(req, res, next) {
  try {
    // Jika terjadi error di dalam transaksi, semua perubahan dibatalkan
    const { status, ...respons } = await db.sequelize.transaction(async (transaction) => {
      // lock: baris dikunci (SELECT ... FOR UPDATE) sampai transaksi selesai
      const permintaan = await PermintaanDarah.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!permintaan) {
        return { status: 404, pesan: PESAN_TIDAK_ADA };
      }
      if (permintaan.status_permintaan !== 'menunggu') {
        return { status: 409, pesan: 'Hanya permintaan berstatus menunggu yang dapat disetujui' };
      }

      const stok = await db.StokDarah.findOne({
        where: { golongan_darah: permintaan.golongan_darah },
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!stok || stok.jumlah_kantong === 0) {
        return { status: 409, pesan: `Stok golongan darah ${permintaan.golongan_darah} tidak tersedia` };
      }

      // Disalurkan sebanyak yang diminta, atau sebanyak stok jika stok kurang
      const jumlah_disalurkan = Math.min(permintaan.jumlah_kantong, stok.jumlah_kantong);

      await stok.update({
        jumlah_kantong: stok.jumlah_kantong - jumlah_disalurkan,
        terakhir_diperbarui: new Date()
      }, { transaction });

      await permintaan.update({
        status_permintaan: 'disetujui',
        jumlah_disalurkan,
        id_admin: req.pengguna.id
      }, { transaction });

      return { status: 200, pesan: 'Permintaan disetujui', data: permintaan };
    });

    return res.status(status).json(respons);
  } catch (err) {
    next(err);
  }
}

// Mengubah status permintaan dari satu status ke status berikutnya
async function pindahStatus(req, res, next, { dari, ke, perubahan = {} }) {
  try {
    const permintaan = await PermintaanDarah.findByPk(req.params.id);
    if (!permintaan) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }

    const [jumlah] = await PermintaanDarah.update(
      { status_permintaan: ke, ...perubahan },
      { where: { id_permintaan: permintaan.id_permintaan, status_permintaan: dari } }
    );
    if (jumlah === 0) {
      return res.status(409).json({ pesan: `Hanya permintaan berstatus ${dari} yang dapat diubah menjadi ${ke}` });
    }
    await permintaan.reload();
    return res.status(200).json({ pesan: `Status permintaan diubah menjadi ${ke}`, data: permintaan });
  } catch (err) {
    next(err);
  }
}

// PUT /api/permintaan/:id/tolak
function tolakPermintaan(req, res, next) {
  return pindahStatus(req, res, next, {
    dari: 'menunggu',
    ke: 'ditolak',
    perubahan: { id_admin: req.pengguna.id }
  });
}

// PUT /api/permintaan/:id/terpenuhi
function penuhiPermintaan(req, res, next) {
  return pindahStatus(req, res, next, { dari: 'disetujui', ke: 'terpenuhi' });
}

module.exports = {
  daftarPermintaan,
  detailPermintaan,
  buatPermintaan,
  ubahPermintaan,
  hapusPermintaan,
  setujuiPermintaan,
  tolakPermintaan,
  penuhiPermintaan
};
