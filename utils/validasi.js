const GOLONGAN_DARAH = ['A', 'B', 'AB', 'O'];
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Nama: huruf (termasuk huruf beraksen), spasi, titik, dan apostrof
const REGEX_NAMA = /^[\p{L} .']+$/u;

// Nomor telepon: diawali 08, total 10 sampai 13 angka
const REGEX_TELEPON = /^08[0-9]{8,11}$/;

// Batas atas tipe INTEGER di PostgreSQL
const INTEGER_MAX = 2147483647;

const EMAIL_MAX = 120;

// true jika nilai tidak dikirim, null, atau hanya berisi spasi
function kosong(nilai) {
  return nilai === undefined || nilai === null || String(nilai).trim() === '';
}

// Mengubah nilai menjadi teks rapi. Karakter null dibuang karena ditolak PostgreSQL.
function rapikanTeks(nilai) {
  return kosong(nilai) ? '' : String(nilai).replace(/\0/g, '').trim();
}

// true jika nama 3-120 karakter dan memuat minimal satu huruf
function namaValid(nama) {
  return nama.length >= 3 && nama.length <= 120 && REGEX_NAMA.test(nama) && /\p{L}/u.test(nama);
}

function emailValid(email) {
  return email.length <= EMAIL_MAX && REGEX_EMAIL.test(email);
}

function teleponValid(telepon) {
  return REGEX_TELEPON.test(telepon);
}

// Minimal 8 karakter tanpa spasi. bcrypt hanya memproses 72 byte pertama.
function sandiValid(sandi) {
  return sandi.length >= 8 && Buffer.byteLength(sandi) <= 72 && !/[\s\0]/.test(sandi);
}

// true jika nilai berupa bilangan bulat dari minimal sampai batas INTEGER
function bilanganValid(nilai, minimal = 0) {
  if (kosong(nilai) || !/^[0-9]+$/.test(String(nilai).trim())) return false;
  const angka = Number(nilai);
  return angka >= minimal && angka <= INTEGER_MAX;
}

// Pola pencarian iLike. Tanda % dan _ dari pengguna dianggap teks biasa.
function polaCari(nilai) {
  return `%${rapikanTeks(nilai).replace(/[\\%_]/g, '\\$&')}%`;
}

module.exports = {
  GOLONGAN_DARAH,
  kosong,
  rapikanTeks,
  namaValid,
  emailValid,
  teleponValid,
  sandiValid,
  bilanganValid,
  polaCari
};
