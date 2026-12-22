const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  // DATE dan DATETIME dikembalikan sebagai teks apa adanya ("2026-12-06"),
  // bukan objek Date, agar tanggal tidak bergeser karena zona waktu.
  dateStrings: true,
});

module.exports = pool;