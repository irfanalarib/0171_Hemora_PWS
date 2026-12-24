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
| Register, login, refresh token, dan profil | Dipindahkan ke Sequelize berikutnya |
| CRUDS Pendonor, Stok Darah, dan Permintaan Darah | Dipindahkan ke Sequelize berikutnya |
| CRUDS Jadwal Donor dan Riwayat Donor | Belum |
| Swagger di `/api-docs` | Belum |
| Deployment Vercel dan Supabase | Belum |

Folder `src/` berisi kode lama dari PAM yang belum dipindahkan. Kode itu tidak dijalankan dan akan dihapus bertahap.

## Struktur project

```
0171_Hemora_PWS/
├── config/        # config.js (pengaturan database), db.js (cek koneksi)
├── models/        # 7 model Sequelize dan relasinya
├── migrations/    # Pembuatan tabel
├── seeders/       # Akun Admin awal
├── src/           # Kode lama PAM, menunggu dipindahkan
├── index.js       # Entry point
└── .env.example
```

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
