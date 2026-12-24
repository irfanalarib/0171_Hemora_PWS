'use strict';

const bcrypt = require('bcrypt');

const emailAdmin = () => (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

// Admin tidak dapat register lewat API (REQ-06), jadi akunnya dibuat di sini
module.exports = {
  async up(queryInterface) {
    const email = emailAdmin();
    const kataSandi = process.env.ADMIN_PASSWORD || '';

    if (!email || kataSandi.length < 8) {
      throw new Error('Isi ADMIN_EMAIL dan ADMIN_PASSWORD (minimal 8 karakter) di file .env');
    }

    // Jika seeder dijalankan ulang, akun yang sudah ada tidak dibuat dua kali
    const sudahAda = await queryInterface.rawSelect('admin', { where: { email } }, 'id_admin');
    if (sudahAda) {
      console.log(`Akun Admin ${email} sudah ada, seeder dilewati`);
      return;
    }

    await queryInterface.bulkInsert('admin', [{
      nama_lengkap: 'Admin Hemora',
      email,
      kata_sandi_hash: await bcrypt.hash(kataSandi, 10),
      no_telepon: '081234567890'
    }]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('admin', { email: emailAdmin() });
  }
};
