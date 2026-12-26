const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['researcher', 'analyst', 'admin'],
      default: 'researcher',
    },
    organization: {
      type: String,
      trim: true,
      default: '',
    },
    jobTitle: {
      type: String,
      trim: true,
      default: 'Marketing Researcher',
    },
    preferences: {
      defaultPlatform: { type: String, default: 'Meta (Facebook)' },
      autoAnalyzeOnImport: { type: Boolean, default: true },
      itemsPerPage: { type: Number, default: 12, min: 5, max: 100 },
      reportAuthorTitle: { type: String, default: 'AdScope Research Analyst' },
      compactTables: { type: Boolean, default: false },
      includeAiDisclaimer: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
