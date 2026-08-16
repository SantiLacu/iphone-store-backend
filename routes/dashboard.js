const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const DashboardController = require('../controllers/DashboardController');

router.get('/today', auth, DashboardController.getTodaySummary);
router.get('/updates', auth, DashboardController.streamUpdates);

module.exports = router;
