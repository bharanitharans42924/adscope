const Competitor = require('../models/Competitor');
const Advertisement = require('../models/Advertisement');
const { logActivity } = require('../utils/activityLogger');

const DEFAULT_COLORS = ['#2563EB', '#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#6366F1', '#14B8A6'];

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildComparativeInsights(brands) {
  const insights = [];
  const active = brands.filter((b) => b.totalAds > 0);
  if (active.length < 2) {
    return [
      {
        type: 'Insufficient Data',
        title: 'More collected ads needed for comparison',
        summary: 'At least two selected brands must have stored advertisements before evidence-backed comparative insights can be generated.',
        evidence: active.length === 1 ? `${active[0].brandName} has ${active[0].totalAds} ad(s); other selected brands have 0.` : 'No ads match the current filters.',
      },
    ];
  }

  // 1. Advertising Volume
  const byVol = [...active].sort((a, b) => b.totalAds - a.totalAds);
  const topVol = byVol[0];
  const lowVol = byVol[byVol.length - 1];
  if (topVol.totalAds !== lowVol.totalAds) {
    insights.push({
      type: 'Advertising Volume',
      title: `${topVol.brandName} leads in collected ad volume`,
      summary: `${topVol.brandName} has ${topVol.totalAds} collected advertisement(s) matching the current filters, compared to ${lowVol.totalAds} for ${lowVol.brandName}.`,
      evidence: `Measured count: ${topVol.totalAds} vs ${lowVol.totalAds} ads`,
    });
  } else {
    insights.push({
      type: 'Advertising Volume',
      title: `Equal collected ad volume (${topVol.totalAds} each)`,
      summary: `${topVol.brandName} and ${lowVol.brandName} each have ${topVol.totalAds} collected advertisement(s) in the selected range.`,
      evidence: `Measured count: ${topVol.totalAds} ads per brand`,
    });
  }

  // 2. Promotional Offers / Discounts comparison
  const withDiscountMetric = active.map((b) => {
    const discountCount = b.discountAdsCount || 0;
    const promoCount = b.promoAdsCount || 0;
    const promoPct = b.totalAds ? Math.round((promoCount / b.totalAds) * 1000) / 10 : 0;
    return { ...b, discountCount, promoCount, promoPct };
  });
  const byPromo = [...withDiscountMetric].sort((a, b) => b.promoPct - a.promoPct || b.promoCount - a.promoCount);
  if (byPromo[0].promoCount > 0 || byPromo[byPromo.length - 1].promoCount > 0) {
    const highP = byPromo[0];
    const lowP = byPromo[byPromo.length - 1];
    if (highP.promoPct !== lowP.promoPct) {
      insights.push({
        type: 'Promotional Offers',
        title: `${highP.brandName} relies more heavily on offers & discounts`,
        summary: `${highP.brandName} features promotional offers in ${highP.promoCount} of ${highP.totalAds} ads (${highP.promoPct}%), while ${lowP.brandName} includes offers in ${lowP.promoCount} of ${lowP.totalAds} ads (${lowP.promoPct}%).`,
        evidence: `${highP.brandName}: ${highP.promoCount}/${highP.totalAds} offer-led vs ${lowP.brandName}: ${lowP.promoCount}/${lowP.totalAds}`,
      });
    }
  }

  // 3. Messaging Strategy comparison (dominant category & proportion)
  const b1 = active[0];
  const b2 = active[1];
  const b1TopMsg = b1.dominantMessage;
  const b2TopMsg = b2.dominantMessage;
  if (b1TopMsg && b2TopMsg && b1TopMsg !== 'N/A' && b2TopMsg !== 'N/A') {
    const b1Share = Math.round(((b1.messages[b1TopMsg] || 0) / b1.totalAds) * 1000) / 10;
    const b2Share = Math.round(((b2.messages[b2TopMsg] || 0) / b2.totalAds) * 1000) / 10;
    if (b1TopMsg !== b2TopMsg) {
      insights.push({
        type: 'Messaging Strategy',
        title: `${b1.brandName} vs ${b2.brandName}: Distinct message focus`,
        summary: `${b1.brandName} has a higher proportion of "${b1TopMsg}" messaging (${b1Share}% of ads), while ${b2.brandName} emphasizes "${b2TopMsg}" messaging (${b2Share}% of ads).`,
        evidence: `${b1.brandName}: ${b1.messages[b1TopMsg]}/${b1.totalAds} · ${b2.brandName}: ${b2.messages[b2TopMsg]}/${b2.totalAds}`,
      });
    } else {
      insights.push({
        type: 'Messaging Strategy',
        title: `Shared primary theme: ${b1TopMsg}`,
        summary: `Both ${b1.brandName} (${b1Share}%) and ${b2.brandName} (${b2Share}%) center their collected ads on "${b1TopMsg}" messaging.`,
        evidence: `${b1.brandName}: ${b1.messages[b1TopMsg]}/${b1.totalAds} · ${b2.brandName}: ${b2.messages[b2TopMsg]}/${b2.totalAds}`,
      });
    }
  }

  // 4. Creative Format preference
  if (b1.dominantFormat !== 'N/A' && b2.dominantFormat !== 'N/A') {
    const f1Pct = Math.round(((b1.formats[b1.dominantFormat] || 0) / b1.totalAds) * 1000) / 10;
    const f2Pct = Math.round(((b2.formats[b2.dominantFormat] || 0) / b2.totalAds) * 1000) / 10;
    insights.push({
      type: 'Creative Formats',
      title:
        b1.dominantFormat !== b2.dominantFormat
          ? `Different creative format strategies`
          : `Both brands favor ${b1.dominantFormat} creatives`,
      summary:
        b1.dominantFormat !== b2.dominantFormat
          ? `${b1.brandName} predominantly uses ${b1.dominantFormat} (${f1Pct}%), whereas ${b2.brandName} relies most on ${b2.dominantFormat} (${f2Pct}%).`
          : `${b1.brandName} (${f1Pct}%) and ${b2.brandName} (${f2Pct}%) both use ${b1.dominantFormat} most frequently based on supplied metadata.`,
      evidence: `${b1.brandName}: ${b1.formats[b1.dominantFormat]}/${b1.totalAds} · ${b2.brandName}: ${b2.formats[b2.dominantFormat]}/${b2.totalAds}`,
    });
  }

  // 5. Product Benefits emphasis
  if (b1.dominantBenefit !== 'N/A' || b2.dominantBenefit !== 'N/A') {
    const parts = active
      .filter((b) => b.dominantBenefit !== 'N/A')
      .map((b) => `${b.brandName} highlights "${b.dominantBenefit}" (${b.benefits[b.dominantBenefit]} ad${b.benefits[b.dominantBenefit] === 1 ? '' : 's'})`);
    if (parts.length > 0) {
      insights.push({
        type: 'Product Benefits',
        title: 'Most emphasized product benefits',
        summary: `Based on analyzed ad copy: ${parts.join('; ')}.`,
        evidence: 'Derived strictly from NLP-extracted product benefit phrases',
      });
    }
  }

  // 6. CTA Comparison
  if (b1.dominantCta !== 'N/A' && b2.dominantCta !== 'N/A' && b1.dominantCta !== b2.dominantCta) {
    insights.push({
      type: 'Call to Action',
      title: `Different conversion prompts`,
      summary: `${b1.brandName} most commonly uses "${b1.dominantCta}" (${b1.ctas[b1.dominantCta]} ads), while ${b2.brandName} favors "${b2.dominantCta}" (${b2.ctas[b2.dominantCta]} ads).`,
      evidence: `Measured CTA frequency from stored advertisements`,
    });
  }

  return insights;
}

