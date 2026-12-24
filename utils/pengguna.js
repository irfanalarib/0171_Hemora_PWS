const db = require('../models');

// Setiap peran disimpan di tabel yang berbeda
const MODEL_PERAN = {
  admin: { model: db.Admin, kolomId: 'id_admin' },
  pendonor: { model: db.Pendonor, kolomId: 'id_pendonor' },
  pemohon: { model: db.Pemohon, kolomId: 'id_pemohon' }
};

// Mencari akun berdasarkan email di tabel admin, pendonor, dan pemohon
async function cariAkunByEmail(email, transaction) {
  for (const [peran, { model, kolomId }] of Object.entries(MODEL_PERAN)) {
    const akun = await model.findOne({ where: { email }, transaction });
    if (akun) return { peran, id: akun[kolomId], akun };
  }
  return null;
}

// Memastikan akun pemilik token masih ada
async function cariAkunById(peran, id) {
  const info = MODEL_PERAN[peran];
  return info ? info.model.findByPk(id) : null;
}

// Menjalankan simpan() hanya jika email belum dipakai di ketiga tabel (REQ-04).
// UNIQUE hanya berlaku per tabel, jadi email dikunci dulu agar dua request
// bersamaan dengan email yang sama diproses bergantian.
// Mengembalikan null jika email sudah dipakai akun lain.
async function simpanDenganEmailUnik(email, simpan, pemilik = {}) {
  return db.sequelize.transaction(async (transaction) => {
    await db.sequelize.query('SELECT pg_advisory_xact_lock(hashtext(:email))', {
      replacements: { email },
      transaction
    });

    const lama = await cariAkunByEmail(email, transaction);
    if (lama && !(lama.peran === pemilik.peran && lama.id === pemilik.id)) {
      return null;
    }
    return simpan(transaction);
  });
}

module.exports = {
  cariAkunByEmail,
  cariAkunById,
  simpanDenganEmailUnik
};
