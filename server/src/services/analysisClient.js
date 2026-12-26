const axios = require('axios');
const env = require('../config/env');

const client = axios.create({
  baseURL: env.pythonServiceUrl,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

function formatServiceError(err) {
  if (err.response?.data?.error) {
    const e = new Error(err.response.data.error);
    e.statusCode = err.response.status || 502;
    return e;
  }
  const e = new Error(
    `Python NLP analysis service is unreachable at ${env.pythonServiceUrl}. Start it with "python analysis-service/app.py".`
  );
  e.statusCode = 503;
  return e;
}

async function checkHealth() {
  try {
    const { data } = await client.get('/health', { timeout: 3000 });
    return { online: true, ...data };
  } catch {
    return { online: false, url: env.pythonServiceUrl };
  }
}

async function analyzeAd(adPayload) {
  try {
    const { data } = await client.post('/analyze', adPayload);
    return data;
  } catch (err) {
    throw formatServiceError(err);
  }
}

async function analyzeBatch(ads) {
  try {
    const { data } = await client.post('/analyze/batch', { ads });
    return data;
  } catch (err) {
    throw formatServiceError(err);
  }
}

async function generateInsights(ads) {
  try {
    const { data } = await client.post('/insights', { ads });
    return data;
  } catch (err) {
    throw formatServiceError(err);
  }
}

module.exports = { checkHealth, analyzeAd, analyzeBatch, generateInsights };
