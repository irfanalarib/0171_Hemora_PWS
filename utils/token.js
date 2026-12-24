const jwt = require('jsonwebtoken');

// Payload hanya memuat id dan peran (REQ-07)
function buatAccessToken({ id, peran }) {
  return jwt.sign({ id, peran }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
}

function buatRefreshToken({ id, peran }) {
  return jwt.sign({ id, peran }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

// Melempar error jika token salah, rusak, atau kedaluwarsa
function cekAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

function cekRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

module.exports = {
  buatAccessToken,
  buatRefreshToken,
  cekAccessToken,
  cekRefreshToken
};
