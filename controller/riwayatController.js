const { Op } = require('sequelize');
const db = require('../models');
const { GOLONGAN_DARAH, kosong, rapikanTeks, bilanganValid, polaCari } = require('../utils/validasi');
const { JEDA_HARI, hariIni, tanggalValid } = require('../utils/tanggal');
const {
  cariPelanggaranJeda, sesuaikanStok, perbaruiDonorTerakhir, hitungStatusJeda
} = require('../utils/donor');

const RiwayatDonor = db.RiwayatDonor;

const STATUS_HASIL = ['berhasil', 'gagal', 'tidak_layak'];
const PESAN_STATUS = `Status hasil harus salah satu dari: ${STATUS_HASIL.join(', ')}`;
const PESAN_TIDAK_ADA = 'Data riwayat donor tidak ditemukan';

// Data terkait yang ikut ditampilkan pada riwayat
const DENGAN_RELASI = [
  { model: db.Pendonor, as: 'pendonor', attributes: ['id_pendonor', 'nama_lengkap'] },
  { model: db.JadwalDonor, as: 'jadwal', attributes: ['id_jadwal', 'nama_lokasi', 'tanggal_jadwal'] }
];

// Menghentikan transaksi: semua perubahan dibatalkan, lalu pesan dikirim ke client
class Penolakan extends Error {
  constructor(status, pesan) {
    super(pesan);
    this.kodeStatus = status;
  }
}

// Mengirim Penolakan sebagai respons, error lain diteruskan ke penanganan global
function tanganiError(err, res, next) {
  if (err instanceof Penolakan) {
    return res.status(err.kodeStatus).json({ pesan: err.message });
  }
  return next(err);
}

// Merapikan isian riwayat dari body
function ambilIsian(body) {
  const { id_jadwal, jumlah_kantong, tanggal_donor, status_hasil } = body || {};
  return {
    id_jadwal: kosong(id_jadwal) ? null : id_jadwal,
    jumlah_kantong,
    tanggal_donor: rapikanTeks(tanggal_donor),
    status_hasil: rapikanTeks(status_hasil).toLowerCase()
  };
}

// Mengembalikan pesan kesalahan, atau null jika isian benar
function cekIsian({ id_jadwal, jumlah_kantong, tanggal_donor, status_hasil }) {
  if (id_jadwal !== null && !bilanganValid(id_jadwal, 1)) return 'Id jadwal harus bilangan bulat positif';
  if (!tanggalValid(tanggal_donor)) return 'Tanggal donor harus berformat YYYY-MM-DD';
  if (tanggal_donor > hariIni()) return 'Tanggal donor tidak boleh melewati hari ini';
  if (!STATUS_HASIL.includes(status_hasil)) return PESAN_STATUS;
  if (status_hasil === 'berhasil' && !bilanganValid(jumlah_kantong, 1)) {
    return "Jumlah kantong minimal 1 untuk hasil 'berhasil'";
  }
  return null;
}

// Data yang disimpan. Hasil 'gagal' dan 'tidak_layak' selalu 0 kantong (REQ-43).
function susunData(isian) {
  return {
    id_jadwal: isian.id_jadwal === null ? null : Number(isian.id_jadwal),
    jumlah_kantong: isian.status_hasil === 'berhasil' ? Number(isian.jumlah_kantong) : 0,
    tanggal_donor: isian.tanggal_donor,
    status_hasil: isian.status_hasil
  };
}

// Pendonor dikunci agar dua riwayat miliknya tidak diproses bersamaan
function kunciPendonor(id, transaction) {
  return db.Pendonor.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
}

