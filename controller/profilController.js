const db = require('../models');
const { GOLONGAN_DARAH, rapikanTeks, namaValid, teleponValid } = require('../utils/validasi');

// Mengambil akun milik pengguna yang sedang login, tanpa hash kata sandi
function cariProfil({ id, peran }) {
  const model = peran === 'pendonor' ? db.Pendonor : db.Pemohon;
  return model.findByPk(id, { attributes: { exclude: ['kata_sandi_hash'] } });
}

// GET /api/profil
async function lihatProfil(req, res, next) {
  try {
    const profil = await cariProfil(req.pengguna);
    if (!profil) {
      return res.status(404).json({ pesan: 'Akun tidak ditemukan' });
    }
    return res.status(200).json({ pesan: 'Berhasil', data: profil });
  } catch (err) {
    next(err);
  }
}

// PUT /api/profil
async function ubahProfil(req, res, next) {
  try {
    // Hanya tiga isian ini yang dibaca. Email dan status verifikasi diabaikan (REQ-10).
    const body = req.body || {};
    const nama_lengkap = rapikanTeks(body.nama_lengkap);
    const no_telepon = rapikanTeks(body.no_telepon);
    const golongan = rapikanTeks(body.golongan_darah).toUpperCase();

    if (!namaValid(nama_lengkap)) {
      return res.status(400).json({ pesan: 'Nama harus 3-120 karakter berisi huruf, spasi, titik, atau apostrof' });
    }
    if (!teleponValid(no_telepon)) {
      return res.status(400).json({ pesan: 'Nomor telepon harus diawali 08 dan berisi 10-13 angka' });
    }
    const golonganBolehKosong = req.pengguna.peran === 'pemohon' && golongan === '';
    if (!golonganBolehKosong && !GOLONGAN_DARAH.includes(golongan)) {
      return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
    }

    const profil = await cariProfil(req.pengguna);
    if (!profil) {
      return res.status(404).json({ pesan: 'Akun tidak ditemukan' });
    }

    await profil.update({ nama_lengkap, no_telepon, golongan_darah: golongan || null });
    return res.status(200).json({ pesan: 'Profil berhasil diperbarui', data: profil });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  lihatProfil,
  ubahProfil
};
