const User = require('../models/User');

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    organization: user.organization,
    jobTitle: user.jobTitle,
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, organization, jobTitle } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (name !== undefined) user.name = name.trim();
    if (organization !== undefined) user.organization = organization.trim();
    if (jobTitle !== undefined) user.jobTitle = jobTitle.trim();

    await user.save();
    res.json({ user: serializeUser(user), message: 'Profile updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const ok = await user.comparePassword(currentPassword);
    if (!ok) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updatePreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const allowed = [
      'defaultPlatform',
      'autoAnalyzeOnImport',
      'itemsPerPage',
      'reportAuthorTitle',
      'compactTables',
      'includeAiDisclaimer',
    ];
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) {
        user.preferences[key] = req.body[key];
      }
    });

    await user.save();
    res.json({ user: serializeUser(user), message: 'Preferences saved.' });
  } catch (err) {
    next(err);
  }
};
