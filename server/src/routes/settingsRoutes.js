const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const settingsController = require('../controllers/settingsController');

const router = express.Router();
router.use(protect);

router.put(
  '/profile',
  [body('name').trim().notEmpty().withMessage('Full name is required.'), handleValidation],
  settingsController.updateProfile
);

router.put(
  '/password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters long.'),
    handleValidation,
  ],
  settingsController.changePassword
);

router.put('/preferences', settingsController.updatePreferences);

module.exports = router;
