module.exports = (sequelize, DataTypes) => {
  const Pemohon = sequelize.define(
    'Pemohon',
    {
      id_pemohon: {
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
        allowNull: true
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
      tableName: 'pemohon',
      timestamps: false
    }
  );

  Pemohon.associate = (models) => {
    Pemohon.hasMany(models.PermintaanDarah, {
      foreignKey: 'id_pemohon',
      as: 'permintaan'
    });
  };

  return Pemohon;
};
