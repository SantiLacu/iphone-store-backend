const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const SaleController = require('../controllers/SaleController');

router.use(auth);

router.post('/', SaleController.create);
router.get('/', SaleController.list);
router.get('/:id', SaleController.getById);

module.exports = router;
