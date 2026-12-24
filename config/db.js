const db = require('../models');

// Hanya memeriksa koneksi. Tabel dibuat lewat migration, bukan sync().
async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Database berhasil terhubung');
  } catch (err) {
    console.error('Database gagal terhubung:', err.message);
    process.exit(1);
  }
}

module.exports = connectDatabase;
