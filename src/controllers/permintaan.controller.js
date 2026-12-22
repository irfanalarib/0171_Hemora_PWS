const fs = require('fs');
const pool = require('../config/db');
const { GOLONGAN_DARAH, kosong, bilanganValid } = require('../utils/validasi');
const { pathRelatifSurat, pathAbsolut, hapusFile } = require('../utils/berkas');

const LOKASI_MAX = 150;

const KOLOM_PERMINTAAN = `p.id_permintaan AS id, p.id_pemohon, p.golongan_darah, p.jumlah_kantong,
  p.jumlah_disalurkan, p.nama_rumah_sakit_atau_lokasi, p.path_file_surat, p.status_permintaan,
  p.tanggal_dibuat, m.nama_lengkap AS nama_pemohon, m.no_telepon AS telepon_pemohon`;

const DARI_PERMINTAAN = 'FROM permintaan_darah p JOIN pemohon m ON m.id_pemohon = p.id_pemohon';

// Mengambil satu permintaan beserta data Pemohon
async function ambilPermintaan(id) {
  const [rows] = await pool.query(
    `SELECT ${KOLOM_PERMINTAAN} ${DARI_PERMINTAAN} WHERE p.id_permintaan = ?`,
    [id]
  );
  return rows[0] || null;
}

// Admin boleh semua, Pemohon hanya miliknya (REQ-59, REQ-94)
function bolehAkses(pengguna, permintaan) {
  return pengguna.peran === 'admin' ||
    (pengguna.peran === 'pemohon' && Number(permintaan.id_pemohon) === Number(pengguna.id));
}

// Merapikan isian permintaan dari body
function ambilIsian(body) {
  const { golongan_darah, jumlah_kantong, nama_rumah_sakit_atau_lokasi } = body || {};
  return {
    golongan: kosong(golongan_darah) ? '' : String(golongan_darah).trim().toUpperCase(),
    jumlah: jumlah_kantong,
    lokasi: kosong(nama_rumah_sakit_atau_lokasi) ? '' : String(nama_rumah_sakit_atau_lokasi).trim(),
  };
}

// Memeriksa isian permintaan (REQ-39); mengembalikan pesan error atau null
function cekIsian({ golongan, jumlah, lokasi }) {
  if (!GOLONGAN_DARAH.includes(golongan)) return 'Golongan darah harus A, B, AB, atau O';
  if (!bilanganValid(jumlah) || Number(jumlah) < 1) return 'Jumlah kantong minimal 1';
  if (!lokasi || lokasi.length > LOKASI_MAX) {
    return 'Nama rumah sakit atau lokasi wajib diisi (maksimal 150 karakter)';
  }
  return null;
}

