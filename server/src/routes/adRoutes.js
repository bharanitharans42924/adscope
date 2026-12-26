const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { uploadAdImage, uploadCsv } = require('../middleware/upload');
const { handleValidation } = require('../middleware/validate');
const adController = require('../controllers/adController');

const router = express.Router();

router.use(protect);

// CSV Import & Validation
router.get('/csv-template', adController.downloadCsvTemplate);
router.post('/import/csv/validate', uploadCsv.single('file'), adController.validateCsv);
router.post('/import/csv', uploadCsv.single('file'), adController.importCsv);

// Compliant URL Metadata Import
router.post('/import/url/preview', adController.previewUrlImport);

// Extensible Authorized API Integrations
router.get('/integrations', adController.listIntegrations);
router.post('/integrations/:providerId/preview', adController.previewIntegrationImport);
router.post('/integrations/:providerId/import', adController.importFromIntegration);
router.post('/import/public-api', adController.importFromPublicApi);

// Standard Advertisement CRUD
router.get('/', adController.listAds);
router.get('/:id', adController.getAd);
router.post(
  '/',
  uploadAdImage.single('image'),
  [
    body().custom((val) => {
      const brand = String(val?.brand || val?.brandName || '').trim();
      if (!brand) throw new Error('Brand name is required.');
      return true;
    }),
    body('headline').trim().notEmpty().withMessage('Advertisement headline is required.'),
    handleValidation,
  ],
  adController.createAd
);
router.put('/:id', uploadAdImage.single('image'), adController.updateAd);
router.delete('/:id', adController.deleteAd);

module.exports = router;
