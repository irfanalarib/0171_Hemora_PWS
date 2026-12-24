module.exports = (sequelize, DataTypes) => {
  const Pendonor = sequelize.define(
    'Pendonor',
    {
      id_pendonor: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      nama_lengkap: {
        type: DataTypes.STRING(120),
        allowNull: false
      },
      email: {
        type: DataTypes.STRING(120),
        allowNull: false,
        unique: true
      },
      kata_sandi_hash: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      golongan_darah: {
        type: DataTypes.ENUM('A', 'B', 'AB', 'O'),
        allowNull: false
      },
      no_telepon: {
        type: DataTypes.STRING(20),
        allowNull: false
      },
      status_verifikasi: {
        type: DataTypes.ENUM('menunggu', 'terverifikasi', 'ditolak'),
        allowNull: false,
        defaultValue: 'menunggu'
      },
      tanggal_donor_terakhir: {
        type: DataTypes.DATEONLY,
        allowNull: true
      },
      tanggal_dibuat: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: 'pendonor',
      timestamps: false
    }
  );

  Pendonor.associate = (models) => {
    Pendonor.hasMany(models.RiwayatDonor, {
      foreignKey: 'id_pendonor',
      as: 'riwayat'
    });
  };

  return Pendonor;
};
