const bcrypt = require('bcrypt');
const pool = require('../config/db');
const {
  GOLONGAN_DARAH,
  REGEX_EMAIL,
  REGEX_TELEPON,
  BATAS,
  kosong,
  namaValid,
  sandiValid,
} = require('../utils/validasi');
const { cariAkunByEmail, cariAkunById } = require('../utils/pengguna');
const {
  buatAccessToken,
  buatRefreshToken,
  cekRefreshToken,
} = require('../utils/token');

const PESAN_LOGIN_GAGAL = 'Email atau kata sandi salah';
const PESAN_REFRESH_GAGAL = 'Refresh token tidak berlaku, silakan login kembali';

// POST /api/auth/register  (UC-01, REQ-1 s.d. REQ-8)
async function register(req, res, next) {
  try {
    const { peran, nama_lengkap, email, kata_sandi, no_telepon, golongan_darah } = req.body || {};

    // REQ-8: hanya Pendonor dan Pemohon yang bisa register
    if (peran !== 'pendonor' && peran !== 'pemohon') {
      return res.status(400).json({ pesan: "Jenis akun harus 'pendonor' atau 'pemohon'" });
    }

    // REQ-1, REQ-2, REQ-3: isian wajib
    const wajib = [nama_lengkap, email, kata_sandi, no_telepon];
    if (peran === 'pendonor') wajib.push(golongan_darah);
    if (wajib.some(kosong)) {
      return res.status(400).json({ pesan: 'Semua isian wajib harus diisi' });
    }

    const nama = String(nama_lengkap).trim();
    const emailBersih = String(email).trim().toLowerCase();
    const telepon = String(no_telepon).trim();
    const sandi = String(kata_sandi);
    const golongan = kosong(golongan_darah) ? null : String(golongan_darah).trim().toUpperCase();

    // REQ-3: format dan panjang data (aturan sama dengan aplikasi Android)
    if (!namaValid(nama)) {
      return res.status(400).json({ pesan: 'Nama hanya boleh berisi huruf, spasi, titik, atau apostrof (minimal 3 karakter)' });
    }
    if (emailBersih.length > BATAS.EMAIL_MAX || !REGEX_EMAIL.test(emailBersih)) {
      return res.status(400).json({ pesan: 'Format email tidak valid' });
    }
    if (!sandiValid(sandi)) {
      return res.status(400).json({ pesan: 'Kata sandi minimal 8 karakter' });
    }
    if (!REGEX_TELEPON.test(telepon)) {
      return res.status(400).json({ pesan: 'Nomor telepon harus diawali 08 dan berisi 10-13 angka' });
    }
    if (golongan !== null && !GOLONGAN_DARAH.includes(golongan)) {
      return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
    }

    // REQ-4: email unik di tabel admin, pendonor, dan pemohon
    if (await cariAkunByEmail(emailBersih)) {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }

    // REQ-6: kata sandi disimpan sebagai hash bcrypt
    const hash = await bcrypt.hash(sandi, 10);

    let hasil;
    if (peran === 'pendonor') {
      // REQ-5: status_verifikasi selalu 'menunggu', nilai dari aplikasi diabaikan
      [hasil] = await pool.query(
        `INSERT INTO pendonor (nama_lengkap, email, kata_sandi_hash, golongan_darah, no_telepon, status_verifikasi)
         VALUES (?, ?, ?, ?, ?, 'menunggu')`,
        [nama, emailBersih, hash, golongan, telepon]
      );
    } else {
      [hasil] = await pool.query(
        `INSERT INTO pemohon (nama_lengkap, email, kata_sandi_hash, golongan_darah, no_telepon)
         VALUES (?, ?, ?, ?, ?)`,
        [nama, emailBersih, hash, golongan, telepon]
      );
    }

    // REQ-7: tidak ada token saat register; aplikasi mengarahkan ke Login
    res.status(201).json({
      pesan: 'Register berhasil, silakan login',
      data: { id: hasil.insertId, peran },
    });
  } catch (err) {
    // Cadangan jika dua register dengan email sama terjadi bersamaan
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }
    next(err);
  }
}

// POST /api/auth/login  (UC-02, REQ-9, REQ-10)
async function login(req, res, next) {
  try {
    const { email, kata_sandi } = req.body || {};
    if (kosong(email) || kosong(kata_sandi)) {
      return res.status(400).json({ pesan: 'Email dan kata sandi wajib diisi' });
    }

    const akun = await cariAkunByEmail(String(email).trim().toLowerCase());
    const cocok = akun ? await bcrypt.compare(String(kata_sandi), akun.kata_sandi_hash) : false;

    // REQ-10: pesan sama untuk email tidak terdaftar maupun sandi salah
    if (!cocok) {
      return res.status(401).json({ pesan: PESAN_LOGIN_GAGAL });
    }

    // REQ-9: access token [15 menit] dan refresh token [7 hari]
    const payload = { id: akun.id, peran: akun.peran };
    const pengguna = { id: akun.id, nama_lengkap: akun.nama_lengkap, email: akun.email };
    if (akun.peran === 'pendonor') pengguna.status_verifikasi = akun.status_verifikasi;

    res.json({
      pesan: 'Login berhasil',
      data: {
        access_token: buatAccessToken(payload),
        refresh_token: buatRefreshToken(payload),
        peran: akun.peran,
        pengguna,
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/refresh  (REQ-12, Gambar Refresh Token)
async function refresh(req, res, next) {
  try {
    const { refresh_token } = req.body || {};
    if (kosong(refresh_token)) {
      return res.status(401).json({ pesan: PESAN_REFRESH_GAGAL });
    }

    let payload;
    try {
      payload = cekRefreshToken(refresh_token);
    } catch {
      return res.status(401).json({ pesan: PESAN_REFRESH_GAGAL });
    }

    // Akun yang sudah dihapus tidak boleh mendapat access token baru
    const akun = await cariAkunById(payload.peran, payload.id);
    if (!akun) {
      return res.status(401).json({ pesan: PESAN_REFRESH_GAGAL });
    }

    res.json({
      pesan: 'Access token diperbarui',
      data: { access_token: buatAccessToken({ id: payload.id, peran: payload.peran }) },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, refresh };