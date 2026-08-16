const Product = require('../models/Product');
const InventoryMovement = require('../models/InventoryMovement');

const InventoryService = {
  // Record inventory movement with atomic stock update
  recordMovement: async (productId, quantity, type, referenceId) => {
    // Validate quantity
    if (typeof quantity !== 'number' || isNaN(quantity) || quantity === 0) {
      throw new Error('La cantidad debe ser un número distinto de cero');
    }

    // Validate movement type
    const validTypes = ['PURCHASE', 'SALE', 'ADJUSTMENT', 'RETURN', 'TRANSFER'];
    if (!validTypes.includes(type.toUpperCase())) {
      throw new Error('Tipo de movimiento inválido. Debe ser uno de: ' + validTypes.join(', '));
    }

    // Get current product
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Producto no encontrado');
    }

    // Calculate new stock quantity based on movement type
    let newStockQuantity = product.stock_quantity;
    const movementSign = type.toUpperCase() === 'SALE' || type.toUpperCase() === 'RETURN' ? -1 : 1;

    newStockQuantity += Math.abs(quantity) * movementSign;

    if (newStockQuantity < 0) {
      throw new Error('Stock insuficiente para este movimiento');
    }

    // Start transaction-like behavior by first updating stock
    const updatedProduct = await Product.updateStock(productId, Math.abs(quantity) * movementSign);

    // Create inventory movement record
    const movementData = {
      product_id: productId,
      movement_type: type.toUpperCase(),
      quantity: Math.abs(quantity),
      reference_id: referenceId
    };

    const movement = await InventoryMovement.create(movementData);

    return {
      product: updatedProduct,
      movement
    };
  },

  // Check for low stock products
  checkLowStock: async (threshold = 1) => {
    const allProducts = await Product.findAll();

    return allProducts.filter(p => p.stock_quantity <= Math.max(p.reorder_point, threshold));
  },

  // Get inventory summary
  getSummary: async () => {
    const allProducts = await Product.findAll();

    const summary = {
      totalProducts: allProducts.length,
      totalStockValue: 0,
      lowStockCount: 0,
      categories: {}
    };

    allProducts.forEach(product => {
      summary.totalStockValue += product.price * product.stock_quantity;

      if (product.stock_quantity <= product.reorder_point) {
        summary.lowStockCount++;
      }

      if (!summary.categories[product.category]) {
        summary.categories[product.category] = 0;
      }

      summary.categories[product.category] += product.stock_quantity;
    });

    return summary;
  },

  // Adjust stock directly (for manual adjustments)
  adjustStock: async (productId, quantity, reason = 'Adjustment') => {
    if (typeof quantity !== 'number' || isNaN(quantity)) {
      throw new Error('La cantidad debe ser un número');
    }

    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Producto no encontrado');
    }

    const newStockQuantity = product.stock_quantity + quantity;
    if (newStockQuantity < 0) {
      throw new Error('El stock no puede ser negativo');
    }

    const updatedProduct = await Product.updateStock(productId, quantity);

    const movementData = {
      product_id: productId,
      movement_type: 'ADJUSTMENT',
      quantity: Math.abs(quantity),
      reference_id: reason
    };

    const movement = await InventoryMovement.create(movementData);

    return {
      product: updatedProduct,
      movement
    };
  }
};

module.exports = InventoryService;
