const express = require('express');
const router = express.Router();
const { getRouteForEmergency, getTrafficSignals, getAiPrediction, overrideSignal, analyzeCctvFrame, registerTrafficSignal, seedCitySignals } = require('../controllers/trafficController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/emergency-route', protect, getRouteForEmergency);
router.get('/signals', protect, getTrafficSignals);
router.post('/signals', protect, registerTrafficSignal);
router.post('/seed-city', protect, seedCitySignals);
router.put('/signals/:id/override', protect, overrideSignal);
router.post('/analyze-frame', protect, analyzeCctvFrame);
router.get('/prediction', protect, getAiPrediction);

module.exports = router;
