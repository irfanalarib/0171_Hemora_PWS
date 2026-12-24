// Tanpa relasi foreign key. Terhubung secara logika lewat golongan_darah.
module.exports = (sequelize, DataTypes) => {
  const StokDarah = sequelize.define(
    'StokDarah',
    {
      id_stok: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      golongan_darah: {
        type: DataTypes.ENUM('A', 'B', 'AB', 'O'),
        allowNull: false,
        unique: true
      },
      jumlah_kantong: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { isInt: true, min: 0 }
      },
      batas_minimum: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { isInt: true, min: 0 }
      },
      terakhir_diperbarui: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      },
      // Tidak disimpan di tabel, dihitung setiap kali data dibaca (REQ-22)
      stok_menipis: {
        type: DataTypes.VIRTUAL,
        get() {
          return this.jumlah_kantong <= this.batas_minimum;
        }
      }
    },
    {
      tableName: 'stok_darah',
      timestamps: false
    }
  );

  return StokDarah;
};
