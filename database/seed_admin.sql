-- =====================================================================
-- Hemora: akun Admin awal
-- Akun Admin tidak dapat mendaftar lewat aplikasi (REQ-8),
-- sehingga dibuat langsung di database.
--
-- Akun demo:
--   Email      : admin@hemora.com
--   Kata sandi : admin12345
-- =====================================================================

USE hemora;

INSERT INTO admin (nama_lengkap, email, kata_sandi_hash, no_telepon)
VALUES (
  'Admin Hemora',
  'admin@hemora.com',
  '$2b$10$ibh31YQBy1bBrJJJFvM7IeCpufwtHaLkHPNBjqehqJYfC8jb163Eq',
  '081234567890'
);
