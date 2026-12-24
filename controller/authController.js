const bcrypt = require('bcrypt');
const db = require('../models');
const {
  GOLONGAN_DARAH, kosong, rapikanTeks, namaValid, emailValid, teleponValid, sandiValid
} = require('../utils/validasi');
const { cariAkunByEmail, cariAkunById, simpanDenganEmailUnik } = require('../utils/pengguna');
const { buatAccessToken, buatRefreshToken, cekRefreshToken } = require('../utils/token');

const PESAN_REFRESH_GAGAL = 'Refresh token tidak berlaku, silakan login kembali';

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { peran, kata_sandi, golongan_darah, ...isian } = req.body || {};

    // Admin tidak dapat register (REQ-06)
    if (peran !== 'pendonor' && peran !== 'pemohon') {
      return res.status(400).json({ pesan: "Peran harus 'pendonor' atau 'pemohon'" });
    }

    const nama_lengkap = rapikanTeks(isian.nama_lengkap);
    const email = rapikanTeks(isian.email).toLowerCase();
    const no_telepon = rapikanTeks(isian.no_telepon);
    const sandi = kosong(kata_sandi) ? '' : String(kata_sandi);
    const golongan = rapikanTeks(golongan_darah).toUpperCase();

    if (!namaValid(nama_lengkap)) {
      return res.status(400).json({ pesan: 'Nama harus 3-120 karakter berisi huruf, spasi, titik, atau apostrof' });
    }
    if (!emailValid(email)) {
      return res.status(400).json({ pesan: 'Format email tidak valid' });
    }
    if (!sandiValid(sandi)) {
      return res.status(400).json({ pesan: 'Kata sandi harus 8-72 karakter tanpa spasi' });
    }
    if (!teleponValid(no_telepon)) {
      return res.status(400).json({ pesan: 'Nomor telepon harus diawali 08 dan berisi 10-13 angka' });
    }

    // Golongan darah wajib untuk Pendonor dan opsional untuk Pemohon
    const golonganBolehKosong = peran === 'pemohon' && golongan === '';
    if (!golonganBolehKosong && !GOLONGAN_DARAH.includes(golongan)) {
      return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
    }

    const data = {
      nama_lengkap,
      email,
      no_telepon,
      kata_sandi_hash: await bcrypt.hash(sandi, 10),
      golongan_darah: golongan || null
    };

    const akun = await simpanDenganEmailUnik(email, (transaction) => (
      peran === 'pendonor'
        ? db.Pendonor.create({ ...data, status_verifikasi: 'menunggu' }, { transaction })
        : db.Pemohon.create(data, { transaction })
    ));
    if (!akun) {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }

    return res.status(201).json({
      pesan: 'Register berhasil, silakan login',
      data: { id: akun.id_pendonor || akun.id_pemohon, peran, nama_lengkap, email }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, kata_sandi } = req.body || {};
    if (kosong(email) || kosong(kata_sandi)) {
      return res.status(400).json({ pesan: 'Email dan kata sandi wajib diisi' });
    }

    const hasil = await cariAkunByEmail(rapikanTeks(email).toLowerCase());
    const cocok = hasil
      ? await bcrypt.compare(String(kata_sandi), hasil.akun.kata_sandi_hash)
      : false;

    // Pesan sama untuk email tidak terdaftar dan kata sandi salah (REQ-08)
    if (!cocok) {
      return res.status(401).json({ pesan: 'Email atau kata sandi salah' });
    }

    const { id, peran, akun } = hasil;
    return res.status(200).json({
      pesan: 'Login berhasil',
      data: {
        access_token: buatAccessToken({ id, peran }),
        refresh_token: buatRefreshToken({ id, peran }),
        pengguna: { id, peran, nama_lengkap: akun.nama_lengkap, email: akun.email }
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/refresh
async function refresh(req, res, next) {
  try {
    let payload;
    try {
      payload = cekRefreshToken(req.body?.refresh_token);
    } catch {
      return res.status(401).json({ pesan: PESAN_REFRESH_GAGAL });
    }

    // Akun yang sudah dihapus tidak mendapat access token baru (REQ-09)
    const { id, peran } = payload;
    if (!await cariAkunById(peran, id)) {
      return res.status(401).json({ pesan: PESAN_REFRESH_GAGAL });
    }

    return res.status(200).json({
      pesan: 'Access token diperbarui',
      data: { access_token: buatAccessToken({ id, peran }) }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  refresh
};
