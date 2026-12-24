const { cekAccessToken } = require('../utils/token');

// Access token dikirim di header Authorization: Bearer <token>
function verifikasiToken(req, res, next) {
  const [skema, token] = (req.headers.authorization || '').split(' ');
  if (skema !== 'Bearer' || !token) {
    return res.status(401).json({ pesan: 'Access token tidak ada' });
  }

  try {
    const payload = cekAccessToken(token);
    req.pengguna = { id: payload.id, peran: payload.peran };
    next();
  } catch (err) {
    const pesan = err.name === 'TokenExpiredError'
      ? 'Access token kedaluwarsa'
      : 'Access token tidak valid';
    return res.status(401).json({ pesan });
  }
}

// Menolak peran yang tidak terdaftar. Dipasang setelah verifikasiToken.
function izinkanPeran(...daftarPeran) {
  return (req, res, next) => {
    if (!daftarPeran.includes(req.pengguna.peran)) {
      return res.status(403).json({ pesan: 'Peran Anda tidak berhak mengakses fitur ini' });
    }
    next();
  };
}

module.exports = { verifikasiToken, izinkanPeran };
