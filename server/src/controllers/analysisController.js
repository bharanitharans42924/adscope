const Advertisement = require('../models/Advertisement');
const analysisClient = require('../services/analysisClient');
const { logActivity } = require('../utils/activityLogger');

function buildAnalysisPayload(ad) {
  return {
    brand: ad.brand || ad.brandName || '',
    brandName: ad.brand || ad.brandName || '',
    platform: ad.platform || '',
    headline: ad.headline || '',
    description: ad.description || '',
    adCopy: ad.adCopy || '',
    callToAction: ad.callToAction || ad.cta || '',
    cta: ad.callToAction || ad.cta || '',
    creativeType: ad.creativeType || ad.creativeFormat || '',
    creativeFormat: ad.creativeType || ad.creativeFormat || '',
    imageUrl: ad.imageUrl || '',
  };
}

exports.getEngineStatus = async (_req, res) => {
  const status = await analysisClient.checkHealth();
  res.json(status);
};

exports.getAdAnalysisStatus = async (req, res, next) => {
  try {
    const ad = await Advertisement.findOne({ _id: req.params.id, owner: req.user._id })
      .select('brand brandName headline analysisStatus isAnalyzed analysis.analyzedAt analysis.messageCategory analysis.categoryConfidence analysis.engine')
      .lean();
    if (!ad) return res.status(404).json({ message: 'Advertisement not found.' });

    res.json({
      id: ad._id,
      analysisStatus: ad.analysisStatus || (ad.isAnalyzed ? 'analyzed' : 'pending'),
      isAnalyzed: Boolean(ad.isAnalyzed),
      analyzedAt: ad.analysis?.analyzedAt || null,
      messageCategory: ad.analysis?.messageCategory || null,
      categoryConfidence: ad.analysis?.categoryConfidence ?? null,
      engine: ad.analysis?.engine || null,
    });
  } catch (err) {
    next(err);
  }
};

exports.analyzeSingleAd = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const ad = await Advertisement.findOne({ _id: req.params.id, owner });
    if (!ad) return res.status(404).json({ message: 'Advertisement not found.' });

    let result;
    try {
      result = await analysisClient.analyzeAd(buildAnalysisPayload(ad));
    } catch (serviceErr) {
      ad.analysisStatus = 'failed';
      await ad.save();
      throw serviceErr;
    }

    ad.analysis = { ...result, analyzedAt: new Date() };
    ad.isAnalyzed = true;
    ad.analysisStatus = 'analyzed';
    if (!ad.category || ad.category === 'Uncategorized') {
      ad.category = result.messageCategory;
    }
    await ad.save();

    await logActivity({
      owner,
      actionType: 'ad_analyzed',
      title: `Analysed ad from ${ad.brand || ad.brandName}`,
      description: `Predicted: ${result.messageCategory} (${Math.round((result.categoryConfidence || 0) * 100)}% confidence)`,
      relatedEntityId: ad._id,
      relatedBrand: ad.brand || ad.brandName,
    });

    res.json({
      analysisStatus: 'analyzed',
      ad,
      analysis: ad.analysis,
    });
  } catch (err) {
    next(err);
  }
};

exports.analyzePreviewText = async (req, res, next) => {
  try {
    const payload = buildAnalysisPayload(req.body || {});
    if (!payload.headline && !payload.description && !payload.adCopy) {
      return res.status(400).json({ message: 'Enter at least a headline, description, or ad copy to analyse.' });
    }
    const result = await analysisClient.analyzeAd(payload);
    res.json({ analysis: { ...result, analyzedAt: new Date() } });
  } catch (err) {
    next(err);
  }
};

exports.analyzeBatch = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const { adIds, onlyUnanalyzed = false } = req.body || {};

    const filter = { owner };
    if (Array.isArray(adIds) && adIds.length > 0) {
      filter._id = { $in: adIds };
    } else if (onlyUnanalyzed) {
      filter.$or = [{ isAnalyzed: false }, { analysisStatus: { $in: ['pending', 'failed'] } }];
    }

    const ads = await Advertisement.find(filter).limit(200);
    if (ads.length === 0) {
      return res.json({ analyzedCount: 0, failedCount: 0, message: 'No matching advertisements to analyse.' });
    }

    const batchRes = await analysisClient.analyzeBatch(
      ads.map((a) => ({
        id: String(a._id),
        ...buildAnalysisPayload(a),
      }))
    );

    const byId = new Map(ads.map((a) => [String(a._id), a]));
    let count = 0;
    for (const item of batchRes.results || []) {
      const ad = byId.get(item.id);
      if (!ad) continue;
      ad.analysis = { ...item.analysis, analyzedAt: new Date() };
      ad.isAnalyzed = true;
      ad.analysisStatus = 'analyzed';
      if (!ad.category || ad.category === 'Uncategorized') {
        ad.category = item.analysis.messageCategory;
      }
      await ad.save();
      count += 1;
    }

    for (const errItem of batchRes.errors || []) {
      const ad = byId.get(errItem.id);
      if (ad) {
        ad.analysisStatus = 'failed';
        await ad.save();
      }
    }

    const failedCount = (batchRes.errors || []).length;
    await logActivity({
      owner,
      actionType: 'batch_analyzed',
      title: `Batch NLP analysis completed`,
      description: `Analysed ${count} advertisement(s)${failedCount ? `, ${failedCount} failed` : ''}.`,
      metadata: { analyzedCount: count, failedCount },
    });

    res.json({
      analyzedCount: count,
      failedCount,
      errors: batchRes.errors || [],
      message: `Successfully analysed ${count} advertisement(s)${failedCount ? ` (${failedCount} failed)` : ''}.`,
    });
  } catch (err) {
    next(err);
  }
};
