const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;
let dbMode = 'mongodb';

async function connectDB() {
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 4000,
    });
    dbMode = env.mongodbUri.includes('mongodb+srv') ? 'atlas' : 'mongodb';
    console.log(`[AdScope DB] Connected to MongoDB (${dbMode})`);
    return { mode: dbMode };
  } catch (err) {
    if (!env.useInMemoryDb) {
      console.error('[AdScope DB] MongoDB connection failed:', err.message);
      throw err;
    }

    console.warn(`[AdScope DB] Local MongoDB unavailable (${err.message}). Starting embedded in-memory MongoDB fallback...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri('adscope');
    await mongoose.connect(memUri);
    dbMode = 'in-memory';
    console.log('[AdScope DB] Connected to embedded in-memory MongoDB (dev/demo mode — data resets on restart).');
    return { mode: dbMode };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

function getDbMode() {
  return dbMode;
}

module.exports = { connectDB, disconnectDB, getDbMode };
