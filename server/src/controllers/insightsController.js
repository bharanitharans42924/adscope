const Advertisement = require('../models/Advertisement');
const analysisClient = require('../services/analysisClient');

function computeFallbackMeasuredData(ads) {
  const countMap = (fn) => {
    const m = {};
    ads.forEach((a) => {
      const k = fn(a);
      if (k) m[k] = (m[k] || 0) + 1;
    });
    return m;
  };
  const toList = (obj, keyName) =>
    Object.entries(obj)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([k, count]) => ({
        [keyName]: k,
        count,
        percentage: ads.length ? Math.round((count / ads.length) * 1000) / 10 : 0,
      }));

  const categories = countMap((a) => a.analysis?.messageCategory || a.category || 'Uncategorized');
  const ctas = countMap((a) => a.cta || a.analysis?.ctaAnalysis?.category || 'Unspecified');
  const formats = countMap((a) => a.analysis?.creativeFormatAnalysis?.format || a.creativeFormat || 'Unknown');
  const platforms = countMap((a) => a.platform || 'Other');
  const offers = countMap((a) => {
    const o = a.analysis?.offerAnalysis?.primaryOffer;
    return o && o !== 'No Explicit Promotional Offer' ? o : null;
  });
  const sentiments = countMap((a) => a.analysis?.sentiment?.label || null);
  const benefits = {};
  ads.forEach((a) => {
    (a.analysis?.productBenefits || []).forEach((b) => {
      if (b?.benefit) benefits[b.benefit] = (benefits[b.benefit] || 0) + 1;
    });
  });

  const brandBuckets = {};
  ads.forEach((a) => {
    const b = a.brandName || 'Unknown';
    if (!brandBuckets[b]) brandBuckets[b] = { ads: [], cats: {}, fmts: {}, ctas: {}, promos: 0, hlScores: [] };
    const bk = brandBuckets[b];
    bk.ads.push(a);
    const cat = a.analysis?.messageCategory || a.category || 'Uncategorized';
    const fmt = a.analysis?.creativeFormatAnalysis?.format || a.creativeFormat || 'Unknown';
    const cta = a.cta || 'Unspecified';
    bk.cats[cat] = (bk.cats[cat] || 0) + 1;
    bk.fmts[fmt] = (bk.fmts[fmt] || 0) + 1;
    bk.ctas[cta] = (bk.ctas[cta] || 0) + 1;
    if (a.analysis?.offerAnalysis?.hasOffer) bk.promos += 1;
    if (a.analysis?.headlineAnalysis?.clarityScore) bk.hlScores.push(a.analysis.headlineAnalysis.clarityScore);
  });

  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
  const brandProfiles = Object.entries(brandBuckets)
    .sort((a, b) => b[1].ads.length - a[1].ads.length)
    .map(([brandName, bk]) => ({
      brandName,
      adCount: bk.ads.length,
      dominantCategory: top(bk.cats),
      dominantFormat: top(bk.fmts),
      dominantCta: top(bk.ctas),
      promotionalShare: Math.round((bk.promos / bk.ads.length) * 1000) / 10,
      avgHeadlineScore: bk.hlScores.length
        ? Math.round((bk.hlScores.reduce((s, n) => s + n, 0) / bk.hlScores.length) * 10) / 10
        : 0,
    }));

  return {
    totalAds: ads.length,
    uniqueBrands: Object.keys(brandBuckets).length,
    messageCategories: toList(categories, 'category'),
    topCtas: toList(ctas, 'cta'),
    creativeFormats: toList(formats, 'format'),
    commonOffers: toList(offers, 'offer'),
    platforms: toList(platforms, 'platform'),
    sentimentBreakdown: toList(sentiments, 'sentiment'),
    topBenefits: toList(benefits, 'benefit'),
    brandProfiles,
  };
}

function computeTimeline(ads) {
  const monthly = {};
  ads.forEach((a) => {
    const dt = new Date(a.publicationDate || a.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (!monthly[key]) monthly[key] = { month: key, total: 0, promo: 0 };
    monthly[key].total += 1;
    if (a.analysis?.offerAnalysis?.hasOffer) monthly[key].promo += 1;
  });
  return Object.values(monthly).sort((a, b) => a.month.localeCompare(b.month));
}

exports.getInsights = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const { brand = '', platform = '', dateFrom = '', dateTo = '' } = req.query;

    const filter = { owner };
    if (brand.trim()) filter.brandName = brand.trim();
    if (platform.trim()) filter.platform = platform.trim();
    if (dateFrom || dateTo) {
      filter.publicationDate = {};
      if (dateFrom) filter.publicationDate.$gte = new Date(dateFrom);
      if (dateTo) filter.publicationDate.$lte = new Date(dateTo);
    }

    const ads = await Advertisement.find(filter).sort({ publicationDate: -1 }).lean();
    const timeline = computeTimeline(ads);

    try {
      const pythonInsights = await analysisClient.generateInsights(ads);
      return res.json({
        engineStatus: 'online',
        measuredData: { ...pythonInsights.measuredData, timeline },
        aiInterpretations: pythonInsights.aiInterpretations,
        disclaimer: pythonInsights.disclaimer,
      });
    } catch (serviceErr) {
      // Transparently return measured DB metrics and flag Python NLP engine offline
      return res.json({
        engineStatus: 'offline',
        engineMessage: serviceErr.message,
        measuredData: { ...computeFallbackMeasuredData(ads), timeline },
        aiInterpretations: [],
        disclaimer:
          'Showing exact Measured Data from MongoDB. Automated AI/NLP interpretations require the Python analysis service to be running.',
      });
    }
  } catch (err) {
    next(err);
  }
};

exports.computeFallbackMeasuredData = computeFallbackMeasuredData;