// Memeriksa jadwal dan jeda donor sebelum riwayat disimpan
async function cekAturan({ data, id_pendonor, kecualiId, transaction }) {
  if (data.id_jadwal !== null && !await db.JadwalDonor.findByPk(data.id_jadwal, { transaction })) {
    throw new Penolakan(404, 'Data jadwal tidak ditemukan');
  }
  if (data.status_hasil === 'berhasil') {
    const lain = await cariPelanggaranJeda({
      id_pendonor,
      tanggal_donor: data.tanggal_donor,
      kecualiId,
      transaction
    });
    if (lain) {
      throw new Penolakan(409, `Jarak dengan donor tanggal ${lain.tanggal_donor} kurang dari ${JEDA_HARI} hari`);
    }
  }
}

// GET /api/riwayat?cari=&golongan=&tanggal=&status=
async function daftarRiwayat(req, res, next) {
  try {
    const { cari, golongan, tanggal, status } = req.query;
    const where = {};

    if (!kosong(cari)) {
      where['$pendonor.nama_lengkap$'] = { [Op.iLike]: polaCari(cari) };
    }
    if (!kosong(golongan)) {
      where.golongan_darah = rapikanTeks(golongan).toUpperCase();
      if (!GOLONGAN_DARAH.includes(where.golongan_darah)) {
        return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
      }
    }
    if (!kosong(tanggal)) {
      where.tanggal_donor = rapikanTeks(tanggal);
      if (!tanggalValid(where.tanggal_donor)) {
        return res.status(400).json({ pesan: 'Tanggal harus berformat YYYY-MM-DD' });
      }
    }
    if (!kosong(status)) {
      where.status_hasil = rapikanTeks(status).toLowerCase();
      if (!STATUS_HASIL.includes(where.status_hasil)) {
        return res.status(400).json({ pesan: PESAN_STATUS });
      }
    }

    const respons = { pesan: 'Berhasil' };

    // Pendonor hanya melihat riwayat miliknya, beserta status jeda donor (REQ-50)
    if (req.pengguna.peran === 'pendonor') {
      const pendonor = await db.Pendonor.findByPk(req.pengguna.id);
      if (!pendonor) {
        return res.status(404).json({ pesan: 'Akun tidak ditemukan' });
      }
      where.id_pendonor = pendonor.id_pendonor;
      respons.status_jeda = hitungStatusJeda(pendonor.tanggal_donor_terakhir);
    }

    respons.data = await RiwayatDonor.findAll({
      where,
      include: DENGAN_RELASI,
      order: [['tanggal_donor', 'DESC'], ['id_riwayat', 'DESC']]
    });
    return res.status(200).json(respons);
  } catch (err) {
    next(err);
  }
}

// GET /api/riwayat/:id
async function detailRiwayat(req, res, next) {
  try {
    const riwayat = await RiwayatDonor.findByPk(req.params.id, { include: DENGAN_RELASI });
    if (!riwayat) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }
    if (req.pengguna.peran === 'pendonor' && riwayat.id_pendonor !== req.pengguna.id) {
      return res.status(403).json({ pesan: 'Anda tidak berhak mengakses riwayat ini' });
    }
    return res.status(200).json({ pesan: 'Berhasil', data: riwayat });
  } catch (err) {
    next(err);
  }
}

// POST /api/riwayat
async function tambahRiwayat(req, res, next) {
  try {
    const id_pendonor = req.body?.id_pendonor;
    if (!bilanganValid(id_pendonor, 1)) {
      return res.status(400).json({ pesan: 'Id pendonor harus bilangan bulat positif' });
    }
    const isian = ambilIsian(req.body);
    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }
    const data = susunData(isian);

    // Riwayat, stok, dan tanggal donor terakhir berubah bersama atau tidak sama sekali
    const riwayat = await db.sequelize.transaction(async (transaction) => {
      const pendonor = await kunciPendonor(Number(id_pendonor), transaction);
      if (!pendonor) {
        throw new Penolakan(404, 'Data pendonor tidak ditemukan');
      }
      if (pendonor.status_verifikasi !== 'terverifikasi') {
        throw new Penolakan(409, 'Riwayat hanya dapat dicatat untuk pendonor terverifikasi');
      }
      await cekAturan({ data, id_pendonor: pendonor.id_pendonor, transaction });

      const baru = await RiwayatDonor.create({
        ...data,
        id_pendonor: pendonor.id_pendonor,
        id_admin: req.pengguna.id,
        golongan_darah: pendonor.golongan_darah
      }, { transaction });

      const kendala = await sesuaikanStok({
        golongan_darah: baru.golongan_darah,
        selisih: baru.jumlah_kantong,
        transaction
      });
      if (kendala) {
        throw new Penolakan(409, kendala);
      }
      await perbaruiDonorTerakhir(pendonor, transaction);
      return baru;
    });

    return res.status(201).json({ pesan: 'Riwayat donor berhasil dicatat', data: riwayat });
  } catch (err) {
    return tanganiError(err, res, next);
  }
}

