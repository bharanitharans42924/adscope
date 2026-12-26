const AnalysisActivity = require('../models/AnalysisActivity');

async function logActivity({ owner, actionType, title, description = '', relatedEntityId = null, relatedBrand = '', metadata = {} }) {
  try {
    await AnalysisActivity.create({
      owner,
      actionType,
      title,
      description,
      relatedEntityId,
      relatedBrand,
      metadata,
    });
  } catch (err) {
    console.warn('[ActivityLog] Failed to record activity:', err.message);
  }
}

module.exports = { logActivity };
