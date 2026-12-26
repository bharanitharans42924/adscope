const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/adscope',
  useInMemoryDb: String(process.env.USE_IN_MEMORY_DB || 'false').toLowerCase() === 'true',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  pythonServiceUrl: (process.env.PYTHON_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, ''),
  metaAdLibraryToken: process.env.META_AD_LIBRARY_ACCESS_TOKEN || '',
};

if (!env.jwtSecret || env.jwtSecret === 'replace_with_a_long_random_secret_key') {
  if (env.nodeEnv === 'production') {
    throw new Error('JWT_SECRET must be set to a strong secret in production.');
  }
  console.warn('[AdScope Config] WARNING: JWT_SECRET is not set. Create server/.env from .env.example.');
  const crypto = require('crypto');
  env.jwtSecret = crypto.randomBytes(32).toString('hex');
}

module.exports = env;
