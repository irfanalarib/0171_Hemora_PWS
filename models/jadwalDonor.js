module.exports = (sequelize, DataTypes) => {
  const JadwalDonor = sequelize.define(
    'JadwalDonor',
    {
      id_jadwal: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      id_admin: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      nama_lokasi: {
        type: DataTypes.STRING(150),
        allowNull: false
      },
      alamat_lokasi: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      tanggal_jadwal: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      waktu_jadwal: {
        type: DataTypes.STRING(50),
        allowNull: false
      },
      kuota: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { isInt: true, min: 1 }
      },
      status_jadwal: {
        type: DataTypes.ENUM('aktif', 'penuh', 'selesai', 'dibatalkan'),
        allowNull: false,
        defaultValue: 'aktif'
      }
    },
    {
      tableName: 'jadwal_donor',
      timestamps: false
    }
  );

  JadwalDonor.associate = (models) => {
    JadwalDonor.belongsTo(models.Admin, {
      foreignKey: 'id_admin',
      as: 'admin'
    });
    JadwalDonor.hasMany(models.RiwayatDonor, {
      foreignKey: 'id_jadwal',
      as: 'riwayat'
    });
  };

  return JadwalDonor;
};
