const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    reportType: {
      type: String,
      enum: ['competitor_analysis', 'ad_summary', 'brand_comparison'],
      required: true,
    },
    brands: [{ type: String, trim: true }],
    dateRange: {
      from: { type: Date, default: null },
      to: { type: Date, default: null },
    },
    adCount: { type: Number, default: 0 },
    summaryStats: { type: mongoose.Schema.Types.Mixed, default: {} },
    interpretations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    notes: { type: String, default: '' },
    snapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
