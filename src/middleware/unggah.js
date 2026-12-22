const fs = require('fs');
const multer = require('multer');
const { FOLDER_SURAT } = require('../utils/berkas');

const UKURAN_MAKS = 2 * 1024 * 1024;
const EKSTENSI = { 'image/jpeg': '.jpg', 'image/png': '.png' };

fs.mkdirSync(FOLDER_SURAT, { recursive: true });

// Nama file dibuat oleh sistem, bukan dari nama asli pengguna (REQ-90)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, FOLDER_SURAT),
  filename: (req, file, cb) => {
    const acak = Math.round(Math.random() * 1e9);
    cb(null, `surat-${Date.now()}-${acak}${EKSTENSI[file.mimetype]}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: UKURAN_MAKS },
  fileFilter: (req, file, cb) => {
    if (EKSTENSI[file.mimetype]) cb(null, true);
    else cb(new Error('FORMAT_TIDAK_VALID'));
  },
});

// Menerima satu file pada field "surat"; JPG/PNG maksimal 2 MB (REQ-87)
function unggahSurat(req, res, next) {
  upload.single('surat')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ pesan: 'Ukuran file melebihi 2 MB' });
    }
    if (err.message === 'FORMAT_TIDAK_VALID') {
      return res.status(400).json({ pesan: 'Format file harus JPG atau PNG' });
    }
    next(err);
  });
}

module.exports = { unggahSurat };