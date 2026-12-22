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
const { cariAkunByEmail } = require('../utils/pengguna');

const KOLOM_PENDONOR = `id_pendonor AS id, nama_lengkap, email, golongan_darah, no_telepon,
  status_verifikasi, tanggal_donor_terakhir, tanggal_dibuat`;

const HASIL_VERIFIKASI = ['terverifikasi', 'ditolak'];

// Merapikan isian pendonor dari body request
function ambilIsian(body) {
  const { nama_lengkap, email, no_telepon, golongan_darah } = body || {};
  return {
    nama: kosong(nama_lengkap) ? '' : String(nama_lengkap).trim(),
    email: kosong(email) ? '' : String(email).trim().toLowerCase(),
    telepon: kosong(no_telepon) ? '' : String(no_telepon).trim(),
    golongan: kosong(golongan_darah) ? '' : String(golongan_darah).trim().toUpperCase(),
  };
}

// Memeriksa isian pendonor (aturan REQ-3); mengembalikan pesan error atau null
function cekIsian({ nama, email, telepon, golongan }) {
  if (!namaValid(nama)) {
    return 'Nama hanya boleh berisi huruf, spasi, titik, atau apostrof (minimal 3 karakter)';
  }
  if (email.length > BATAS.EMAIL_MAX || !REGEX_EMAIL.test(email)) {
    return 'Format email tidak valid';
  }
  if (!REGEX_TELEPON.test(telepon)) {
    return 'Nomor telepon harus diawali 08 dan berisi 10-13 angka';
  }
  if (!GOLONGAN_DARAH.includes(golongan)) {
    return 'Golongan darah harus A, B, AB, atau O';
  }
  return null;
}

// GET /api/pendonor?cari=&golongan=&status=  (REQ-17, REQ-23)
async function daftarPendonor(req, res, next) {
  try {
    const kondisi = [];
    const nilai = [];
    if (!kosong(req.query.cari)) {
      const kata = `%${String(req.query.cari).trim()}%`;
      kondisi.push('(nama_lengkap LIKE ? OR email LIKE ?)');
      nilai.push(kata, kata);
    }
    if (!kosong(req.query.golongan)) {
      kondisi.push('golongan_darah = ?');
      nilai.push(String(req.query.golongan).trim().toUpperCase());
    }
    if (!kosong(req.query.status)) {
      kondisi.push('status_verifikasi = ?');
      nilai.push(String(req.query.status).trim().toLowerCase());
    }
    const where = kondisi.length ? `WHERE ${kondisi.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT ${KOLOM_PENDONOR} FROM pendonor ${where} ORDER BY nama_lengkap`,
      nilai
    );
    res.json({ pesan: 'Berhasil', data: rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/pendonor/:id  (REQ-18)
async function detailPendonor(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT ${KOLOM_PENDONOR} FROM pendonor WHERE id_pendonor = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
    }
    res.json({ pesan: 'Berhasil', data: rows[0] });
  } catch (err) {
    next(err);
  }
}

// POST /api/pendonor  (REQ-16): status_verifikasi otomatis 'menunggu'
async function tambahPendonor(req, res, next) {
  try {
    const isian = ambilIsian(req.body);
    const sandi = kosong(req.body?.kata_sandi) ? '' : String(req.body.kata_sandi);

    const pesanError = cekIsian(isian);
    if (pesanError) return res.status(400).json({ pesan: pesanError });
    if (!sandiValid(sandi)) {
      return res.status(400).json({ pesan: 'Kata sandi minimal 8 karakter tanpa spasi' });
    }
    if (await cariAkunByEmail(isian.email)) {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }

    const hash = await bcrypt.hash(sandi, 10);
    const [hasil] = await pool.query(
      `INSERT INTO pendonor (nama_lengkap, email, kata_sandi_hash, golongan_darah, no_telepon, status_verifikasi)
       VALUES (?, ?, ?, ?, ?, 'menunggu')`,
      [isian.nama, isian.email, hash, isian.golongan, isian.telepon]
    );
    res.status(201).json({ pesan: 'Pendonor berhasil ditambahkan', data: { id: hasil.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }
    next(err);
  }
}

// PUT /api/pendonor/:id  (REQ-19, REQ-26): status_verifikasi tidak diubah di sini
async function ubahPendonor(req, res, next) {
  try {
    const id = Number(req.params.id);
    const isian = ambilIsian(req.body);

    const pesanError = cekIsian(isian);
    if (pesanError) return res.status(400).json({ pesan: pesanError });

    const akun = await cariAkunByEmail(isian.email);
    if (akun && !(akun.peran === 'pendonor' && Number(akun.id) === id)) {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }

    const [hasil] = await pool.query(
      `UPDATE pendonor SET nama_lengkap = ?, email = ?, no_telepon = ?, golongan_darah = ?
        WHERE id_pendonor = ?`,
      [isian.nama, isian.email, isian.telepon, isian.golongan, id]
    );
    if (hasil.affectedRows === 0) {
      return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
    }
    res.json({ pesan: 'Data pendonor berhasil diperbarui' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    }
    next(err);
  }
}

// PUT /api/pendonor/:id/verifikasi  (REQ-20): hanya dari 'menunggu'
async function verifikasiPendonor(req, res, next) {
  try {
    const status = kosong(req.body?.status_verifikasi)
      ? ''
      : String(req.body.status_verifikasi).trim().toLowerCase();
    if (!HASIL_VERIFIKASI.includes(status)) {
      return res.status(400).json({ pesan: "Status verifikasi harus 'terverifikasi' atau 'ditolak'" });
    }

    const [hasil] = await pool.query(
      `UPDATE pendonor SET status_verifikasi = ?
        WHERE id_pendonor = ? AND status_verifikasi = 'menunggu'`,
      [status, req.params.id]
    );
    if (hasil.affectedRows === 0) {
      const [rows] = await pool.query('SELECT 1 FROM pendonor WHERE id_pendonor = ?', [req.params.id]);
      if (rows.length === 0) {
        return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
      }
      return res.status(409).json({ pesan: "Status verifikasi hanya dapat diubah dari 'menunggu'" });
    }
    res.json({ pesan: 'Status verifikasi berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/pendonor/:id  (REQ-21, REQ-22): ditolak jika masih dirujuk
async function hapusPendonor(req, res, next) {
  try {
    const [hasil] = await pool.query('DELETE FROM pendonor WHERE id_pendonor = ?', [req.params.id]);
    if (hasil.affectedRows === 0) {
      return res.status(404).json({ pesan: 'Data pendonor tidak ditemukan' });
    }
    res.json({ pesan: 'Pendonor berhasil dihapus' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ pesan: 'Pendonor tidak dapat dihapus karena masih memiliki jadwal atau riwayat donor' });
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
  hapusPendonor,
};