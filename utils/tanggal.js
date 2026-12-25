// Jarak minimal antara dua donor yang berhasil (REQ-45)
const JEDA_HARI = 60;

// Tanggal hari ini menurut WIB, format YYYY-MM-DD. Server Vercel memakai UTC,
// jadi zona waktunya harus disebutkan agar tanggal tidak salah pada dini hari.
function hariIni() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

// Menambah atau mengurangi hari dari tanggal berformat YYYY-MM-DD
function tambahHari(tanggal, jumlah) {
  const hasil = new Date(`${tanggal}T00:00:00Z`);
  hasil.setUTCDate(hasil.getUTCDate() + jumlah);
  return hasil.toISOString().slice(0, 10);
}

// true jika format YYYY-MM-DD dan tanggalnya ada di kalender (2026-02-30 ditolak)
function tanggalValid(tanggal) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || tanggal < '1900-01-01') return false;
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  return !Number.isNaN(waktu.getTime()) && waktu.toISOString().slice(0, 10) === tanggal;
}

module.exports = {
  JEDA_HARI,
  hariIni,
  tambahHari,
  tanggalValid
};
