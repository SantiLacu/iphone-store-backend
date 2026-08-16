const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const InventoryController = require('../controllers/InventoryController');

router.use(auth);

router.post('/movement', InventoryController.recordMovement);
router.get('/low-stock', InventoryController.getLowStock);

module.exports = router;
