const mongoose = require('mongoose');

const analysisActivitySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actionType: {
      type: String,
      enum: ['ad_added', 'ad_imported', 'ad_analyzed', 'batch_analyzed', 'competitor_created', 'report_generated', 'project_created'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    relatedEntityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    relatedBrand: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AnalysisActivity', analysisActivitySchema);
