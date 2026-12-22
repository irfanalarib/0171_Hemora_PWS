const GOLONGAN_DARAH = ['A', 'B', 'AB', 'O'];
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Nama: huruf (termasuk huruf beraksen), spasi, titik, dan apostrof
const REGEX_NAMA = /^[\p{L} .']+$/u;

// Nomor telepon: diawali 08, total 10 sampai 13 angka
const REGEX_TELEPON = /^08[0-9]{8,11}$/;

// Batas panjang isian (mengikuti Kamus Data dan REQ-3)
const BATAS = {
  NAMA_MIN: 3,
  NAMA_MAX: 120,
  EMAIL_MAX: 120,
  SANDI_MIN: 8,
  SANDI_MAX: 72, // batas panjang yang diproses bcrypt
};

// true jika nilai tidak dikirim, null, atau hanya berisi spasi
function kosong(nilai) {
  return nilai === undefined || nilai === null || String(nilai).trim() === '';
}

// true jika nama sesuai aturan dan memuat minimal satu huruf
function namaValid(nama) {
  return nama.length >= BATAS.NAMA_MIN &&
    nama.length <= BATAS.NAMA_MAX &&
    REGEX_NAMA.test(nama) &&
    /\p{L}/u.test(nama);
}

// true jika kata sandi 8-72 karakter tanpa spasi
function sandiValid(sandi) {
  return sandi.length >= BATAS.SANDI_MIN &&
    sandi.length <= BATAS.SANDI_MAX &&
    !/\s/.test(sandi);
}

// true jika nilai berupa bilangan bulat 0 atau lebih (REQ-34: stok tidak pernah minus)
// Batas atas mengikuti INT UNSIGNED di MySQL
function bilanganValid(nilai) {
  if (kosong(nilai)) return false;
  const angka = Number(nilai);
  return Number.isInteger(angka) && angka >= 0 && angka <= 4294967295;
}

module.exports = {
  GOLONGAN_DARAH,
  REGEX_EMAIL,
  REGEX_TELEPON,
  BATAS,
  kosong,
  namaValid,
  sandiValid,
  bilanganValid,
};