exports.listCompetitors = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const [competitors, adStats, allPlatforms] = await Promise.all([
      Competitor.find({ owner }).sort({ name: 1 }).lean(),
      Advertisement.aggregate([
        { $match: { owner } },
        {
          $group: {
            _id: { $toLower: { $ifNull: ['$brand', '$brandName'] } },
            brandName: { $first: { $ifNull: ['$brand', '$brandName'] } },
            adCount: { $sum: 1 },
            analyzedCount: { $sum: { $cond: ['$isAnalyzed', 1, 0] } },
            platforms: { $addToSet: '$platform' },
            latestAdDate: { $max: { $ifNull: ['$publishedAt', '$publicationDate'] } },
          },
        },
      ]),
      Advertisement.distinct('platform', { owner }),
    ]);

    const statMap = new Map(adStats.map((s) => [s._id, s]));
    const enriched = competitors.map((comp) => {
      const stat = statMap.get(comp.name.toLowerCase());
      return {
        ...comp,
        adCount: stat?.adCount || 0,
        analyzedCount: stat?.analyzedCount || 0,
        observedPlatforms: (stat?.platforms || []).filter(Boolean),
        latestAdDate: stat?.latestAdDate || null,
      };
    });

    const profiledNames = new Set(competitors.map((c) => c.name.toLowerCase()));
    const unprofiledBrands = adStats
      .filter((s) => s._id && !profiledNames.has(s._id))
      .map((s) => ({
        brandName: s.brandName,
        adCount: s.adCount,
        analyzedCount: s.analyzedCount,
        platforms: (s.platforms || []).filter(Boolean),
      }));

    // Unified list of comparable brand names (both profiled and discovered in ads)
    const comparableBrands = Array.from(
      new Set([
        ...enriched.map((c) => c.name),
        ...unprofiledBrands.map((u) => u.brandName),
      ])
    ).sort((a, b) => a.localeCompare(b));

    res.json({
      competitors: enriched,
      unprofiledBrands,
      comparableBrands,
      platforms: allPlatforms.filter(Boolean).sort(),
    });
  } catch (err) {
    next(err);
  }
};

