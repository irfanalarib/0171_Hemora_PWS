require('dotenv').config();
const express = require('express');
const pool = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const profilRoutes = require('./routes/profil.routes');
const stokRoutes = require('./routes/stok.routes');
const pendonorRoutes = require('./routes/pendonor.routes');
const permintaanRoutes = require('./routes/permintaan.routes');

const app = express();
app.use(express.json());

// Cek koneksi server dan database
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'terhubung' });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'gagal terhubung', pesan: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/profil', profilRoutes);
app.use('/api/stok', stokRoutes);
app.use('/api/pendonor', pendonorRoutes);
app.use('/api/permintaan', permintaanRoutes);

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
  console.error(err);
  res.status(500).json({ pesan: 'Terjadi kesalahan pada server' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Hemora API berjalan di http://localhost:${PORT}`);
});