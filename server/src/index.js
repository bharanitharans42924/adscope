const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await connectDB();
    const server = app.listen(env.port, () => {
      console.log(`[AdScope API] Running on http://localhost:${env.port}`);
      console.log(`[AdScope API] Python NLP target: ${env.pythonServiceUrl}`);
    });

    const shutdown = async () => {
      console.log('\n[AdScope API] Shutting down gracefully...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[AdScope API] Failed to start:', err.message);
    process.exit(1);
  }
}

start();
