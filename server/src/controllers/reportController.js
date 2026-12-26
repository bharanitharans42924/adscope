const Report = require('../models/Report');
const Advertisement = require('../models/Advertisement');
const analysisClient = require('../services/analysisClient');
const { streamReportPdf } = require('../services/pdfService');
const { computeFallbackMeasuredData } = require('./insightsController');
const { logActivity } = require('../utils/activityLogger');

exports.listReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .select('-snapshot.sampleAds')
      .lean();
    res.json({ reports });
  } catch (err) {
    next(err);
  }
};

exports.createReport = async (req, res, next) => {
  try {
    const owner = req.user._id;
    const { title, reportType, brands = [], dateFrom = null, dateTo = null, notes = '' } = req.body;

    const filter = { owner };
    const cleanBrands = Array.isArray(brands) ? brands.map((b) => String(b).trim()).filter(Boolean) : [];
    if (cleanBrands.length > 0) {
      filter.brandName = {
        $in: cleanBrands.map((b) => new RegExp(`^${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')),
      };
    }
    if (dateFrom || dateTo) {
      filter.publicationDate = {};
      if (dateFrom) filter.publicationDate.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.publicationDate.$lte = end;
      }
    }

    const ads = await Advertisement.find(filter).sort({ publicationDate: -1 }).lean();
    if (ads.length === 0) {
      return res.status(400).json({ message: 'No advertisements match the selected report filters.' });
    }

    let measuredData;
    let interpretations = [];
    let engineUsed = 'python-nlp';
    try {
      const result = await analysisClient.generateInsights(ads);
      measuredData = result.measuredData;
      interpretations = result.aiInterpretations || [];
    } catch {
      measuredData = computeFallbackMeasuredData(ads);
      engineUsed = 'mongodb-only';
    }

    const summaryStats = {
      totalAds: measuredData.totalAds,
      uniqueBrands: measuredData.uniqueBrands,
      topPlatform: measuredData.platforms?.[0]?.platform || 'N/A',
      topCategory: measuredData.messageCategories?.[0]?.category || 'N/A',
      topFormat: measuredData.creativeFormats?.[0]?.format || 'N/A',
      engineUsed,
    };

    const report = await Report.create({
      owner,
      title: title.trim(),
      reportType,
      brands: cleanBrands.length > 0 ? cleanBrands : measuredData.brandProfiles?.map((b) => b.brandName) || [],
      dateRange: { from: dateFrom ? new Date(dateFrom) : null, to: dateTo ? new Date(dateTo) : null },
      adCount: ads.length,
      summaryStats,
      interpretations,
      notes: (notes || '').trim(),
      snapshot: {
        measuredData,
        sampleAds: ads.slice(0, 15).map((a) => ({
          brandName: a.brandName,
          platform: a.platform,
          headline: a.headline,
          cta: a.cta,
          creativeFormat: a.creativeFormat,
          category: a.category,
          analysis: { messageCategory: a.analysis?.messageCategory || '' },
        })),
      },
    });

    await logActivity({
      owner,
      actionType: 'report_generated',
      title: `Generated report: ${report.title}`,
      description: `${report.reportType.replace('_', ' ')} covering ${report.adCount} ads.`,
      relatedEntityId: report._id,
    });

    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
};

exports.downloadReportPdf = async (req, res, next) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, owner: req.user._id }).lean();
    if (!report) return res.status(404).json({ message: 'Report not found.' });
    streamReportPdf(res, report, req.user);
  } catch (err) {
    next(err);
  }
};

exports.deleteReport = async (req, res, next) => {
  try {
    const deleted = await Report.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Report not found.' });
    res.json({ message: 'Report deleted.' });
  } catch (err) {
    next(err);
  }
};
