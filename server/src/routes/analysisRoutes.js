const express = require('express');
const { protect } = require('../middleware/auth');
const analysisController = require('../controllers/analysisController');

const router = express.Router();
router.use(protect);

router.get('/status', analysisController.getEngineStatus);
router.post('/preview', analysisController.analyzePreviewText);
router.post('/batch', analysisController.analyzeBatch);
router.get('/:id/status', analysisController.getAdAnalysisStatus);
router.post('/:id', analysisController.analyzeSingleAd);

module.exports = router;
