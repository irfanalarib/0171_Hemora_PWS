const fs = require('fs');
const path = require('path');

const FOLDER_PROYEK = path.join(__dirname, '..', '..');
const FOLDER_SURAT = path.join(FOLDER_PROYEK, 'uploads', 'surat');

// Path relatif surat yang disimpan di database (REQ-90)
function pathRelatifSurat(namaFile) {
  return `uploads/surat/${namaFile}`;
}

// Mengubah path relatif dari database menjadi path absolut di server
function pathAbsolut(pathRelatif) {
  return path.join(FOLDER_PROYEK, pathRelatif);
}

// Menghapus file; tidak error jika file sudah tidak ada (REQ-92)
async function hapusFile(pathRelatif) {
  if (!pathRelatif) return;
  try {
    await fs.promises.unlink(pathAbsolut(pathRelatif));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(err);
  }
}

module.exports = { FOLDER_SURAT, pathRelatifSurat, pathAbsolut, hapusFile };