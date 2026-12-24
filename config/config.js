require('dotenv').config({ quiet: true });

// sslmode pada URL Supabase dihapus karena SSL sudah diatur di dialectOptions
if (process.env.POSTGRES_URL) {
  const url = new URL(process.env.POSTGRES_URL);
  url.searchParams.delete('sslmode');
  process.env.POSTGRES_URL = url.toString();
}

// Database lokal
const development = {
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_DATABASE,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  dialect: process.env.DB_DIALECT || 'postgres',
  logging: false
};

// Database Supabase
const production = {
  use_env_variable: 'POSTGRES_URL',
  dialect: 'postgres',
  logging: false,
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false
    }
  }
};

module.exports = {
  development,
  production
};
