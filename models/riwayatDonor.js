module.exports = (sequelize, DataTypes) => {
  const RiwayatDonor = sequelize.define(
    'RiwayatDonor',
    {
      id_riwayat: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      id_pendonor: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      id_admin: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      id_jadwal: {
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
        validate: { isInt: true, min: 0 }
      },
      tanggal_donor: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      status_hasil: {
        type: DataTypes.ENUM('berhasil', 'gagal', 'tidak_layak'),
        allowNull: false
      }
    },
    {
      tableName: 'riwayat_donor',
      timestamps: false
    }
  );

  RiwayatDonor.associate = (models) => {
    RiwayatDonor.belongsTo(models.Pendonor, {
      foreignKey: 'id_pendonor',
      as: 'pendonor'
    });
    RiwayatDonor.belongsTo(models.Admin, {
      foreignKey: 'id_admin',
      as: 'admin'
    });
    RiwayatDonor.belongsTo(models.JadwalDonor, {
      foreignKey: 'id_jadwal',
      as: 'jadwal'
    });
  };

  return RiwayatDonor;
};
