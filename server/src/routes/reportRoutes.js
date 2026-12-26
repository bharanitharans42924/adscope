const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const reportController = require('../controllers/reportController');

const router = express.Router();
router.use(protect);

router.get('/', reportController.listReports);
router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Report title is required.'),
    body('reportType')
      .isIn(['competitor_analysis', 'ad_summary', 'brand_comparison'])
      .withMessage('Valid report type is required.'),
    handleValidation,
  ],
  reportController.createReport
);
router.get('/:id/pdf', reportController.downloadReportPdf);
router.delete('/:id', reportController.deleteReport);

module.exports = router;