exports.getCompetitorAds = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const competitor = await Competitor.findOne({ _id: req.params.id, owner }).lean();
    if (!competitor) return res.status(404).json({ message: 'Competitor profile not found.' });

    const nameRx = new RegExp(`^${escapeRegex(competitor.name)}$`, 'i');
    const ads = await Advertisement.find({
      owner,
      $or: [{ competitor: competitor._id }, { brand: nameRx }, { brandName: nameRx }],
    })
      .sort({ publishedAt: -1, createdAt: -1 })
      .lean();

    res.json({ competitor, ads, count: ads.length });
  } catch (err) {
    next(err);
  }
};

exports.createCompetitor = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const { name, industry, website, description, positioningStatement, primaryPlatforms, brandColor, tags } = req.body;
    const count = await Competitor.countDocuments({ owner });

    const competitor = await Competitor.create({
      owner,
      name: name.trim(),
      industry: (industry || 'General').trim(),
      website: (website || '').trim(),
      description: (description || '').trim(),
      positioningStatement: (positioningStatement || '').trim(),
      primaryPlatforms: Array.isArray(primaryPlatforms) ? primaryPlatforms : [],
      brandColor: brandColor || DEFAULT_COLORS[count % DEFAULT_COLORS.length],
      tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
    });

    const rx = new RegExp(`^${escapeRegex(competitor.name)}$`, 'i');
    const linkResult = await Advertisement.updateMany(
      { owner, $or: [{ brand: rx }, { brandName: rx }] },
      { $set: { competitor: competitor._id } }
    );

    await logActivity({
      owner,
      actionType: 'competitor_created',
      title: `Added competitor profile: ${competitor.name}`,
      description: `Linked ${linkResult.modifiedCount} existing advertisement(s).`,
      relatedEntityId: competitor._id,
      relatedBrand: competitor.name,
    });

    res.status(201).json({ competitor, linkedAds: linkResult.modifiedCount });
  } catch (err) {
    next(err);
  }
};

