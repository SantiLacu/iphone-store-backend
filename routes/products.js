const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ProductController = require('../controllers/ProductController');

router.use(auth);

router.post('/', ProductController.create);
router.get('/', ProductController.list);
router.get('/:id', ProductController.getById);
router.put('/:id', ProductController.update);
router.delete('/:id', ProductController.delete);

module.exports = router;
