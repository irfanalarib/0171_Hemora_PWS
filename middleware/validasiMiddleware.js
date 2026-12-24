const { bilanganValid } = require('../utils/validasi');

// Menolak id yang bukan bilangan bulat positif sebelum sampai ke database
function validasiId(req, res, next) {
  if (!bilanganValid(req.params.id, 1)) {
    return res.status(400).json({ pesan: 'Parameter id harus bilangan bulat positif' });
  }
  next();
}

module.exports = { validasiId };
