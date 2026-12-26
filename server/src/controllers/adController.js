const fs = require('fs');
const path = require('path');
const Advertisement = require('../models/Advertisement');
const Competitor = require('../models/Competitor');
const analysisClient = require('../services/analysisClient');
const { validateCsvBuffer } = require('../utils/csvParser');
const { fetchPublicAdUrlMetadata } = require('../services/urlMetadataService');
const { listProviders, getProvider } = require('../services/integrations/providerRegistry');
const { logActivity } = require('../utils/activityLogger');
const { uploadsDir } = require('../middleware/upload');

async function resolveCompetitorId(owner, brandName, providedId) {
  if (providedId) return providedId;
  if (!brandName) return null;
  const escaped = brandName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const comp = await Competitor.findOne({ owner, name: { $regex: `^${escaped}$`, $options: 'i' } }).select('_id');
  return comp?._id || null;
}

async function tryAutoAnalyze(adDoc) {
  try {
    const result = await analysisClient.analyzeAd({
      brandName: adDoc.brand || adDoc.brandName,
      platform: adDoc.platform,
      headline: adDoc.headline,
      adCopy: [adDoc.description, adDoc.adCopy].filter(Boolean).join(' '),
      cta: adDoc.callToAction || adDoc.cta,
      creativeFormat: adDoc.creativeType || adDoc.creativeFormat,
      imageUrl: adDoc.imageUrl,
    });
    adDoc.analysis = { ...result, analyzedAt: new Date() };
    adDoc.isAnalyzed = true;
    adDoc.analysisStatus = 'analyzed';
    if (!adDoc.category || adDoc.category === 'Uncategorized') {
      adDoc.category = result.messageCategory;
    }
    await adDoc.save();
    return true;
  } catch {
    adDoc.analysisStatus = 'pending';
    return false;
  }
}

function normalizeIncomingAd(body = {}) {
  const brand = String(body.brand ?? body.brandName ?? '').trim();
  const creativeType = String(body.creativeType ?? body.creativeFormat ?? 'Static Image').trim();
  const callToAction = String(body.callToAction ?? body.cta ?? '').trim();
  const productCategory = String(body.productCategory ?? body.category ?? 'General').trim();
  const publishedRaw = body.publishedAt ?? body.publicationDate;
  const publishedDate = publishedRaw ? new Date(publishedRaw) : new Date();
  const source = String(body.source ?? body.sourceType ?? 'manual').trim();

  return {
    brand,
    brandName: brand,
    headline: String(body.headline ?? '').trim(),
    description: String(body.description ?? '').trim(),
    adCopy: String(body.adCopy ?? '').trim(),
    platform: String(body.platform ?? 'Meta (Facebook)').trim(),
    creativeType,
    creativeFormat: creativeType,
    callToAction,
    cta: callToAction,
    productCategory: productCategory === 'Uncategorized' ? 'General' : productCategory,
    category: body.category || (productCategory !== 'General' ? productCategory : 'Uncategorized'),
    destinationUrl: String(body.destinationUrl ?? '').trim(),
    sourceAdUrl: String(body.sourceAdUrl ?? '').trim(),
    imageUrl: String(body.imageUrl ?? '').trim(),
    publishedAt: Number.isNaN(publishedDate.getTime()) ? new Date() : publishedDate,
    publicationDate: Number.isNaN(publishedDate.getTime()) ? new Date() : publishedDate,
    collectedAt: new Date(),
    source: ['manual', 'csv', 'url_import', 'api', 'manual_url', 'public_api', 'sample_seed'].includes(source)
      ? source
      : 'manual',
    notes: String(body.notes ?? '').trim(),
    integrationProvider: String(body.integrationProvider ?? '').trim(),
    externalId: String(body.externalId ?? '').trim(),
    analysisStatus: 'pending',
  };
}

