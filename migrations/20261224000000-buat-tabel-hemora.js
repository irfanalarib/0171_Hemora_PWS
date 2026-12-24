'use strict';

const DAFTAR_TABEL = [
  'admin',
  'pendonor',
  'pemohon',
  'stok_darah',
  'permintaan_darah',
  'jadwal_donor',
  'riwayat_donor'
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const golonganDarah = () => Sequelize.ENUM('A', 'B', 'AB', 'O');

    const primaryKey = () => ({
      type: Sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true
    });

    const waktuSekarang = () => ({
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    });

    // RESTRICT: data induk yang masih dirujuk tidak dapat dihapus
    const foreignKey = (tabel, kolom, allowNull = false) => ({
      type: Sequelize.INTEGER,
      allowNull,
      references: { model: tabel, key: kolom },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE'
    });

    // Kolom yang sama pada tabel admin, pendonor, dan pemohon
    const kolomAkun = () => ({
      nama_lengkap: { type: Sequelize.STRING(120), allowNull: false },
      email: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      kata_sandi_hash: { type: Sequelize.STRING(255), allowNull: false },
      no_telepon: { type: Sequelize.STRING(20), allowNull: false }
    });

    // Satu transaksi: jika satu tabel gagal, semuanya dibatalkan
    await queryInterface.sequelize.transaction(async (transaction) => {
      const opsi = { transaction };

      await queryInterface.createTable('admin', {
        id_admin: primaryKey(),
        ...kolomAkun(),
        tanggal_dibuat: waktuSekarang()
      }, opsi);

      await queryInterface.createTable('pendonor', {
        id_pendonor: primaryKey(),
        ...kolomAkun(),
        golongan_darah: { type: golonganDarah(), allowNull: false },
        status_verifikasi: {
          type: Sequelize.ENUM('menunggu', 'terverifikasi', 'ditolak'),
          allowNull: false,
          defaultValue: 'menunggu'
        },
        tanggal_donor_terakhir: { type: Sequelize.DATEONLY, allowNull: true },
        tanggal_dibuat: waktuSekarang()
      }, opsi);

      await queryInterface.createTable('pemohon', {
        id_pemohon: primaryKey(),
        ...kolomAkun(),
        golongan_darah: { type: golonganDarah(), allowNull: true },
        tanggal_dibuat: waktuSekarang()
      }, opsi);

      await queryInterface.createTable('stok_darah', {
        id_stok: primaryKey(),
        golongan_darah: { type: golonganDarah(), allowNull: false, unique: true },
        jumlah_kantong: { type: Sequelize.INTEGER, allowNull: false },
        batas_minimum: { type: Sequelize.INTEGER, allowNull: false },
        terakhir_diperbarui: waktuSekarang()
      }, opsi);

      await queryInterface.createTable('permintaan_darah', {
        id_permintaan: primaryKey(),
        id_pemohon: foreignKey('pemohon', 'id_pemohon'),
        id_admin: foreignKey('admin', 'id_admin', true),
        golongan_darah: { type: golonganDarah(), allowNull: false },
        jumlah_kantong: { type: Sequelize.INTEGER, allowNull: false },
        jumlah_disalurkan: { type: Sequelize.INTEGER, allowNull: true },
        nama_rumah_sakit_atau_lokasi: { type: Sequelize.STRING(150), allowNull: false },
        status_permintaan: {
          type: Sequelize.ENUM('menunggu', 'disetujui', 'ditolak', 'terpenuhi'),
          allowNull: false,
          defaultValue: 'menunggu'
        },
        tanggal_dibuat: waktuSekarang()
      }, opsi);

      await queryInterface.createTable('jadwal_donor', {
        id_jadwal: primaryKey(),
        id_admin: foreignKey('admin', 'id_admin'),
        nama_lokasi: { type: Sequelize.STRING(150), allowNull: false },
        alamat_lokasi: { type: Sequelize.STRING(255), allowNull: false },
        tanggal_jadwal: { type: Sequelize.DATEONLY, allowNull: false },
        waktu_jadwal: { type: Sequelize.STRING(50), allowNull: false },
        kuota: { type: Sequelize.INTEGER, allowNull: false },
        status_jadwal: {
          type: Sequelize.ENUM('aktif', 'penuh', 'selesai', 'dibatalkan'),
          allowNull: false,
          defaultValue: 'aktif'
        }
      }, opsi);

      await queryInterface.createTable('riwayat_donor', {
        id_riwayat: primaryKey(),
        id_pendonor: foreignKey('pendonor', 'id_pendonor'),
        id_admin: foreignKey('admin', 'id_admin'),
        id_jadwal: foreignKey('jadwal_donor', 'id_jadwal', true),
        golongan_darah: { type: golonganDarah(), allowNull: false },
        jumlah_kantong: { type: Sequelize.INTEGER, allowNull: false },
        tanggal_donor: { type: Sequelize.DATEONLY, allowNull: false },
        status_hasil: {
          type: Sequelize.ENUM('berhasil', 'gagal', 'tidak_layak'),
          allowNull: false
        }
      }, opsi);

      // CHECK: database ikut menolak angka yang tidak masuk akal, misalnya stok minus
      const batasMinimal = [
        ['stok_darah', 'jumlah_kantong', 0],
        ['stok_darah', 'batas_minimum', 0],
        ['permintaan_darah', 'jumlah_kantong', 1],
        ['jadwal_donor', 'kuota', 1],
        ['riwayat_donor', 'jumlah_kantong', 0]
      ];
      for (const [tabel, kolom, minimal] of batasMinimal) {
        await queryInterface.addConstraint(tabel, {
          fields: [kolom],
          type: 'check',
          name: `cek_${tabel}_${kolom}`,
          where: { [kolom]: { [Sequelize.Op.gte]: minimal } },
          transaction
        });
      }

      // Row Level Security: tabel tidak dapat dibaca lewat API bawaan Supabase
      for (const tabel of [...DAFTAR_TABEL, 'SequelizeMeta']) {
        await queryInterface.sequelize.query(
          `ALTER TABLE "${tabel}" ENABLE ROW LEVEL SECURITY`,
          opsi
        );
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Urutan dibalik karena tabel anak harus dihapus lebih dulu
      for (const tabel of [...DAFTAR_TABEL].reverse()) {
        await queryInterface.dropTable(tabel, { transaction });
      }

      // Tipe ENUM di PostgreSQL tidak ikut terhapus bersama tabel
      const daftarEnum = [
        'enum_pendonor_golongan_darah',
        'enum_pendonor_status_verifikasi',
        'enum_pemohon_golongan_darah',
        'enum_stok_darah_golongan_darah',
        'enum_permintaan_darah_golongan_darah',
        'enum_permintaan_darah_status_permintaan',
        'enum_jadwal_donor_status_jadwal',
        'enum_riwayat_donor_golongan_darah',
        'enum_riwayat_donor_status_hasil'
      ];
      for (const nama of daftarEnum) {
        await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "${nama}"`, { transaction });
      }
    });
  }
};