exports.updateCompetitor = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const updates = {};
    ['name', 'industry', 'website', 'description', 'positioningStatement', 'primaryPlatforms', 'brandColor', 'tags'].forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });

    const competitor = await Competitor.findOneAndUpdate(
      { _id: req.params.id, owner },
      updates,
      { new: true, runValidators: true }
    );
    if (!competitor) return res.status(404).json({ message: 'Competitor profile not found.' });
    res.json({ competitor });
  } catch (err) {
    next(err);
  }
};

exports.deleteCompetitor = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const deleted = await Competitor.findOneAndDelete({ _id: req.params.id, owner });
    if (!deleted) return res.status(404).json({ message: 'Competitor profile not found.' });

    await Advertisement.updateMany({ owner, competitor: deleted._id }, { $set: { competitor: null } });
    res.json({ message: 'Competitor profile deleted.' });
  } catch (err) {
    next(err);
  }
};

exports.associateAds = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const { adIds } = req.body;
    const competitor = await Competitor.findOne({ _id: req.params.id, owner });
    if (!competitor) return res.status(404).json({ message: 'Competitor profile not found.' });

    if (!Array.isArray(adIds) || adIds.length === 0) {
      return res.status(400).json({ message: 'Provide an array of advertisement IDs to associate.' });
    }

    const result = await Advertisement.updateMany(
      { _id: { $in: adIds }, owner },
      { $set: { competitor: competitor._id, brand: competitor.name, brandName: competitor.name } }
    );

    res.json({
      message: `Associated ${result.modifiedCount} advertisement(s) with ${competitor.name}.`,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    next(err);
  }
};

