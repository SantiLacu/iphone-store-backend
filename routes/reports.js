const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const managerOnly = require('../middleware/managerOnly');
const ReportController = require('../controllers/ReportController');

router.use(auth);

router.get('/net-profit', managerOnly, ReportController.getNetProfit);
router.get('/gross-profit', managerOnly, ReportController.getGrossProfit);
router.get('/daily-expenses', ReportController.getDailyExpenses);
router.get('/export', managerOnly, ReportController.exportReport);
router.get('/export-sales-history', managerOnly, ReportController.exportSalesHistory);

module.exports = router;