// PUT /api/riwayat/:id
async function ubahRiwayat(req, res, next) {
  try {
    const isian = ambilIsian(req.body);
    const kesalahan = cekIsian(isian);
    if (kesalahan) {
      return res.status(400).json({ pesan: kesalahan });
    }
    const data = susunData(isian);

    const lama = await RiwayatDonor.findByPk(req.params.id);
    if (!lama) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }
    const { id_pendonor } = req.body;
    if (!kosong(id_pendonor) && Number(id_pendonor) !== lama.id_pendonor) {
      return res.status(400).json({ pesan: 'Pendonor pada riwayat tidak dapat diganti' });
    }

    const riwayat = await db.sequelize.transaction(async (transaction) => {
      const pendonor = await kunciPendonor(lama.id_pendonor, transaction);

      // Dibaca ulang setelah dikunci, karena bisa berubah sejak pembacaan pertama
      const terkini = await RiwayatDonor.findByPk(lama.id_riwayat, { transaction });
      if (!terkini) {
        throw new Penolakan(404, PESAN_TIDAK_ADA);
      }
      await cekAturan({
        data,
        id_pendonor: terkini.id_pendonor,
        kecualiId: terkini.id_riwayat,
        transaction
      });

      // Contoh: dari 2 kantong menjadi 1 berarti stok dikurangi 1
      const kendala = await sesuaikanStok({
        golongan_darah: terkini.golongan_darah,
        selisih: data.jumlah_kantong - terkini.jumlah_kantong,
        transaction
      });
      if (kendala) {
        throw new Penolakan(409, kendala);
      }
      await terkini.update(data, { transaction });
      await perbaruiDonorTerakhir(pendonor, transaction);
      return terkini;
    });

    return res.status(200).json({ pesan: 'Riwayat donor berhasil diperbarui', data: riwayat });
  } catch (err) {
    return tanganiError(err, res, next);
  }
}

// DELETE /api/riwayat/:id
async function hapusRiwayat(req, res, next) {
  try {
    const lama = await RiwayatDonor.findByPk(req.params.id);
    if (!lama) {
      return res.status(404).json({ pesan: PESAN_TIDAK_ADA });
    }

    await db.sequelize.transaction(async (transaction) => {
      const pendonor = await kunciPendonor(lama.id_pendonor, transaction);
      const terkini = await RiwayatDonor.findByPk(lama.id_riwayat, { transaction });
      if (!terkini) {
        throw new Penolakan(404, PESAN_TIDAK_ADA);
      }

      // Kantong dari donor ini ditarik kembali dari stok
      const kendala = await sesuaikanStok({
        golongan_darah: terkini.golongan_darah,
        selisih: -terkini.jumlah_kantong,
        transaction
      });
      if (kendala) {
        throw new Penolakan(409, kendala);
      }
      await terkini.destroy({ transaction });
      await perbaruiDonorTerakhir(pendonor, transaction);
    });

    return res.status(200).json({ pesan: 'Riwayat donor berhasil dihapus' });
  } catch (err) {
    return tanganiError(err, res, next);
  }
}

module.exports = {
  daftarRiwayat,
  detailRiwayat,
  tambahRiwayat,
  ubahRiwayat,
  hapusRiwayat
};
