const mongoose = require('mongoose');

const analysisSubSchema = new mongoose.Schema(
  {
    engine: { type: String, default: '' },
    method: { type: String, default: '' },
    headlineAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
    copyAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
    ctaAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
    offerAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
    productBenefits: { type: [mongoose.Schema.Types.Mixed], default: [] },
    targetAudienceIndicators: { type: [mongoose.Schema.Types.Mixed], default: [] },
    audienceDisclaimer: { type: String, default: '' },
    creativeFormatAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
    messageCategory: { type: String, default: '' },
    categoryConfidence: { type: Number, default: 0 },
    categoryProbabilities: { type: [mongoose.Schema.Types.Mixed], default: [] },
    topContributingTerms: { type: [String], default: [] },
    sentiment: { type: mongoose.Schema.Types.Mixed, default: null },
    keywords: { type: [String], default: [] },
    summary: { type: mongoose.Schema.Types.Mixed, default: null },
    interpretation: { type: String, default: '' },
    provenance: { type: mongoose.Schema.Types.Mixed, default: null },
    dataLabel: { type: String, default: 'Model Prediction (Automated Python NLP)' },
    analyzedAt: { type: Date, default: null },
  },
  { _id: false }
);

const advertisementSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    competitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Competitor', default: null, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },

    // Canonical Advertisement Collection fields
    brand: { type: String, required: [true, 'Brand name is required'], trim: true, maxlength: 140, index: true },
    headline: { type: String, required: [true, 'Advertisement headline is required'], trim: true, maxlength: 300 },
    description: { type: String, default: '', trim: true, maxlength: 1500 },
    adCopy: { type: String, default: '', trim: true, maxlength: 5000 },
    platform: { type: String, required: [true, 'Platform is required'], trim: true, index: true },
    creativeType: { type: String, default: '', trim: true },
    callToAction: { type: String, default: '', trim: true, maxlength: 120 },
    productCategory: { type: String, default: 'General', trim: true, index: true },
    destinationUrl: { type: String, default: '', trim: true },
    sourceAdUrl: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '', trim: true },
    publishedAt: { type: Date, default: null, index: true },
    collectedAt: { type: Date, default: Date.now, index: true },
    source: {
      type: String,
      enum: ['manual', 'csv', 'url_import', 'api', 'manual_url', 'public_api', 'sample_seed'],
      default: 'manual',
      index: true,
    },
    analysisStatus: {
      type: String,
      enum: ['pending', 'analyzed', 'failed'],
      default: 'pending',
      index: true,
    },
    externalId: { type: String, default: '', trim: true },
    integrationProvider: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },

    // Synchronized legacy/cross-module fields used by Dashboard, Library, Insights, Competitors, Reports
    brandName: { type: String, trim: true, index: true },
    creativeFormat: { type: String, default: '', trim: true },
    cta: { type: String, default: '', trim: true },
    category: { type: String, default: 'Uncategorized', trim: true, index: true },
    publicationDate: { type: Date, default: null, index: true },
    sourceType: { type: String, default: 'manual' },
    isAnalyzed: { type: Boolean, default: false, index: true },

    analysis: { type: analysisSubSchema, default: () => ({}) },
  },
  { timestamps: true }
);

// Keep canonical fields and cross-module alias fields synchronized in both directions
advertisementSchema.pre('validate', function syncAliases(next) {
  if (!this.brand && this.brandName) this.brand = this.brandName;
  if (this.brand) this.brandName = this.brand;

  if (!this.creativeType && this.creativeFormat) this.creativeType = this.creativeFormat;
  if (!this.creativeType) this.creativeType = 'Static Image';
  this.creativeFormat = this.creativeType;

  if (!this.callToAction && this.cta) this.callToAction = this.cta;
  if (this.callToAction !== undefined) this.cta = this.callToAction;

  if (!this.category || this.category === 'Uncategorized') {
    if (this.analysis?.messageCategory) {
      this.category = this.analysis.messageCategory;
    } else if (this.productCategory && this.productCategory !== 'General') {
      this.category = this.productCategory;
    }
  }

  if (!this.publishedAt && this.publicationDate) this.publishedAt = this.publicationDate;
  if (!this.publishedAt) this.publishedAt = new Date();
  this.publicationDate = this.publishedAt;

  if (!this.collectedAt) this.collectedAt = new Date();

  if (this.source === 'manual' && this.sourceType && this.sourceType !== 'manual') {
    const map = { csv: 'csv', public_api: 'api', manual_url: 'url_import', sample_seed: 'sample_seed' };
    this.source = map[this.sourceType] || this.source;
  }
  this.sourceType = this.source;

  if (this.isAnalyzed && this.analysisStatus === 'pending') {
    this.analysisStatus = 'analyzed';
  } else if (this.analysisStatus === 'analyzed') {
    this.isAnalyzed = true;
  } else if (this.analysisStatus === 'pending' || this.analysisStatus === 'failed') {
    this.isAnalyzed = false;
  }

  next();
});

advertisementSchema.index({
  brand: 'text',
  headline: 'text',
  description: 'text',
  adCopy: 'text',
  callToAction: 'text',
  productCategory: 'text',
  category: 'text',
});

module.exports = mongoose.model('Advertisement', advertisementSchema);
