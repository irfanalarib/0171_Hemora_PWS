# Hemora API (PWS)

REST API untuk mengelola layanan donor darah: pendonor, stok darah, permintaan darah, jadwal donor, dan riwayat donor.

| Informasi | Keterangan |
|---|---|
| Mata kuliah | Pengembangan Web Service (Project Akhir 2026) |
| Pembuat | Muhamad Irfan Al Arib (20240140171) |
| Teknologi | Node.js, Express, PostgreSQL, Sequelize |

Project ini dikembangkan dari backend project akhir PAM milik saya, [0171_API_Hemora](https://github.com/irfanalarib/0171_API_Hemora). Pada versi PWS, MySQL diganti PostgreSQL dan query SQL diganti Sequelize ORM. Fitur unggah surat pengantar tidak digunakan.

## Status fitur

| Fitur | Status |
|---|---|
| Koneksi PostgreSQL dan Sequelize | Selesai |
| 7 model, relasi, migration, dan seeder Admin | Selesai |
| Register, login, refresh token, dan profil | Selesai |
| CRUDS Pendonor dan verifikasi | Selesai |
| CRUDS Stok Darah | Selesai |
| CRUDS Permintaan Darah dan persetujuan sesuai stok | Selesai |
| CRUDS Jadwal Donor | Selesai |
| CRUDS Riwayat Donor, jeda 60 hari, dan penyesuaian stok | Selesai |
| Swagger di `/api-docs` | Belum |
| Deployment Vercel dan Supabase | Belum |

## Struktur project

```
0171_Hemora_PWS/
├── config/        # config.js (pengaturan database), db.js (cek koneksi)
├── controller/    # Logika setiap fitur
├── middleware/    # Verifikasi token, cek peran, validasi id
├── migrations/    # Pembuatan tabel
├── models/        # 7 model Sequelize dan relasinya
├── routes/        # Endpoint per fitur, digabung di api.js
├── seeders/       # Akun Admin awal
├── utils/         # Validasi, token, tanggal, dan aturan donor
├── index.js       # Entry point
└── .env.example
```

## Endpoint

Semua endpoint diawali `/api`. Selain `/auth`, semuanya memerlukan header `Authorization: Bearer <access_token>`.

| Method | Endpoint | Peran |
|---|---|---|
| POST | `/auth/register` | Publik |
| POST | `/auth/login` | Publik |
| POST | `/auth/refresh` | Publik, dengan refresh token |
| GET, PUT | `/profil` | Pendonor, Pemohon |
| GET | `/pendonor?cari=&golongan=&status=` | Admin |
| POST | `/pendonor` | Admin |
| GET, PUT, DELETE | `/pendonor/{id}` | Admin |
| PUT | `/pendonor/{id}/verifikasi` | Admin |
| GET | `/stok?cari=` | Admin, Pemohon |
| GET | `/stok/{id}` | Admin, Pemohon |
| POST | `/stok` | Admin |
| PUT, DELETE | `/stok/{id}` | Admin |
| GET | `/permintaan?cari=&golongan=&status=` | Admin, Pemohon pemilik |
| GET, DELETE | `/permintaan/{id}` | Admin, Pemohon pemilik |
| POST | `/permintaan` | Pemohon |
| PUT | `/permintaan/{id}` | Pemohon pemilik |
| PUT | `/permintaan/{id}/setujui` | Admin |
| PUT | `/permintaan/{id}/tolak` | Admin |
| PUT | `/permintaan/{id}/terpenuhi` | Admin |
| GET | `/jadwal?cari=&tanggal=&status=` | Admin, Pendonor (hanya yang aktif) |
| GET | `/jadwal/{id}` | Admin, Pendonor (hanya yang aktif) |
| POST | `/jadwal` | Admin |
| PUT, DELETE | `/jadwal/{id}` | Admin |
| GET | `/riwayat?cari=&golongan=&tanggal=&status=` | Admin, Pendonor pemilik |
| GET | `/riwayat/{id}` | Admin, Pendonor pemilik |
| POST | `/riwayat` | Admin |
| PUT, DELETE | `/riwayat/{id}` | Admin |

## Cara menjalankan

1. Buat database PostgreSQL bernama `hemora_pws`.
2. Salin `.env.example` menjadi `.env`, lalu isi nilainya.
3. Pasang dependensi, buat tabel, dan buat akun Admin:

```
npm install
npm run migrate
npm run seed
```

4. Jalankan server dengan `npm run dev`, lalu buka `http://localhost:3000/api/health`.

## Progress

### 22 – 27 Desember 2026

- Menyiapkan repositori dari backend PAM.
- Mengganti MySQL dengan PostgreSQL dan Sequelize.
- Membuat 7 model, relasi, migration, dan seeder Admin.
- Memindahkan autentikasi, profil, pendonor, stok, dan permintaan darah dari query SQL ke Sequelize.
- Memperbaiki validasi input, email ganda antartabel, dan penghapusan permintaan yang sedang disetujui.
- Menambahkan CRUDS Jadwal Donor dan Riwayat Donor beserta pemeriksaan jeda 60 hari dan penyesuaian stok.
