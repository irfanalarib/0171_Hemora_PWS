const pool = require('../config/db');
const { GOLONGAN_DARAH, kosong, bilanganValid } = require('../utils/validasi');

// Kolom yang dikirim ke aplikasi; stok_menipis dihitung langsung oleh MySQL (REQ-35)
const KOLOM_STOK = `id_stok AS id, golongan_darah, jumlah_kantong, batas_minimum,
  terakhir_diperbarui, (jumlah_kantong <= batas_minimum) AS stok_menipis`;

// Mengubah 0/1 dari MySQL menjadi true/false
function rapikan(baris) {
  return { ...baris, stok_menipis: Boolean(baris.stok_menipis) };
}

// GET /api/stok?cari=A  (UC-08, UC-14, REQ-30, REQ-31)
async function daftarStok(req, res, next) {
  try {
    const cari = kosong(req.query.cari) ? null : String(req.query.cari).trim().toUpperCase();
    let rows;
    if (cari) {
      [rows] = await pool.query(
        `SELECT ${KOLOM_STOK} FROM stok_darah WHERE golongan_darah LIKE ? ORDER BY golongan_darah`,
        [`%${cari}%`]
      );
    } else {
      [rows] = await pool.query(`SELECT ${KOLOM_STOK} FROM stok_darah ORDER BY golongan_darah`);
    }
    res.json({ pesan: 'Berhasil', data: rows.map(rapikan) });
  } catch (err) {
    next(err);
  }
}

// GET /api/stok/:id
async function detailStok(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT ${KOLOM_STOK} FROM stok_darah WHERE id_stok = ?`, [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ pesan: 'Data stok tidak ditemukan' });
    }
    res.json({ pesan: 'Berhasil', data: rapikan(rows[0]) });
  } catch (err) {
    next(err);
  }
}

// POST /api/stok  (REQ-28, REQ-29, REQ-34; hanya Admin)
async function tambahStok(req, res, next) {
  const { golongan_darah, jumlah_kantong, batas_minimum } = req.body || {};
  const golongan = kosong(golongan_darah) ? '' : String(golongan_darah).trim().toUpperCase();
  try {
    if (!GOLONGAN_DARAH.includes(golongan)) {
      return res.status(400).json({ pesan: 'Golongan darah harus A, B, AB, atau O' });
    }
    if (!bilanganValid(jumlah_kantong) || !bilanganValid(batas_minimum)) {
      return res.status(400).json({ pesan: 'Jumlah kantong dan batas minimum harus bilangan bulat 0 atau lebih' });
    }

    const [hasil] = await pool.query(
      'INSERT INTO stok_darah (golongan_darah, jumlah_kantong, batas_minimum) VALUES (?, ?, ?)',
      [golongan, Number(jumlah_kantong), Number(batas_minimum)]
    );
    res.status(201).json({ pesan: 'Stok berhasil ditambahkan', data: { id: hasil.insertId } });
  } catch (err) {
    // REQ-29: satu golongan darah hanya boleh punya satu baris stok (UNIQUE)
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ pesan: `Stok golongan darah ${golongan} sudah ada` });
    }
    next(err);
  }
}

// PUT /api/stok/:id  (REQ-32, REQ-34, REQ-37; hanya Admin)
async function ubahStok(req, res, next) {
  try {
    const { jumlah_kantong, batas_minimum } = req.body || {};
    if (!bilanganValid(jumlah_kantong) || !bilanganValid(batas_minimum)) {
      return res.status(400).json({ pesan: 'Jumlah kantong dan batas minimum harus bilangan bulat 0 atau lebih' });
    }

    // REQ-37: terakhir_diperbarui diisi waktu sekarang setiap stok berubah
    const [hasil] = await pool.query(
      `UPDATE stok_darah SET jumlah_kantong = ?, batas_minimum = ?, terakhir_diperbarui = NOW()
        WHERE id_stok = ?`,
      [Number(jumlah_kantong), Number(batas_minimum), req.params.id]
    );
    if (hasil.affectedRows === 0) {
      return res.status(404).json({ pesan: 'Data stok tidak ditemukan' });
    }
    res.json({ pesan: 'Stok berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/stok/:id  (REQ-33; hanya Admin, konfirmasi dilakukan di aplikasi)
async function hapusStok(req, res, next) {
  try {
    const [hasil] = await pool.query('DELETE FROM stok_darah WHERE id_stok = ?', [req.params.id]);
    if (hasil.affectedRows === 0) {
      return res.status(404).json({ pesan: 'Data stok tidak ditemukan' });
    }
    res.json({ pesan: 'Stok berhasil dihapus' });
  } catch (err) {
    next(err);
  }
}

module.exports = { daftarStok, detailStok, tambahStok, ubahStok, hapusStok };