exports.listAds = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const {
      search = '',
      brand = '',
      platform = '',
      category = '',
      format = '',
      source = '',
      analyzed = '',
      dateFrom = '',
      dateTo = '',
      sort = 'newest',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { owner };
    if (search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { brand: rx },
        { brandName: rx },
        { headline: rx },
        { description: rx },
        { adCopy: rx },
        { callToAction: rx },
        { productCategory: rx },
        { category: rx },
      ];
    }
    if (brand.trim()) filter.$and = [...(filter.$and || []), { $or: [{ brand: brand.trim() }, { brandName: brand.trim() }] }];
    if (platform.trim()) filter.platform = platform.trim();
    if (category.trim()) {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { productCategory: category.trim() },
            { category: category.trim() },
            { 'analysis.messageCategory': category.trim() },
          ],
        },
      ];
    }
    if (format.trim()) {
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ creativeType: format.trim() }, { creativeFormat: format.trim() }] },
      ];
    }
    if (source.trim()) filter.source = source.trim();
    if (analyzed === 'true') filter.isAnalyzed = true;
    if (analyzed === 'false') filter.isAnalyzed = false;

    if (dateFrom || dateTo) {
      filter.publicationDate = {};
      if (dateFrom) filter.publicationDate.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.publicationDate.$lte = end;
      }
    }

    const sortMap = {
      newest: { publicationDate: -1, createdAt: -1 },
      oldest: { publicationDate: 1, createdAt: 1 },
      brand_asc: { brandName: 1, publicationDate: -1 },
      brand_desc: { brandName: -1, publicationDate: -1 },
      headline_asc: { headline: 1 },
      recently_added: { createdAt: -1 },
    };

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [ads, total, brands, platforms, categories, formats] = await Promise.all([
      Advertisement.find(filter).sort(sortMap[sort] || sortMap.newest).skip(skip).limit(limitNum).lean(),
      Advertisement.countDocuments(filter),
      Advertisement.distinct('brandName', { owner }),
      Advertisement.distinct('platform', { owner }),
      Advertisement.distinct('category', { owner }),
      Advertisement.distinct('creativeFormat', { owner }),
    ]);

    res.json({
      ads,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      facets: {
        brands: brands.filter(Boolean).sort(),
        platforms: platforms.filter(Boolean).sort(),
        categories: categories.filter(Boolean).sort(),
        formats: formats.filter(Boolean).sort(),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getAd = async (req, res, next) => {
  try {
    const ad = await Advertisement.findOne({ _id: req.params.id, owner: req.user._id }).lean();
    if (!ad) return res.status(404).json({ message: 'Advertisement not found.' });
    res.json({ ad });
  } catch (err) {
    next(err);
  }
};

exports.createAd = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const normalized = normalizeIncomingAd(req.body);
    if (!normalized.brand || !normalized.headline) {
      return res.status(400).json({ message: 'Brand name and headline are required.' });
    }

    const uploadedImage = req.file ? `/uploads/${req.file.filename}` : '';
    const competitorId = await resolveCompetitorId(owner, normalized.brand, req.body.competitor);

    const ad = await Advertisement.create({
      ...normalized,
      owner,
      competitor: competitorId,
      imageUrl: uploadedImage || normalized.imageUrl,
    });

    const shouldAnalyze =
      req.body.autoAnalyze === 'true' ||
      req.body.autoAnalyze === true ||
      (req.body.autoAnalyze === undefined && req.user.preferences?.autoAnalyzeOnImport);

    let analyzed = false;
    if (shouldAnalyze) {
      analyzed = await tryAutoAnalyze(ad);
    }

    await logActivity({
      owner,
      actionType: 'ad_added',
      title: `Collected ad from ${ad.brand}`,
      description: `${ad.headline.slice(0, 70)} (${ad.platform} · ${ad.source})${analyzed ? ' · Auto-analyzed' : ''}`,
      relatedEntityId: ad._id,
      relatedBrand: ad.brand,
    });

    res.status(201).json({ ad, analyzed });
  } catch (err) {
    next(err);
  }
};

exports.updateAd = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const ad = await Advertisement.findOne({ _id: req.params.id, owner });
    if (!ad) return res.status(404).json({ message: 'Advertisement not found.' });

    const fieldMap = [
      ['brand', 'brandName'],
      ['creativeType', 'creativeFormat'],
      ['callToAction', 'cta'],
      ['productCategory', 'productCategory'],
      ['category', 'category'],
      ['headline', 'headline'],
      ['description', 'description'],
      ['adCopy', 'adCopy'],
      ['platform', 'platform'],
      ['destinationUrl', 'destinationUrl'],
      ['sourceAdUrl', 'sourceAdUrl'],
      ['imageUrl', 'imageUrl'],
      ['notes', 'notes'],
    ];

    fieldMap.forEach(([canonical, alias]) => {
      if (req.body[canonical] !== undefined) {
        ad[canonical] = req.body[canonical];
        if (canonical !== alias && alias !== 'productCategory' && alias !== 'category') {
          ad[alias] = req.body[canonical];
        }
      } else if (req.body[alias] !== undefined) {
        ad[canonical] = req.body[alias];
      }
    });

    if (req.body.publishedAt !== undefined || req.body.publicationDate !== undefined) {
      const dt = new Date(req.body.publishedAt || req.body.publicationDate);
      if (!Number.isNaN(dt.getTime())) {
        ad.publishedAt = dt;
        ad.publicationDate = dt;
      }
    }

    if (req.file) {
      ad.imageUrl = `/uploads/${req.file.filename}`;
    }

    if (req.body.brand || req.body.brandName) {
      ad.competitor = await resolveCompetitorId(owner, ad.brand, req.body.competitor);
    }

    await ad.save();
    res.json({ ad });
  } catch (err) {
    next(err);
  }
};

