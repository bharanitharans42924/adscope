const mongoose = require('mongoose');

const competitorSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    industry: { type: String, trim: true, default: 'General' },
    website: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    positioningStatement: { type: String, trim: true, default: '' },
    primaryPlatforms: [{ type: String, trim: true }],
    brandColor: { type: String, default: '#2563EB' },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

competitorSchema.index({ owner: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Competitor', competitorSchema);
