-- =====================================================================
-- Hemora: skema database MySQL
-- Sesuai Kamus Data SRS Hemora v0.3 (7 tabel)
--
-- PERINGATAN: menjalankan ulang file ini MENGHAPUS semua tabel
-- beserta datanya, lalu membuatnya kembali dari awal.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS hemora
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hemora;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS riwayat_donor;
DROP TABLE IF EXISTS jadwal_donor;
DROP TABLE IF EXISTS permintaan_darah;
DROP TABLE IF EXISTS stok_darah;
DROP TABLE IF EXISTS pemohon;
DROP TABLE IF EXISTS pendonor;
DROP TABLE IF EXISTS admin;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Tabel pengguna
-- ---------------------------------------------------------------------

CREATE TABLE admin (
  id_admin         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama_lengkap     VARCHAR(120) NOT NULL,
  email            VARCHAR(120) NOT NULL,
  kata_sandi_hash  VARCHAR(255) NOT NULL,
  no_telepon       VARCHAR(20)  NOT NULL,
  tanggal_dibuat   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_admin),
  UNIQUE KEY uq_admin_email (email)
) ENGINE=InnoDB;

CREATE TABLE pendonor (
  id_pendonor             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama_lengkap            VARCHAR(120) NOT NULL,
  email                   VARCHAR(120) NOT NULL,
  kata_sandi_hash         VARCHAR(255) NOT NULL,
  golongan_darah          ENUM('A','B','AB','O') NOT NULL,
  no_telepon              VARCHAR(20)  NOT NULL,
  status_verifikasi       ENUM('menunggu','terverifikasi','ditolak') NOT NULL DEFAULT 'menunggu',
  tanggal_donor_terakhir  DATE NULL,
  tanggal_dibuat          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pendonor),
  UNIQUE KEY uq_pendonor_email (email)
) ENGINE=InnoDB;

CREATE TABLE pemohon (
  id_pemohon       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama_lengkap     VARCHAR(120) NOT NULL,
  email            VARCHAR(120) NOT NULL,
  kata_sandi_hash  VARCHAR(255) NOT NULL,
  golongan_darah   ENUM('A','B','AB','O') NULL,
  no_telepon       VARCHAR(20)  NOT NULL,
  tanggal_dibuat   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pemohon),
  UNIQUE KEY uq_pemohon_email (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Tabel stok (tanpa foreign key, terhubung lewat golongan_darah)
-- ---------------------------------------------------------------------

CREATE TABLE stok_darah (
  id_stok              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  golongan_darah       ENUM('A','B','AB','O') NOT NULL,
  jumlah_kantong       INT UNSIGNED NOT NULL,
  batas_minimum        INT UNSIGNED NOT NULL,
  terakhir_diperbarui  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_stok),
  UNIQUE KEY uq_stok_golongan (golongan_darah)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Tabel transaksi
-- ON DELETE RESTRICT: data induk yang masih dirujuk tidak dapat dihapus
-- ---------------------------------------------------------------------

CREATE TABLE permintaan_darah (
  id_permintaan                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_pemohon                    INT UNSIGNED NOT NULL,
  id_admin                      INT UNSIGNED NULL,
  golongan_darah                ENUM('A','B','AB','O') NOT NULL,
  jumlah_kantong                INT UNSIGNED NOT NULL,
  jumlah_disalurkan             INT UNSIGNED NULL,
  nama_rumah_sakit_atau_lokasi  VARCHAR(150) NOT NULL,
  path_file_surat               VARCHAR(255) NOT NULL,
  status_permintaan             ENUM('menunggu','disetujui','ditolak','terpenuhi') NOT NULL DEFAULT 'menunggu',
  tanggal_dibuat                DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_permintaan),
  CONSTRAINT fk_permintaan_pemohon FOREIGN KEY (id_pemohon)
    REFERENCES pemohon (id_pemohon) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_permintaan_admin FOREIGN KEY (id_admin)
    REFERENCES admin (id_admin) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE jadwal_donor (
  id_jadwal       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_admin        INT UNSIGNED NULL,
  id_pendonor     INT UNSIGNED NULL,
  nama_lokasi     VARCHAR(150) NOT NULL,
  alamat_lokasi   VARCHAR(255) NOT NULL,
  tanggal_jadwal  DATE NOT NULL,
  waktu_jadwal    VARCHAR(50) NOT NULL,
  kuota           INT UNSIGNED NOT NULL,
  status_jadwal   ENUM('aktif','penuh','selesai','dibatalkan') NOT NULL,
  PRIMARY KEY (id_jadwal),
  CONSTRAINT fk_jadwal_admin FOREIGN KEY (id_admin)
    REFERENCES admin (id_admin) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_jadwal_pendonor FOREIGN KEY (id_pendonor)
    REFERENCES pendonor (id_pendonor) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE riwayat_donor (
  id_riwayat      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_pendonor     INT UNSIGNED NOT NULL,
  id_admin        INT UNSIGNED NULL,
  id_jadwal       INT UNSIGNED NULL,
  id_permintaan   INT UNSIGNED NULL,
  golongan_darah  ENUM('A','B','AB','O') NOT NULL,
  jumlah_kantong  INT UNSIGNED NOT NULL,
  tanggal_donor   DATE NOT NULL,
  status_hasil    ENUM('berhasil','gagal','tidak_layak') NOT NULL,
  PRIMARY KEY (id_riwayat),
  CONSTRAINT fk_riwayat_pendonor FOREIGN KEY (id_pendonor)
    REFERENCES pendonor (id_pendonor) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_riwayat_admin FOREIGN KEY (id_admin)
    REFERENCES admin (id_admin) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_riwayat_jadwal FOREIGN KEY (id_jadwal)
    REFERENCES jadwal_donor (id_jadwal) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_riwayat_permintaan FOREIGN KEY (id_permintaan)
    REFERENCES permintaan_darah (id_permintaan) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
