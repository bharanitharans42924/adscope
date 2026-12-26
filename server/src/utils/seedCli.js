const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const { seedForUser } = require('./seedData');

async function run() {
  const email = process.env.SEED_USER_EMAIL || 'demo@adscope.app';
  const password = process.env.SEED_USER_PASSWORD || 'AdScope2026!';
  await connectDB();

  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name: 'Demo Researcher',
      email,
      password,
      organization: 'AdScope University Lab',
      jobTitle: 'B.Sc CS Final-Year Researcher',
    });
    console.log(`[Seed] Created user: ${email}`);
  } else {
    console.log(`[Seed] Using existing user: ${email}`);
  }

  const res = await seedForUser(user._id);
  console.log('[Seed] Complete:', res);
  await disconnectDB();
}

run().catch((err) => {
  console.error('[Seed] Failed:', err.message);
  process.exit(1);
});
