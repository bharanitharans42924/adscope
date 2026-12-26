const express = require('express');
const { protect } = require('../middleware/auth');
const insightsController = require('../controllers/insightsController');

const router = express.Router();
router.use(protect);

router.get('/', insightsController.getInsights);

module.exports = router;
