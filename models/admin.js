module.exports = (sequelize, DataTypes) => {
  const Admin = sequelize.define(
    'Admin',
    {
      id_admin: {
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
      no_telepon: {
        type: DataTypes.STRING(20),
        allowNull: false
      },
      tanggal_dibuat: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: 'admin',
      timestamps: false
    }
  );

  Admin.associate = (models) => {
    Admin.hasMany(models.PermintaanDarah, {
      foreignKey: 'id_admin',
      as: 'permintaan'
    });
    Admin.hasMany(models.JadwalDonor, {
      foreignKey: 'id_admin',
      as: 'jadwal'
    });
    Admin.hasMany(models.RiwayatDonor, {
      foreignKey: 'id_admin',
      as: 'riwayat'
    });
  };

  return Admin;
};
