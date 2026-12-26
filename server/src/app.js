const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const env = require('./config/env');
const { getDbMode } = require('./config/db');
const analysisClient = require('./services/analysisClient');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const projectRoutes = require('./routes/projectRoutes');
const competitorRoutes = require('./routes/competitorRoutes');
const adRoutes = require('./routes/adRoutes');
const analysisRoutes = require('./routes/analysisRoutes');
const insightsRoutes = require('./routes/insightsRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const { protect } = require('./middleware/auth');
const { seedForUser } = require('./utils/seedData');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: [env.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Mild rate limiting on auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication requests. Please try again later.' },
});

// Serve uploaded ad creatives
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Health check
app.get('/api/health', async (_req, res) => {
  const analysisHealth = await analysisClient.checkHealth();
  res.json({
    status: 'ok',
    service: 'AdScope Backend API',
    database: getDbMode(),
    analysisEngine: analysisHealth,
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/competitors', competitorRoutes);
app.use('/api/ads', adRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);

// Opt-in sample dataset loader for evaluation / project demonstration
app.post('/api/sample-dataset/load', protect, async (req, res, next) => {
  try {
    const result = await seedForUser(req.user._id);
    res.status(201).json({
      ...result,
      message: `Loaded sample research dataset: ${result.competitorsCreated} competitors, ${result.adsCreated} advertisements, ${result.projectsCreated} research projects.`,
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