exports.deleteAd = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const deleted = await Advertisement.findOneAndDelete({ _id: req.params.id, owner });
    if (!deleted) return res.status(404).json({ message: 'Advertisement not found.' });

    if (deleted.imageUrl && deleted.imageUrl.startsWith('/uploads/')) {
      const target = path.join(uploadsDir, path.basename(deleted.imageUrl));
      if (fs.existsSync(target)) {
        fs.unlink(target, () => {});
      }
    }

    res.json({ message: 'Advertisement deleted.' });
  } catch (err) {
    next(err);
  }
};

/**
 * Step 1 of CSV Import: Upload & validate CSV file without writing to MongoDB.
 */
exports.validateCsv = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a .csv file to validate.' });
    }
    const result = validateCsvBuffer(req.file.buffer);
    res.json({
      fileName: req.file.originalname,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Step 2 of CSV Import: Import validated rows (supports JSON batch chunks for real progress tracking)
 * OR direct multipart CSV upload.
 */
exports.importCsv = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const autoAnalyze = req.body.autoAnalyze === 'true' || req.body.autoAnalyze === true;

    let rowsToInsert = [];
    let failedRows = [];

    if (req.file) {
      const validation = validateCsvBuffer(req.file.buffer);
      rowsToInsert = validation.validRows;
      failedRows = validation.invalidRows.map((r) => ({
        rowNumber: r.rowNumber,
        brand: r.brand,
        headline: r.headline,
        reason: r.errors.join('; '),
      }));
    } else if (Array.isArray(req.body.rows)) {
      req.body.rows.forEach((row, i) => {
        const norm = normalizeIncomingAd({ ...row, source: 'csv' });
        if (!norm.brand || !norm.headline || !norm.platform) {
          failedRows.push({
            rowNumber: row.rowNumber || i + 1,
            brand: norm.brand,
            headline: norm.headline,
            reason: 'Missing required brand, headline, or platform.',
          });
        } else {
          rowsToInsert.push(norm);
        }
      });
    } else {
      return res.status(400).json({ message: 'Provide either a CSV file or a validated rows array.' });
    }

    if (rowsToInsert.length === 0) {
      return res.status(400).json({
        message: 'No valid advertisement rows available to import.',
        importedCount: 0,
        failedCount: failedRows.length,
        failedRows,
      });
    }

    const inserted = [];
    for (const row of rowsToInsert) {
      try {
        const competitorId = await resolveCompetitorId(owner, row.brand);
        const doc = await Advertisement.create({
          ...normalizeIncomingAd({ ...row, source: 'csv' }),
          owner,
          competitor: competitorId,
        });
        inserted.push(doc);
      } catch (err) {
        failedRows.push({
          rowNumber: row.rowNumber || '—',
          brand: row.brand,
          headline: row.headline,
          reason: err.message,
        });
      }
    }

    let analyzedCount = 0;
    if (autoAnalyze && inserted.length > 0) {
      try {
        const batchRes = await analysisClient.analyzeBatch(
          inserted.map((d) => ({
            id: String(d._id),
            brandName: d.brand,
            platform: d.platform,
            headline: d.headline,
            adCopy: [d.description, d.adCopy].filter(Boolean).join(' '),
            cta: d.callToAction,
            creativeFormat: d.creativeType,
            imageUrl: d.imageUrl,
          }))
        );
        for (const item of batchRes.results || []) {
          const original = inserted.find((d) => String(d._id) === item.id);
          const update = {
            isAnalyzed: true,
            analysisStatus: 'analyzed',
            analysis: { ...item.analysis, analyzedAt: new Date() },
          };
          if (original && (!original.category || original.category === 'Uncategorized')) {
            update.category = item.analysis.messageCategory;
          }
          await Advertisement.findByIdAndUpdate(item.id, { $set: update });
          analyzedCount += 1;
        }
      } catch {
        // Leave analysisStatus as 'pending' if Python NLP engine is offline
      }
    }

    if (req.body.skipActivityLog !== true) {
      await logActivity({
        owner,
        actionType: 'ad_imported',
        title: `Imported ${inserted.length} ad(s) via CSV`,
        description: `${analyzedCount} analyzed · ${failedRows.length} failed`,
        metadata: { importedCount: inserted.length, failedCount: failedRows.length },
      });
    }

    res.status(201).json({
      importedCount: inserted.length,
      failedCount: failedRows.length,
      analyzedCount,
      failedRows,
      warnings: failedRows.map((f) => `Row ${f.rowNumber}: ${f.reason}`),
      message: `Imported ${inserted.length} advertisement(s)${failedRows.length ? `, ${failedRows.length} failed` : ''}${analyzedCount ? `, ${analyzedCount} NLP-analyzed` : ''}.`,
    });
  } catch (err) {
    next(err);
  }
};

