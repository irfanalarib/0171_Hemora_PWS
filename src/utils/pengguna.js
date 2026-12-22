const pool = require('../config/db');

// Pemetaan peran ke tabel dan kolom id. Nama tabel diambil dari sini,
// bukan dari input pengguna, sehingga aman dipakai di query.
const TABEL_PERAN = {
  admin: { tabel: 'admin', kolomId: 'id_admin' },
  pendonor: { tabel: 'pendonor', kolomId: 'id_pendonor' },
  pemohon: { tabel: 'pemohon', kolomId: 'id_pemohon' },
};

// Mencari akun berdasarkan email di ketiga tabel pengguna (REQ-4, REQ-9)
async function cariAkunByEmail(email) {
  const [rows] = await pool.query(
    `SELECT 'admin' AS peran, id_admin AS id, nama_lengkap, email, kata_sandi_hash,
            NULL AS status_verifikasi
       FROM admin WHERE email = ?
     UNION ALL
     SELECT 'pendonor', id_pendonor, nama_lengkap, email, kata_sandi_hash,
            status_verifikasi
       FROM pendonor WHERE email = ?
     UNION ALL
     SELECT 'pemohon', id_pemohon, nama_lengkap, email, kata_sandi_hash,
            NULL
       FROM pemohon WHERE email = ?
     LIMIT 1`,
    [email, email, email]
  );
  return rows[0] || null;
}

// Memastikan akun pemilik token masih ada (misalnya belum dihapus Admin)
async function cariAkunById(peran, id) {
  const info = TABEL_PERAN[peran];
  if (!info) return null;
  const [rows] = await pool.query(
    `SELECT ${info.kolomId} AS id FROM ${info.tabel} WHERE ${info.kolomId} = ?`,
    [id]
  );
  return rows[0] || null;
}

module.exports = { TABEL_PERAN, cariAkunByEmail, cariAkunById };
