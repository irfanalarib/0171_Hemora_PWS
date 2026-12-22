# Hemora API

**REST API untuk Aplikasi Android Hemora (Pengelolaan Layanan Donor Darah)**

| Informasi | Keterangan |
|---|---|
| Mata kuliah | Pengembangan Aplikasi Mobile (Project Akhir 2026) |
| Pembuat | Muhamad Irfan Al Arib (20240140171) |
| Platform | Node.js + Express, MySQL |
| Repositori Mobile | [0171_Hemora](https://github.com/irfanalarib/0171_Hemora) |
| Status | Implementasi berjalan: autentikasi, profil, stok darah, dan data pendonor selesai |

---

## Daftar Isi

1. [Ringkasan](#1-ringkasan)
2. [Teknologi](#2-teknologi)
3. [Autentikasi dan Hak Akses](#3-autentikasi-dan-hak-akses)
4. [Daftar Endpoint](#4-daftar-endpoint)
5. [Aturan Bisnis di Server](#5-aturan-bisnis-di-server)
6. [Struktur Basis Data](#6-struktur-basis-data)
7. [Struktur Proyek](#7-struktur-proyek)
8. [Konfigurasi dan Cara Menjalankan](#8-konfigurasi-dan-cara-menjalankan)
9. [Progress Mingguan](#9-progress-mingguan)
10. [Rencana Pengerjaan](#10-rencana-pengerjaan)

---

## 1. Ringkasan

Hemora API adalah backend untuk aplikasi Android Hemora. API ini satu-satunya komponen yang mengakses database MySQL. API menangani autentikasi JWT, hak akses per peran (Admin, Pendonor, Pemohon), pengelolaan data donor darah, dan penyimpanan file surat pengantar. Aplikasi Android berkomunikasi dengan API melalui HTTP menggunakan JSON, serta `multipart/form-data` untuk unggah file. Semua respons memakai format `{ "pesan": ..., "data": ... }`.

## 2. Teknologi

| Bagian | Teknologi |
|---|---|
| Runtime | Node.js |
| Framework | Express |
| Database | MySQL (`mysql2`) |
| Hash kata sandi | `bcrypt` |
| Token | `jsonwebtoken` (access token dan refresh token) |
| Unggah file | `multer` (JPG/PNG, maksimal [2 MB]) |
| Konfigurasi | `dotenv` |

## 3. Autentikasi dan Hak Akses

- Token diterbitkan saat **login**, bukan saat register.
- **Access token** berlaku [15 menit], dikirim pada header `Authorization: Bearer <token>`.
- **Refresh token** berlaku [7 hari] dan dipakai untuk meminta access token baru. Refresh token bersifat stateless sehingga tidak disimpan di database.
- Respons **401**: token tidak valid atau kedaluwarsa, sehingga aplikasi melakukan refresh.
- Respons **403**: peran tidak berhak mengakses endpoint tersebut.
- Email unik di tabel admin, pendonor, dan pemohon. Kata sandi minimal 8 karakter dan disimpan sebagai hash bcrypt.

## 4. Daftar Endpoint

Prefix `/api`. Kolom Status: ✅ sudah diimplementasikan · ⏳ rencana.

### Autentikasi dan Profil

| Method | Endpoint | Keterangan | Peran | Status |
|---|---|---|---|---|
| POST | `/auth/register` | Register Pendonor atau Pemohon | Publik | ✅ |
| POST | `/auth/login` | Login, menghasilkan access token dan refresh token | Publik | ✅ |
| POST | `/auth/refresh` | Meminta access token baru | Publik (refresh token) | ✅ |
| GET | `/profil` | Lihat profil sendiri | Pendonor, Pemohon | ✅ |
| PUT | `/profil` | Perbarui profil sendiri | Pendonor, Pemohon | ✅ |

Logout dilakukan di aplikasi dengan menghapus token dari perangkat.

### Data Pendonor

| Method | Endpoint | Keterangan | Peran | Status |
|---|---|---|---|---|
| GET | `/pendonor?cari=&golongan=&status=` | Lihat, cari (nama/email), dan saring pendonor | Admin | ✅ |
| GET | `/pendonor/{id}` | Detail pendonor | Admin | ✅ |
| POST | `/pendonor` | Tambah pendonor dengan kata sandi awal, status `menunggu` | Admin | ✅ |
| PUT | `/pendonor/{id}` | Ubah pendonor termasuk golongan darah | Admin | ✅ |
| DELETE | `/pendonor/{id}` | Hapus pendonor (409 jika masih dirujuk) | Admin | ✅ |
| PUT | `/pendonor/{id}/verifikasi` | Verifikasi atau tolak pendonor (hanya dari `menunggu`) | Admin | ✅ |

### Stok Darah

| Method | Endpoint | Keterangan | Peran | Status |
|---|---|---|---|---|
| GET | `/stok?cari=` | Lihat dan cari stok, beserta penanda `stok_menipis` | Admin, Pemohon | ✅ |
| GET | `/stok/{id}` | Detail stok | Admin, Pemohon | ✅ |
| POST | `/stok` | Tambah stok golongan darah (409 jika golongan sudah ada) | Admin | ✅ |
| PUT | `/stok/{id}` | Ubah jumlah kantong dan batas minimum | Admin | ✅ |
| DELETE | `/stok/{id}` | Hapus data stok | Admin | ✅ |

### Permintaan Darah

| Method | Endpoint | Keterangan | Peran | Status |
|---|---|---|---|---|
| GET | `/permintaan?q=&status=` | Lihat dan cari permintaan | Admin (semua), Pemohon (miliknya) | ⏳ |
| GET | `/permintaan/aktif?q=` | Lihat dan cari permintaan aktif | Pendonor | ⏳ |
| GET | `/permintaan/{id}` | Detail permintaan | Admin, Pemohon pemilik | ⏳ |
| POST | `/permintaan` | Buat permintaan dengan surat pengantar | Pemohon | ⏳ |
| PUT | `/permintaan/{id}` | Ubah permintaan (hanya status `menunggu`) | Pemohon pemilik | ⏳ |
| DELETE | `/permintaan/{id}` | Hapus permintaan (Pemohon: status `menunggu`; Admin: status `ditolak`) | Pemohon pemilik, Admin | ⏳ |
| PUT | `/permintaan/{id}/setujui` | Setujui sesuai stok tersedia | Admin | ⏳ |
| PUT | `/permintaan/{id}/tolak` | Tolak permintaan | Admin | ⏳ |
| PUT | `/permintaan/{id}/terpenuhi` | Tandai terpenuhi | Admin | ⏳ |
| GET | `/permintaan/{id}/surat` | Unduh surat pengantar | Admin, Pemohon pemilik | ⏳ |

### Jadwal Donor

| Method | Endpoint | Keterangan | Peran | Status |
|---|---|---|---|---|
| GET | `/jadwal?q=` | Lihat dan cari jadwal | Admin, Pendonor | ⏳ |
| POST | `/jadwal` | Buat jadwal kegiatan (Admin) atau jadwal pribadi (Pendonor) | Admin, Pendonor | ⏳ |
| PUT | `/jadwal/{id}` | Ubah jadwal dan status | Admin | ⏳ |
| DELETE | `/jadwal/{id}` | Hapus jadwal | Admin | ⏳ |

### Riwayat Donor

| Method | Endpoint | Keterangan | Peran | Status |
|---|---|---|---|---|
| GET | `/riwayat?q=` | Lihat dan cari riwayat | Admin (semua), Pendonor (miliknya) | ⏳ |
| POST | `/riwayat` | Catat hasil donor | Admin | ⏳ |
| PUT | `/riwayat/{id}` | Ubah riwayat | Admin | ⏳ |
| DELETE | `/riwayat/{id}` | Hapus riwayat | Admin | ⏳ |

## 5. Aturan Bisnis di Server

1. **Aturan Penyaluran Sesuai Stok:** jumlah disalurkan = nilai terkecil antara jumlah diminta dan stok tersedia. Stok dikurangi, jumlah disalurkan disimpan, dan status menjadi `disetujui` dalam satu transaksi dengan penguncian baris. Jika stok 0, persetujuan ditolak.
2. **Alur status permintaan:** `menunggu` → `disetujui` / `ditolak`, lalu `disetujui` → `terpenuhi`.
3. **Riwayat donor:** hasil `berhasil` menambah stok dan memperbarui tanggal donor terakhir dalam satu transaksi. Hasil `gagal` dan `tidak_layak` mencatat jumlah kantong 0. Perubahan atau penghapusan riwayat menyesuaikan stok tanpa membuatnya minus.
4. **Jeda donor [60 hari]:** diperiksa saat Pendonor membuat jadwal pribadi dan saat Admin mencatat riwayat `berhasil`.
5. **Verifikasi pendonor:** status hanya dapat diubah Admin dari `menunggu` menjadi `terverifikasi` atau `ditolak`. Hanya Pendonor `terverifikasi` yang dapat membuat jadwal pribadi dan dicatat riwayatnya.
6. **Stok darah:** satu golongan darah hanya punya satu baris stok, jumlah dan batas minimum harus bilangan bulat 0 atau lebih, dan `terakhir_diperbarui` diisi waktu setiap stok berubah.
7. **Integritas data:** data yang masih dirujuk tabel lain tidak dapat dihapus (respons 409).

## 6. Struktur Basis Data

| Tabel | Kolom utama |
|---|---|
| `admin` | id_admin, nama_lengkap, email, kata_sandi_hash, no_telepon, tanggal_dibuat |
| `pendonor` | id_pendonor, nama_lengkap, email, kata_sandi_hash, golongan_darah, no_telepon, status_verifikasi, tanggal_donor_terakhir, tanggal_dibuat |
| `pemohon` | id_pemohon, nama_lengkap, email, kata_sandi_hash, golongan_darah, no_telepon, tanggal_dibuat |
| `stok_darah` | id_stok, golongan_darah, jumlah_kantong, batas_minimum, terakhir_diperbarui |
| `permintaan_darah` | id_permintaan, id_pemohon, id_admin, golongan_darah, jumlah_kantong, jumlah_disalurkan, nama_rumah_sakit_atau_lokasi, path_file_surat, status_permintaan, tanggal_dibuat |
| `jadwal_donor` | id_jadwal, id_admin, id_pendonor, nama_lokasi, alamat_lokasi, tanggal_jadwal, waktu_jadwal, kuota, status_jadwal |
| `riwayat_donor` | id_riwayat, id_pendonor, id_admin, id_jadwal, id_permintaan, golongan_darah, jumlah_kantong, tanggal_donor, status_hasil |

Detail tipe data dan relasi ada di Kamus Data dan ERD pada SRS (repositori Mobile).

## 7. Struktur Proyek

```
0171_API_Hemora/
├── src/
│   ├── config/         # db.js: koneksi pool MySQL
│   ├── middleware/     # auth.js: verifikasi token dan cek peran
│   ├── controllers/    # auth, profil, stok, pendonor
│   ├── routes/         # Definisi endpoint per fitur
│   ├── utils/          # token, pencarian akun, validasi input
│   └── app.js          # Entry point
├── database/
│   ├── hemora.sql      # Skema 7 tabel
│   └── seed_admin.sql  # Akun Admin awal
├── uploads/            # File surat pengantar (tidak di-commit)
├── .env.example
├── package.json
└── README.md
```

## 8. Konfigurasi dan Cara Menjalankan

1. Jalankan MySQL (misalnya lewat Laragon), lalu jalankan `database/hemora.sql` dan `database/seed_admin.sql` di HeidiSQL.
2. Salin `.env.example` menjadi `.env`, lalu isi:

```
PORT=
DB_HOST=
DB_USER=
DB_PASSWORD=
DB_NAME=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
```

3. Pasang dependensi dan jalankan server:

```
npm install
node src/app.js
```

4. Cek server di `http://localhost:3000/api/health`. Jika berhasil, respons berisi `"status": "ok"`.
5. Akun Admin untuk demo: `admin@hemora.com` / `admin12345`.

File `.env` tidak di-commit. Hanya `.env.example` yang disertakan di repositori.

## 9. Progress Mingguan

Kewajiban pedoman: minimal satu progress per minggu, disertai commit.

### Minggu 2 (23 November 2026 – 29 November 2026)

- **Inisialisasi Repositori** (`4ccfeff`): Pembuatan repositori dan README berisi rancangan endpoint, aturan bisnis, dan struktur basis data.

### Minggu 3 (30 November 2026 – 6 Desember 2026)

- **Konfigurasi Koneksi Database** (`8574851`): Konfigurasi koneksi MySQL dan file `.env.example`.

### Minggu 4 (7 Desember 2026 – 13 Desember 2026)

- **Skema Database dan Akun Admin** (`4ef60ca`, `1b2f40b`): Skema MySQL 7 tabel sesuai kamus data dan seed akun Admin awal.
- **Struktur Server** (`01e054a`, `364c325`): Routing, penanganan error di `app.js`, dan opsi `dateStrings` pada pool MySQL.
- **Autentikasi** (`040e55d`, `9188369`, `57c64d0`, `ded2abe`, `c23009a`): Endpoint register, login, dan refresh token, utilitas pencarian akun, pembuatan dan verifikasi JWT, serta validasi golongan darah dan email.
- **Middleware Otorisasi** (`903f3e3`): Middleware `verifikasiToken` dan `izinkanPeran`.
- **Endpoint Lihat Profil** (`33d7183`, `f326baf`): `GET /profil` untuk Pendonor dan Pemohon.

### Minggu 5 (14 Desember 2026 – 20 Desember 2026)

- **Endpoint Perbarui Profil** (`eb622d9`, `340b3db`): `PUT /profil` untuk Pendonor dan Pemohon. Status verifikasi tidak dapat diubah lewat profil.
- **Validasi Input Autentikasi** (`f230e4c`, `181b7a0`): Validasi nama, nomor telepon, kata sandi, dan batas panjang isian pada register, disamakan dengan aplikasi Android.
- **CRUDS Stok Darah** (`ae77ddc`–`8c74a6c`): `GET/POST/PUT/DELETE /stok` dengan pencarian golongan darah, penanda stok menipis, satu stok per golongan (409), dan hak akses Admin.
- **CRUDS Data Pendonor dan Verifikasi** (`794a5cb`–`82968a0`): `GET/POST/PUT/DELETE /pendonor` dengan pencarian dan filter, `PUT /pendonor/{id}/verifikasi` hanya dari status menunggu, serta penolakan hapus jika masih dirujuk (409).

## 10. Rencana Pengerjaan

Keterangan: ⏳ Belum dikerjakan · 🔄 Sedang dikerjakan · ✅ Selesai

| No | Kelompok pekerjaan | Perkiraan commit | Target minggu | Status |
|---|---|---|---|---|
| 1 | Inisialisasi Express, struktur folder, `.gitignore`, `.env.example` | 2 | 3 | ✅ |
| 2 | Skema MySQL (7 tabel) dan seed akun Admin | 3 | 3 | ✅ |
| 3 | Koneksi database dan penanganan error | 1 | 3 | ✅ |
| 4 | Register dan login dengan bcrypt | 3 | 3 | ✅ |
| 5 | Access token, refresh token, middleware token dan peran | 3 | 3 | ✅ |
| 6 | Endpoint profil | 1 | 4 | ✅ |
| 7 | CRUDS Data Pendonor dan verifikasi | 3 | 4 | ✅ |
| 8 | CRUDS Stok Darah | 2 | 4 | ✅ |
| 9 | CRUDS Permintaan Darah dan unggah surat | 3 | 5 | ⏳ |
| 10 | Persetujuan permintaan (transaksi dan penguncian baris) | 2 | 5 | ⏳ |
| 11 | CRUDS Jadwal Donor dan pemeriksaan jeda | 2 | 5 | ⏳ |
| 12 | CRUDS Riwayat Donor dan transaksi stok | 3 | 6 | ⏳ |
| 13 | Unduh surat pengantar dengan hak akses | 1 | 6 | ⏳ |
| 14 | Pengujian endpoint dan perbaikan bug | 1 | 6 | ⏳ |
| 15 | README final: daftar endpoint dan cara menjalankan | 1 | 7 | ⏳ |