require('dotenv').config({ quiet: true });
const express = require('express');
const connectDatabase = require('./config/db');
const db = require('./models');
const { masihDirujuk } = require('./utils/kesalahan');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cek koneksi server dan database
app.get('/api/health', async (req, res) => {
  try {
    await db.sequelize.authenticate();
    res.status(200).json({ pesan: 'Server berjalan', data: { database: 'terhubung' } });
  } catch (err) {
    console.error('Health check gagal:', err.message);
    res.status(500).json({ pesan: 'Database gagal terhubung' });
  }
});

app.use('/api', require('./routes/api'));

// Endpoint yang tidak terdaftar
app.use((req, res) => {
  res.status(404).json({ pesan: 'Endpoint tidak ditemukan' });
});

// Penanganan error global
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ pesan: 'Format JSON tidak valid' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ pesan: 'Data yang dikirim terlalu besar' });
  }
  // Kesalahan lain dari client, misalnya alamat URL yang rusak
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ pesan: 'Request tidak valid' });
  }
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ pesan: 'Data sudah ada' });
  }
  if (masihDirujuk(err)) {
    return res.status(409).json({ pesan: 'Data masih dirujuk atau data rujukannya tidak ada' });
  }

  // Detail error hanya dicatat di log server
  console.error(err);
  res.status(500).json({ pesan: 'Terjadi kesalahan pada server' });
});

async function startServer() {
  if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
    console.error('Isi JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET di file .env');
    process.exit(1);
  }
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`Hemora API berjalan di http://localhost:${PORT}`);
  });
}

// Di Vercel server dijalankan oleh Vercel, jadi app cukup diekspor
if (!process.env.VERCEL) {
  startServer();
}

module.exports = app;