exports.compareCompetitors = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const brandsParam = String(req.query.brands || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (brandsParam.length < 2) {
      return res.status(400).json({ message: 'Select at least 2 brands to compare.' });
    }

    const { platform = '', dateFrom = '', dateTo = '', creativeType = '' } = req.query;

    const regexFilters = brandsParam.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i'));
    const filter = {
      owner,
      $or: [{ brand: { $in: regexFilters } }, { brandName: { $in: regexFilters } }],
    };

    if (platform.trim()) filter.platform = platform.trim();
    if (creativeType.trim()) {
      filter.$and = [
        { $or: [{ creativeType: creativeType.trim() }, { creativeFormat: creativeType.trim() }] },
      ];
    }
    if (dateFrom || dateTo) {
      const dateCond = {};
      if (dateFrom) dateCond.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        dateCond.$lte = end;
      }
      filter.$and = [...(filter.$and || []), { publishedAt: dateCond }];
    }

    const [ads, competitors] = await Promise.all([
      Advertisement.find(filter).sort({ publishedAt: 1, publicationDate: 1 }).lean(),
      Competitor.find({ owner, name: { $in: regexFilters } }).lean(),
    ]);

    const colorMap = new Map(competitors.map((c) => [c.name.toLowerCase(), c.brandColor]));

    const allCategories = new Set();
    const allFormats = new Set();
    const allCtas = new Set();
    const allOffers = new Set();
    const allBenefits = new Set();
    const allTimelineMonths = new Set();
    const combinedFormats = {};

    const topKey = (obj) => {
      const entries = Object.entries(obj).sort((a, b) => b[1] - a[1]);
      return entries[0]?.[0] || 'N/A';
    };

    const brandSummaries = brandsParam.map((brandName, idx) => {
      const bAds = ads.filter((a) => (a.brand || a.brandName || '').toLowerCase() === brandName.toLowerCase());
      const messages = {};
      const formats = {};
      const ctas = {};
      const offers = {};
      const benefits = {};
      const platforms = {};
      const timeline = {};
      let headlineScoreSum = 0;
      let headlineScoreCount = 0;
      let promoAdsCount = 0;
      let discountAdsCount = 0;

      bAds.forEach((ad) => {
        const msg = ad.analysis?.messageCategory || ad.category || 'Uncategorized';
        const fmt = ad.analysis?.creativeFormatAnalysis?.format || ad.creativeType || ad.creativeFormat || 'Text-based';
        const cta = ad.analysis?.ctaAnalysis?.detectedCta || ad.callToAction || ad.cta || 'Not detected';
        const detectedOffers = ad.analysis?.offerAnalysis?.detectedOffers || [];
        const primaryOffer = ad.analysis?.offerAnalysis?.primaryOffer || '';
        const hasOffer = Boolean(
          ad.analysis?.offerAnalysis?.hasOffer ||
          detectedOffers.length > 0 ||
          (primaryOffer && !primaryOffer.toLowerCase().includes('no explicit'))
        );
        const plat = ad.platform || 'Other';

        messages[msg] = (messages[msg] || 0) + 1;
        formats[fmt] = (formats[fmt] || 0) + 1;
        combinedFormats[fmt] = (combinedFormats[fmt] || 0) + 1;
        ctas[cta] = (ctas[cta] || 0) + 1;
        platforms[plat] = (platforms[plat] || 0) + 1;

        allCategories.add(msg);
        allFormats.add(fmt);
        allCtas.add(cta);

        if (hasOffer) {
          promoAdsCount += 1;
          if (detectedOffers.length > 0) {
            detectedOffers.forEach((o) => {
              const t = o.type || 'Promotional Offer';
              offers[t] = (offers[t] || 0) + 1;
              allOffers.add(t);
              if (/discount|percent|sale/i.test(t)) discountAdsCount += 1;
            });
          } else {
            offers[primaryOffer] = (offers[primaryOffer] || 0) + 1;
            allOffers.add(primaryOffer);
          }
        }

        (ad.analysis?.productBenefits || []).forEach((b) => {
          if (b?.benefit) {
            benefits[b.benefit] = (benefits[b.benefit] || 0) + 1;
            allBenefits.add(b.benefit);
          }
        });

        const dt = new Date(ad.publishedAt || ad.publicationDate || ad.createdAt);
        const monthKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        timeline[monthKey] = (timeline[monthKey] || 0) + 1;
        allTimelineMonths.add(monthKey);

        if (ad.analysis?.headlineAnalysis?.clarityScore) {
          headlineScoreSum += ad.analysis.headlineAnalysis.clarityScore;
          headlineScoreCount += 1;
        }
      });

      const profile = competitors.find((c) => c.name.toLowerCase() === brandName.toLowerCase());

      return {
        brandName,
        color: colorMap.get(brandName.toLowerCase()) || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        positioningStatement: profile?.positioningStatement || '',
        industry: profile?.industry || 'General',
        totalAds: bAds.length,
        analyzedAds: bAds.filter((a) => a.isAnalyzed).length,
        promoAdsCount,
        discountAdsCount,
        promotionalShare: bAds.length ? Math.round((promoAdsCount / bAds.length) * 1000) / 10 : 0,
        avgHeadlineScore: headlineScoreCount ? Math.round((headlineScoreSum / headlineScoreCount) * 10) / 10 : 0,
        dominantMessage: topKey(messages),
        dominantFormat: topKey(formats),
        dominantCta: topKey(ctas),
        dominantBenefit: topKey(benefits),
        messages,
        formats,
        ctas,
        offers,
        benefits,
        platforms,
        timeline,
      };
    });

    const comparativeInsights = buildComparativeInsights(brandSummaries);

    res.json({
      brands: brandSummaries,
      combinedFormats,
      comparativeInsights,
      dimensions: {
        categories: Array.from(allCategories).sort(),
        formats: Array.from(allFormats).sort(),
        ctas: Array.from(allCtas).sort(),
        offers: Array.from(allOffers).sort(),
        benefits: Array.from(allBenefits).sort(),
        timeline: Array.from(allTimelineMonths).sort(),
      },
      totalMatchedAds: ads.length,
      appliedFilters: { platform, dateFrom, dateTo, creativeType },
      dataLabel: 'Measured Data (calculated strictly from stored MongoDB advertisements)',
    });
  } catch (err) {
    next(err);
  }
};
