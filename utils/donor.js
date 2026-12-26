const { Op } = require('sequelize');
const db = require('../models');
const { bilanganValid } = require('./validasi');
const { JEDA_HARI, hariIni, tambahHari } = require('./tanggal');

// Mencari donor 'berhasil' lain milik Pendonor yang jaraknya kurang dari 60 hari (REQ-45)
async function cariPelanggaranJeda({ id_pendonor, tanggal_donor, kecualiId, transaction }) {
  const where = {
    id_pendonor,
    status_hasil: 'berhasil',
    tanggal_donor: {
      [Op.gt]: tambahHari(tanggal_donor, -JEDA_HARI),
      [Op.lt]: tambahHari(tanggal_donor, JEDA_HARI)
    }
  };
  if (kecualiId) {
    where.id_riwayat = { [Op.ne]: kecualiId };
  }
  return db.RiwayatDonor.findOne({ where, transaction });
}

// Menambah (selisih positif) atau mengurangi (selisih negatif) stok.
// Mengembalikan pesan kesalahan, atau null jika berhasil.
async function sesuaikanStok({ golongan_darah, selisih, transaction }) {
  if (selisih === 0) return null;

  const stok = await db.StokDarah.findOne({
    where: { golongan_darah },
    transaction,
    lock: transaction.LOCK.UPDATE
  });
  if (!stok) {
    return `Data stok golongan darah ${golongan_darah} belum tersedia`;
  }

  const jumlah_kantong = stok.jumlah_kantong + selisih;
  if (jumlah_kantong < 0) {
    return `Stok golongan darah ${golongan_darah} tidak cukup untuk perubahan ini`;
  }
  if (!bilanganValid(jumlah_kantong)) {
    return `Stok golongan darah ${golongan_darah} melebihi batas yang dapat disimpan`;
  }

  await stok.update({
    jumlah_kantong,
    terakhir_diperbarui: new Date()
  }, { transaction });
  return null;
}

// Mengisi ulang tanggal_donor_terakhir dari riwayat 'berhasil' terbaru (REQ-49)
async function perbaruiDonorTerakhir(pendonor, transaction) {
  const terakhir = await db.RiwayatDonor.max('tanggal_donor', {
    where: { id_pendonor: pendonor.id_pendonor, status_hasil: 'berhasil' },
    transaction
  });
  await pendonor.update({ tanggal_donor_terakhir: terakhir || null }, { transaction });
}

// Kapan Pendonor dapat donor kembali (REQ-50)
function hitungStatusJeda(tanggal_donor_terakhir) {
  if (!tanggal_donor_terakhir) {
    return { tanggal_donor_terakhir: null, dapat_donor_mulai: hariIni(), boleh_donor: true };
  }
  const dapat_donor_mulai = tambahHari(tanggal_donor_terakhir, JEDA_HARI);
  return {
    tanggal_donor_terakhir,
    dapat_donor_mulai,
    boleh_donor: dapat_donor_mulai <= hariIni()
  };
}

module.exports = {
  cariPelanggaranJeda,
  sesuaikanStok,
  perbaruiDonorTerakhir,
  hitungStatusJeda
};
