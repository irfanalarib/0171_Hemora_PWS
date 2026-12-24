// true jika database menolak karena data masih dirujuk tabel lain (ON DELETE RESTRICT).
// Kode 23001 dipakai PostgreSQL versi baru dan belum dikenali Sequelize.
function masihDirujuk(err) {
  return err.name === 'SequelizeForeignKeyConstraintError' || err.parent?.code === '23001';
}

module.exports = { masihDirujuk };
