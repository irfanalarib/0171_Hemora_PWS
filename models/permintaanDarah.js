module.exports = (sequelize, DataTypes) => {
  const PermintaanDarah = sequelize.define(
    'PermintaanDarah',
    {
      id_permintaan: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      id_pemohon: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      id_admin: {
        type: DataTypes.INTEGER,
        allowNull: true
      },
      golongan_darah: {
        type: DataTypes.ENUM('A', 'B', 'AB', 'O'),
        allowNull: false
      },
      jumlah_kantong: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { isInt: true, min: 1 }
      },
      jumlah_disalurkan: {
        type: DataTypes.INTEGER,
        allowNull: true
      },
      nama_rumah_sakit_atau_lokasi: {
        type: DataTypes.STRING(150),
        allowNull: false
      },
      status_permintaan: {
        type: DataTypes.ENUM('menunggu', 'disetujui', 'ditolak', 'terpenuhi'),
        allowNull: false,
        defaultValue: 'menunggu'
      },
      tanggal_dibuat: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: 'permintaan_darah',
      timestamps: false
    }
  );

  PermintaanDarah.associate = (models) => {
    PermintaanDarah.belongsTo(models.Pemohon, {
      foreignKey: 'id_pemohon',
      as: 'pemohon'
    });
    PermintaanDarah.belongsTo(models.Admin, {
      foreignKey: 'id_admin',
      as: 'admin'
    });
  };

  return PermintaanDarah;
};
