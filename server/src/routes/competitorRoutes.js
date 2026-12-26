const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const competitorController = require('../controllers/competitorController');

const router = express.Router();
router.use(protect);

router.get('/', competitorController.listCompetitors);
router.get('/compare', competitorController.compareCompetitors);
router.get('/:id/ads', competitorController.getCompetitorAds);
router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Brand name is required.'), handleValidation],
  competitorController.createCompetitor
);
router.put('/:id', competitorController.updateCompetitor);
router.delete('/:id', competitorController.deleteCompetitor);
router.post('/:id/associate', competitorController.associateAds);

module.exports = router;