exports.downloadCsvTemplate = (_req, res) => {
  const header = 'brand,headline,description,adCopy,platform,creativeType,callToAction,productCategory,destinationUrl,publishedAt';
  const row1 = 'AcmeCloud,"Cut Cloud Bills by 40% in Minutes","Automated FinOps savings platform","Trusted by 12,000 teams with SOC 2 security. Start your 14-day free trial today.",LinkedIn,"Static Image","Start Free Trial","Cloud SaaS","https://example.com/trial",2026-11-20';
  const row2 = 'LuminaFit,"Flash Sale: 30% Off Smart Trackers","Limited weekend hardware promotion","Upgrade your workouts with 7-day battery life and free shipping. Use code FIT30.",Instagram,Carousel,"Shop Now","Wearables & Fitness","https://example.com/sale",2026-11-25';
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="adscope-import-template.csv"');
  res.send(`${header}\n${row1}\n${row2}\n`);
};

/**
 * Permitted public URL metadata reader.
 * Politely checks robots.txt & refuses auth/anti-bot gates without bypassing them.
 */
exports.previewUrlImport = async (req, res, next) => {
  try {
    const { url } = req.body;
    if (!url || !String(url).trim()) {
      return res.status(400).json({ message: 'Please enter a publicly accessible URL.' });
    }
    const result = await fetchPublicAdUrlMetadata(url);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

/**
 * Extensible API Integration Registry endpoints.
 */
exports.listIntegrations = async (_req, res) => {
  res.json({ providers: listProviders() });
};

exports.previewIntegrationImport = async (req, res, next) => {
  try {
    const providerId = req.params.providerId || req.body.provider;
    const provider = getProvider(providerId);
    if (!provider) {
      return res.status(404).json({ message: `Unknown integration provider: "${providerId}".` });
    }
    const ads = await provider.fetchAds(req.body || {});
    res.json({
      provider: provider.getMetadata(),
      count: ads.length,
      ads,
    });
  } catch (err) {
    next(err);
  }
};

exports.importFromIntegration = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const providerId = req.params.providerId || req.body.provider || 'json_feed';
    const provider = getProvider(providerId);
    if (!provider) {
      return res.status(404).json({ message: `Unknown integration provider: "${providerId}".` });
    }

    const autoAnalyze = req.body.autoAnalyze !== false && req.body.autoAnalyze !== 'false';
    const fetched = Array.isArray(req.body.ads) && req.body.ads.length > 0
      ? req.body.ads.map((a) => provider.normalizeAd(a))
      : await provider.fetchAds(req.body || {});

    if (fetched.length === 0) {
      return res.json({ importedCount: 0, analyzedCount: 0, message: 'No advertisements returned by the provider.' });
    }

    const inserted = [];
    for (const item of fetched) {
      const competitorId = await resolveCompetitorId(owner, item.brand);
      const doc = await Advertisement.create({
        ...normalizeIncomingAd({ ...item, source: 'api', integrationProvider: provider.id }),
        owner,
        competitor: competitorId,
      });
      inserted.push(doc);
    }

    let analyzedCount = 0;
    if (autoAnalyze) {
      for (const doc of inserted) {
        if (await tryAutoAnalyze(doc)) analyzedCount += 1;
      }
    }

    await logActivity({
      owner,
      actionType: 'ad_imported',
      title: `Imported ${inserted.length} ad(s) from ${provider.name}`,
      description: `${analyzedCount} auto-analyzed`,
      metadata: { provider: provider.id, count: inserted.length },
    });

    res.status(201).json({
      importedCount: inserted.length,
      analyzedCount,
      message: `Successfully imported ${inserted.length} advertisement(s) from ${provider.name}.`,
    });
  } catch (err) {
    next(err);
  }
};

// Backwards-compatible alias
exports.importFromPublicApi = exports.importFromIntegration;