// GET /api/permintaan?cari=&status=  (REQ-42, REQ-43, REQ-46)
async function daftarPermintaan(req, res, next) {
  try {
    const kondisi = [];
    const nilai = [];
    if (req.pengguna.peran === 'pemohon') {
      kondisi.push('p.id_pemohon = ?');
      nilai.push(req.pengguna.id);
    }
    if (!kosong(req.query.cari)) {
      const kata = `%${String(req.query.cari).trim()}%`;
      kondisi.push('(m.nama_lengkap LIKE ? OR p.golongan_darah LIKE ? OR p.nama_rumah_sakit_atau_lokasi LIKE ?)');
      nilai.push(kata, kata, kata);
    }
    if (!kosong(req.query.status)) {
      kondisi.push('p.status_permintaan = ?');
      nilai.push(String(req.query.status).trim().toLowerCase());
    }
    const where = kondisi.length ? `WHERE ${kondisi.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT ${KOLOM_PERMINTAAN} ${DARI_PERMINTAAN} ${where} ORDER BY p.tanggal_dibuat DESC`,
      nilai
    );
    res.json({ pesan: 'Berhasil', data: rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/permintaan/aktif?cari=  (REQ-57, REQ-58): golongan Pendonor tampil lebih dulu
async function daftarAktif(req, res, next) {
  try {
    const [akun] = await pool.query(
      'SELECT golongan_darah FROM pendonor WHERE id_pendonor = ?',
      [req.pengguna.id]
    );
    const golonganPendonor = akun[0] ? akun[0].golongan_darah : null;

    const nilai = [];
    let cari = '';
    if (!kosong(req.query.cari)) {
      const kata = `%${String(req.query.cari).trim()}%`;
      cari = 'AND (golongan_darah LIKE ? OR nama_rumah_sakit_atau_lokasi LIKE ?)';
      nilai.push(kata, kata);
    }
    nilai.push(golonganPendonor);

    const [rows] = await pool.query(
      `SELECT id_permintaan AS id, golongan_darah, jumlah_kantong, nama_rumah_sakit_atau_lokasi,
              status_permintaan, tanggal_dibuat
         FROM permintaan_darah
        WHERE status_permintaan IN ('menunggu', 'disetujui') ${cari}
        ORDER BY (golongan_darah = ?) DESC, tanggal_dibuat DESC`,
      nilai
    );
    res.json({ pesan: 'Berhasil', data: rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/permintaan/:id  (REQ-42, REQ-47): termasuk stok tersedia
async function detailPermintaan(req, res, next) {
  try {
    const permintaan = await ambilPermintaan(req.params.id);
    if (!permintaan) {
      return res.status(404).json({ pesan: 'Data permintaan tidak ditemukan' });
    }
    if (!bolehAkses(req.pengguna, permintaan)) {
      return res.status(403).json({ pesan: 'Anda tidak berhak mengakses permintaan ini' });
    }
    const [stok] = await pool.query(
      'SELECT jumlah_kantong FROM stok_darah WHERE golongan_darah = ?',
      [permintaan.golongan_darah]
    );
    res.json({
      pesan: 'Berhasil',
      data: { ...permintaan, stok_tersedia: stok[0] ? stok[0].jumlah_kantong : 0 },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/permintaan/:id/surat  (REQ-94, REQ-96)
async function unduhSurat(req, res, next) {
  try {
    const permintaan = await ambilPermintaan(req.params.id);
    if (!permintaan) {
      return res.status(404).json({ pesan: 'Data permintaan tidak ditemukan' });
    }
    if (!bolehAkses(req.pengguna, permintaan)) {
      return res.status(403).json({ pesan: 'Anda tidak berhak mengakses surat ini' });
    }
    const lokasiFile = pathAbsolut(permintaan.path_file_surat);
    if (!fs.existsSync(lokasiFile)) {
      return res.status(404).json({ pesan: 'File tidak ditemukan' });
    }
    res.sendFile(lokasiFile);
  } catch (err) {
    next(err);
  }
}

// POST /api/permintaan  (REQ-39, REQ-41, REQ-91): data dan surat dikirim multipart
async function buatPermintaan(req, res, next) {
  const fileBaru = req.file ? pathRelatifSurat(req.file.filename) : null;
  try {
    const isian = ambilIsian(req.body);
    const pesanError = cekIsian(isian) || (fileBaru ? null : 'Foto surat pengantar wajib diunggah');
    if (pesanError) {
      await hapusFile(fileBaru);
      return res.status(400).json({ pesan: pesanError });
    }
    const [hasil] = await pool.query(
      `INSERT INTO permintaan_darah
         (id_pemohon, golongan_darah, jumlah_kantong, nama_rumah_sakit_atau_lokasi, path_file_surat, status_permintaan)
       VALUES (?, ?, ?, ?, ?, 'menunggu')`,
      [req.pengguna.id, isian.golongan, Number(isian.jumlah), isian.lokasi, fileBaru]
    );
    res.status(201).json({ pesan: 'Permintaan berhasil dibuat', data: { id: hasil.insertId } });
  } catch (err) {
    await hapusFile(fileBaru);
    next(err);
  }
}

// PUT /api/permintaan/:id  (REQ-44, REQ-92): hanya pemilik dan hanya saat 'menunggu'
async function ubahPermintaan(req, res, next) {
  const fileBaru = req.file ? pathRelatifSurat(req.file.filename) : null;
  try {
    const lama = await ambilPermintaan(req.params.id);
    let status = 0;
    let pesan = '';
    if (!lama) {
      status = 404;
      pesan = 'Data permintaan tidak ditemukan';
    } else if (Number(lama.id_pemohon) !== Number(req.pengguna.id)) {
      status = 403;
      pesan = 'Anda tidak berhak mengubah permintaan ini';
    } else if (lama.status_permintaan !== 'menunggu') {
      status = 409;
      pesan = 'Permintaan hanya dapat diubah saat berstatus menunggu';
    } else {
      pesan = cekIsian(ambilIsian(req.body));
      if (pesan) status = 400;
    }
    if (status) {
      await hapusFile(fileBaru);
      return res.status(status).json({ pesan });
    }

    const isian = ambilIsian(req.body);
    const [hasil] = await pool.query(
      `UPDATE permintaan_darah
          SET golongan_darah = ?, jumlah_kantong = ?, nama_rumah_sakit_atau_lokasi = ?, path_file_surat = ?
        WHERE id_permintaan = ? AND status_permintaan = 'menunggu'`,
      [isian.golongan, Number(isian.jumlah), isian.lokasi, fileBaru || lama.path_file_surat, lama.id]
    );
    if (hasil.affectedRows === 0) {
      await hapusFile(fileBaru);
      return res.status(409).json({ pesan: 'Permintaan hanya dapat diubah saat berstatus menunggu' });
    }
    if (fileBaru) await hapusFile(lama.path_file_surat);
    res.json({ pesan: 'Permintaan berhasil diperbarui' });
  } catch (err) {
    await hapusFile(fileBaru);
    next(err);
  }
}

// DELETE /api/permintaan/:id  (REQ-45, REQ-56): Pemohon saat 'menunggu', Admin saat 'ditolak'
async function hapusPermintaan(req, res, next) {
  try {
    const permintaan = await ambilPermintaan(req.params.id);
    if (!permintaan) {
      return res.status(404).json({ pesan: 'Data permintaan tidak ditemukan' });
    }
    if (req.pengguna.peran === 'pemohon') {
      if (!bolehAkses(req.pengguna, permintaan)) {
        return res.status(403).json({ pesan: 'Anda tidak berhak menghapus permintaan ini' });
      }
      if (permintaan.status_permintaan !== 'menunggu') {
        return res.status(409).json({ pesan: 'Permintaan hanya dapat dihapus saat berstatus menunggu' });
      }
    } else if (permintaan.status_permintaan !== 'ditolak') {
      return res.status(409).json({ pesan: 'Admin hanya dapat menghapus permintaan berstatus ditolak' });
    }

    await pool.query('DELETE FROM permintaan_darah WHERE id_permintaan = ?', [permintaan.id]);
    await hapusFile(permintaan.path_file_surat);
    res.json({ pesan: 'Permintaan berhasil dihapus' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ pesan: 'Permintaan tidak dapat dihapus karena masih dirujuk riwayat donor' });
    }
    next(err);
  }
}

// PUT /api/permintaan/:id/setujui  (REQ-48 s.d. REQ-51): satu transaksi dengan penguncian baris
async function setujuiPermintaan(req, res, next) {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT id_permintaan, golongan_darah, jumlah_kantong, status_permintaan
         FROM permintaan_darah WHERE id_permintaan = ? FOR UPDATE`,
      [req.params.id]
    );
    const permintaan = rows[0];
    if (!permintaan) {
      await conn.rollback();
      return res.status(404).json({ pesan: 'Data permintaan tidak ditemukan' });
    }
    if (permintaan.status_permintaan !== 'menunggu') {
      await conn.rollback();
      return res.status(409).json({ pesan: 'Hanya permintaan berstatus menunggu yang dapat disetujui' });
    }

    const [stokRows] = await conn.query(
      'SELECT id_stok, jumlah_kantong FROM stok_darah WHERE golongan_darah = ? FOR UPDATE',
      [permintaan.golongan_darah]
    );
    const stokTersedia = stokRows[0] ? stokRows[0].jumlah_kantong : 0;
    if (stokTersedia === 0) {
      await conn.rollback();
      return res.status(409).json({ pesan: `Stok golongan darah ${permintaan.golongan_darah} tidak tersedia` });
    }

    const disalurkan = Math.min(permintaan.jumlah_kantong, stokTersedia);
    await conn.query(
      `UPDATE stok_darah SET jumlah_kantong = jumlah_kantong - ?, terakhir_diperbarui = NOW()
        WHERE id_stok = ?`,
      [disalurkan, stokRows[0].id_stok]
    );
    await conn.query(
      `UPDATE permintaan_darah SET status_permintaan = 'disetujui', jumlah_disalurkan = ?, id_admin = ?
        WHERE id_permintaan = ?`,
      [disalurkan, req.pengguna.id, permintaan.id_permintaan]
    );
    await conn.commit();

    res.json({
      pesan: 'Permintaan disetujui',
      data: {
        jumlah_diminta: permintaan.jumlah_kantong,
        jumlah_disalurkan: disalurkan,
        sesuai_stok: disalurkan < permintaan.jumlah_kantong,
      },
    });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    next(err);
  } finally {
    if (conn) conn.release();
  }
}

// Mengubah status permintaan dari satu status ke status lain (REQ-55)
async function ubahStatus(req, res, next, { dari, ke, isiAdmin, pesanBerhasil, pesanSalah }) {
  try {
    const [hasil] = isiAdmin
      ? await pool.query(
        `UPDATE permintaan_darah SET status_permintaan = ?, id_admin = ?
          WHERE id_permintaan = ? AND status_permintaan = ?`,
        [ke, req.pengguna.id, req.params.id, dari]
      )
      : await pool.query(
        `UPDATE permintaan_darah SET status_permintaan = ?
          WHERE id_permintaan = ? AND status_permintaan = ?`,
        [ke, req.params.id, dari]
      );
    if (hasil.affectedRows === 0) {
      const [rows] = await pool.query('SELECT 1 FROM permintaan_darah WHERE id_permintaan = ?', [req.params.id]);
      if (rows.length === 0) {
        return res.status(404).json({ pesan: 'Data permintaan tidak ditemukan' });
      }
      return res.status(409).json({ pesan: pesanSalah });
    }
    res.json({ pesan: pesanBerhasil });
  } catch (err) {
    next(err);
  }
}

// PUT /api/permintaan/:id/tolak  (REQ-53): stok tidak berubah
function tolakPermintaan(req, res, next) {
  return ubahStatus(req, res, next, {
    dari: 'menunggu',
    ke: 'ditolak',
    isiAdmin: true,
    pesanBerhasil: 'Permintaan ditolak',
    pesanSalah: 'Hanya permintaan berstatus menunggu yang dapat ditolak',
  });
}

// PUT /api/permintaan/:id/terpenuhi  (REQ-54): stok dan jumlah disalurkan tidak berubah
function tandaiTerpenuhi(req, res, next) {
  return ubahStatus(req, res, next, {
    dari: 'disetujui',
    ke: 'terpenuhi',
    isiAdmin: false,
    pesanBerhasil: 'Permintaan ditandai terpenuhi',
    pesanSalah: 'Hanya permintaan berstatus disetujui yang dapat ditandai terpenuhi',
  });
}

module.exports = {
  daftarPermintaan,
  daftarAktif,
  detailPermintaan,
  unduhSurat,
  buatPermintaan,
  ubahPermintaan,
  hapusPermintaan,
  setujuiPermintaan,
  tolakPermintaan,
  tandaiTerpenuhi,
};