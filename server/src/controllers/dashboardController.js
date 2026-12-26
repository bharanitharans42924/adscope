const Advertisement = require('../models/Advertisement');
const Competitor = require('../models/Competitor');
const Project = require('../models/Project');
const AnalysisActivity = require('../models/AnalysisActivity');
const analysisClient = require('../services/analysisClient');
const { getDbMode } = require('../config/db');

const BRAND_FALLBACK_COLORS = ['#2563EB', '#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#6366F1', '#14B8A6'];

exports.getOverview = async (req, res, next) => {
  try {
    const owner = req.user._id;

    const [
      totalAds,
      totalCompetitors,
      activeProjects,
      analyzedAdsCount,
      categoriesAgg,
      platformsAgg,
      messagesAgg,
      recentAds,
      recentActivity,
      distinctBrands,
      distinctPlatforms,
      timelineAgg,
      competitorAdsAgg,
      competitorProfiles,
      allAdsForInsights,
      pythonHealth,
    ] = await Promise.all([
      Advertisement.countDocuments({ owner }),
      Competitor.countDocuments({ owner }),
      Project.countDocuments({ owner, status: 'active' }),
      Advertisement.countDocuments({ owner, isAnalyzed: true }),
      Advertisement.aggregate([
        { $match: { owner } },
        {
          $group: {
            _id: {
              $cond: [
                { $and: [{ $ne: ['$analysis.messageCategory', ''] }, { $ne: ['$analysis.messageCategory', null] }] },
                '$analysis.messageCategory',
                {
                  $cond: [
                    { $and: [{ $ne: ['$productCategory', ''] }, { $ne: ['$productCategory', null] }] },
                    '$productCategory',
                    { $ifNull: ['$category', 'Uncategorized'] },
                  ],
                },
              ],
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      Advertisement.aggregate([
        { $match: { owner } },
        { $group: { _id: '$platform', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Advertisement.aggregate([
        { $match: { owner, isAnalyzed: true, 'analysis.messageCategory': { $nin: ['', null] } } },
        { $group: { _id: '$analysis.messageCategory', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      Advertisement.find({ owner })
        .sort({ collectedAt: -1, createdAt: -1 })
        .limit(7)
        .select('brand brandName platform headline creativeType creativeFormat imageUrl collectedAt createdAt publishedAt publicationDate isAnalyzed analysisStatus category analysis.messageCategory')
        .lean(),
      AnalysisActivity.find({ owner }).sort({ createdAt: -1 }).limit(10).lean(),
      Advertisement.distinct('brandName', { owner }),
      Advertisement.distinct('platform', { owner }),
      Advertisement.aggregate([
        { $match: { owner } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m',
                date: { $ifNull: ['$publishedAt', { $ifNull: ['$collectedAt', '$createdAt'] }] },
              },
            },
            count: { $sum: 1 },
            analyzed: { $sum: { $cond: ['$isAnalyzed', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
      Advertisement.aggregate([
        { $match: { owner } },
        {
          $group: {
            _id: { $toLower: { $ifNull: ['$brand', '$brandName'] } },
            brandName: { $first: { $ifNull: ['$brand', '$brandName'] } },
            adCount: { $sum: 1 },
            analyzedCount: { $sum: { $cond: ['$isAnalyzed', 1, 0] } },
            platforms: { $addToSet: '$platform' },
            lastCollectedAt: { $max: { $ifNull: ['$collectedAt', '$createdAt'] } },
          },
        },
        { $sort: { adCount: -1 } },
        { $limit: 8 },
      ]),
      Competitor.find({ owner }).select('name industry brandColor positioningStatement').lean(),
      Advertisement.find({ owner }).sort({ collectedAt: -1 }).limit(100).lean(),
      analysisClient.checkHealth(),
    ]);

    const profileMap = new Map(competitorProfiles.map((c) => [c.name.toLowerCase(), c]));
    const competitorActivity = competitorAdsAgg.map((row, idx) => {
      const profile = profileMap.get(row._id);
      return {
        brandName: profile?.name || row.brandName || 'Unknown',
        industry: profile?.industry || 'General',
        color: profile?.brandColor || BRAND_FALLBACK_COLORS[idx % BRAND_FALLBACK_COLORS.length],
        adCount: row.adCount,
        analyzedCount: row.analyzedCount,
        platforms: (row.platforms || []).filter(Boolean),
        lastCollectedAt: row.lastCollectedAt,
        share: totalAds > 0 ? Math.round((row.adCount / totalAds) * 1000) / 10 : 0,
        hasProfile: Boolean(profile),
      };
    });

    // Include profiled competitors that don't have ads yet so Competitor Overview stays accurate
    competitorProfiles.forEach((profile, idx) => {
      const key = profile.name.toLowerCase();
      if (!competitorAdsAgg.some((r) => r._id === key)) {
        competitorActivity.push({
          brandName: profile.name,
          industry: profile.industry || 'General',
          color: profile.brandColor || BRAND_FALLBACK_COLORS[(competitorActivity.length + idx) % BRAND_FALLBACK_COLORS.length],
          adCount: 0,
          analyzedCount: 0,
          platforms: [],
          lastCollectedAt: null,
          share: 0,
          hasProfile: true,
        });
      }
    });

    let latestInsights = [];
    let insightsSource = 'empty';
    if (allAdsForInsights.length > 0 && pythonHealth.online) {
      try {
        const ins = await analysisClient.generateInsights(allAdsForInsights);
        latestInsights = (ins.aiInterpretations || []).slice(0, 4);
        insightsSource = 'python-nlp';
      } catch {
        insightsSource = 'unavailable';
      }
    } else if (allAdsForInsights.length > 0) {
      insightsSource = 'offline';
    }

    const totalCompetitorBrands = Math.max(totalCompetitors, distinctBrands.filter(Boolean).length);

    res.json({
      kpis: {
        totalAds,
        totalCompetitors: totalCompetitorBrands,
        profiledCompetitors: totalCompetitors,
        platformsAnalysed: distinctPlatforms.filter(Boolean).length,
        analysisCompleted: analyzedAdsCount,
        activeProjects,
        analyzedAds: analyzedAdsCount,
        trackedBrandsInAds: distinctBrands.filter(Boolean).length,
      },
      collectedOverTime: timelineAgg.map((t) => ({
        period: t._id,
        count: t.count,
        analyzed: t.analyzed,
      })),
      categories: categoriesAgg.map((c) => ({ label: c._id || 'Uncategorized', count: c.count })),
      platforms: platformsAgg.map((p) => ({ label: p._id || 'Other', count: p.count })),
      competitorActivity,
      topMessages: messagesAgg.map((m) => ({
        message: m._id,
        count: m.count,
        share: analyzedAdsCount ? Math.round((m.count / analyzedAdsCount) * 1000) / 10 : 0,
      })),
      latestInsights,
      insightsSource,
      recentAds,
      recentActivity,
      systemStatus: {
        database: getDbMode(),
        analysisEngine: pythonHealth,
      },
    });
  } catch (err) {
    next(err);
  }
};
