const pool = require('../config/db');
const { GOLONGAN_DARAH, REGEX_TELEPON, kosong, namaValid } = require('../utils/validasi');

// GET /api/profil  (UC-04: data awal halaman Profil dan Beranda Pendonor)
async function lihatProfil(req, res, next) {
  try {
    const { id, peran } = req.pengguna;
    let rows;
    if (peran === 'pendonor') {
      [rows] = await pool.query(
        `SELECT id_pendonor AS id, nama_lengkap, email, golongan_darah, no_telepon,
                status_verifikasi, tanggal_donor_terakhir, tanggal_dibuat
           FROM pendonor WHERE id_pendonor = ?`,
        [id]
      );
    } else {
      [rows] = await pool.query(
        `SELECT id_pemohon AS id, nama_lengkap, email, golongan_darah, no_telepon, tanggal_dibuat
           FROM pemohon WHERE id_pemohon = ?`,
        [id]
      );
    }

    if (rows.length === 0) {
      return res.status(404).json({ pesan: 'Akun tidak ditemukan' });
    }
    res.json({ pesan: 'Berhasil', data: { peran, ...rows[0] } });
  } catch (err) {
    next(err);
  }
}

// PUT /api/profil  (UC-04, REQ-24 s.d. REQ-26)
async function perbaruiProfil(req, res, next) {
  try {
    const { id, peran } = req.pengguna;
    // REQ-26: hanya 3 field ini yang dibaca; status_verifikasi, email, dan
    // kata sandi diabaikan walaupun ikut dikirim
    const { nama_lengkap, no_telepon, golongan_darah } = req.body || {};

    // REQ-24: golongan darah wajib untuk Pendonor; REQ-25: opsional untuk Pemohon
    const wajib = [nama_lengkap, no_telepon];
    if (peran === 'pendonor') wajib.push(golongan_darah);
    if (wajib.some(kosong)) {
      return res.status(400).json({ pesan: 'Semua isian wajib harus diisi' });
    }

    const nama = String(nama_lengkap).trim();
    const telepon = String(no_telepon).trim();
    const golongan = kosong(golongan_darah) ? null : String(golongan_darah).trim().toUpperCase();

    // Aturan sama dengan register
    if (!namaValid(nama)) {
      return res.status(400).json({ pesan: 'Nama hanya boleh berisi huruf, spasi, titik, atau apostrof (minimal 3 karakter)' });
    }
    if (!REGEX_TELEPON.test(telepon)) {
      return res.status(400).json({ pesan: 'Nomor telepon harus diawali 08 dan berisi 10-13 angka' });
    }
    if (golongan !== null && !GOLONGAN_DARAH.includes(golongan)) {
      return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
    }

    let hasil;
    if (peran === 'pendonor') {
      [hasil] = await pool.query(
        'UPDATE pendonor SET nama_lengkap = ?, no_telepon = ?, golongan_darah = ? WHERE id_pendonor = ?',
        [nama, telepon, golongan, id]
      );
    } else {
      // Pemohon: golongan kosong disimpan sebagai NULL (REQ-25)
      [hasil] = await pool.query(
        'UPDATE pemohon SET nama_lengkap = ?, no_telepon = ?, golongan_darah = ? WHERE id_pemohon = ?',
        [nama, telepon, golongan, id]
      );
    }

    if (hasil.affectedRows === 0) {
      return res.status(404).json({ pesan: 'Akun tidak ditemukan' });
    }
    res.json({ pesan: 'Profil berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

module.exports = { lihatProfil, perbaruiProfil };