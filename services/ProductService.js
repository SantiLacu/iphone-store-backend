const Product = require('../models/Product');
const SaleItem = require('../models/SaleItem');

const ProductService = {
  // Create a new product with category validation
  create: async (productData) => {
    // Validate category
    const validCategories = ['phone_new', 'phone_used', 'accessory'];
    if (!validCategories.includes(productData.category)) {
      throw new Error('Categoría inválida. Debe ser una de: ' + validCategories.join(', '));
    }

    // Validate condition
    const validConditions = ['nuevo', 'usado'];
    if (productData.condition && !validConditions.includes(productData.condition)) {
      throw new Error('Condición inválida. Debe ser una de: ' + validConditions.join(', '));
    }

    // Set default condition to 'nuevo' if not provided
    if (!productData.condition) {
      productData.condition = 'nuevo';
    }

    // Trade-in validation: if condition is "usado", require customer name and phone
    if (productData.condition === 'usado') {
      if (!productData.trade_customer_name) {
        throw new Error('El nombre del cliente es obligatorio para productos usados');
      }
      if (!productData.trade_customer_phone) {
        throw new Error('El teléfono del cliente es obligatorio para productos usados');
      }
    }

    // Validate battery_percentage if provided
    if (productData.battery_percentage !== undefined) {
      if (typeof productData.battery_percentage !== 'number' || productData.battery_percentage < 0 || productData.battery_percentage > 100) {
        throw new Error('El porcentaje de batería debe ser un número entre 0 y 100');
      }
    }

    // Validate usage_time if provided (optional text)
    if (productData.usage_time !== undefined && typeof productData.usage_time !== 'string') {
      throw new Error('El tiempo de uso debe ser un texto');
    }

    // Check if SKU already exists
    const existingProduct = await Product.findBySKU(productData.sku);
    if (existingProduct) {
      throw new Error('El SKU ya existe');
    }

    // Validate price
    if (productData.price < 0) {
      throw new Error('El precio no puede ser negativo');
    }

    // Validate cost (optional - can be 0 or null if not provided)
    if (productData.cost !== undefined && productData.cost < 0) {
      throw new Error('El costo no puede ser negativo');
    }

    // Validate stock quantities
    if (productData.stock_quantity < 0) {
      throw new Error('La cantidad en stock no puede ser negativa');
    }

    if (productData.reorder_point < 0) {
      throw new Error('El punto de reorden no puede ser negativo');
    }

    if (productData.reorder_point > productData.stock_quantity) {
      throw new Error('El punto de reorden no puede ser mayor que la cantidad en stock');
    }

    // Create product
    const product = await Product.create(productData);
    return product;
  },

  // Get product by ID
  getById: async (id) => {
    const product = await Product.findById(id);
    if (!product) {
      throw new Error('Producto no encontrado');
    }
    return product;
  },

  // List products by category
  // if `forSales` is true, excludes trade_customer_name and trade_customer_phone
  list: async (category = null, forSales = false) => {
    if (category) {
      // Validate category
      const validCategories = ['phone_new', 'phone_used', 'accessory'];
      if (!validCategories.includes(category)) {
        throw new Error('Categoría inválida. Debe ser una de: ' + validCategories.join(', '));
      }

      return await Product.findByCategory(category, !forSales);
    }

    // Return all products
    return await Product.findAll(!forSales);
  },

  // Update product
  update: async (id, updateData) => {
    // Check if product exists
    const product = await Product.findById(id);
    if (!product) {
      throw new Error('Producto no encontrado');
    }

    // Validate category if provided
    if (updateData.category) {
      const validCategories = ['phone_new', 'phone_used', 'accessory'];
      if (!validCategories.includes(updateData.category)) {
        throw new Error('Categoría inválida. Debe ser una de: ' + validCategories.join(', '));
      }
    }

    // Validate condition if provided
    if (updateData.condition) {
      const validConditions = ['nuevo', 'usado'];
      if (!validConditions.includes(updateData.condition)) {
        throw new Error('Condición inválida. Debe ser una de: ' + validConditions.join(', '));
      }
    }

    // Trade-in validation: if condition is "usado", require customer name and phone
    if (updateData.condition === 'usado') {
      if (!updateData.trade_customer_name) {
        throw new Error('El nombre del cliente es obligatorio para productos usados');
      }
      if (!updateData.trade_customer_phone) {
        throw new Error('El teléfono del cliente es obligatorio para productos usados');
      }
    }

    // Validate battery_percentage if provided
    if (updateData.battery_percentage !== undefined) {
      if (typeof updateData.battery_percentage !== 'number' || updateData.battery_percentage < 0 || updateData.battery_percentage > 100) {
        throw new Error('El porcentaje de batería debe ser un número entre 0 y 100');
      }
    }

    // Validate usage_time if provided (optional text)
    if (updateData.usage_time !== undefined && typeof updateData.usage_time !== 'string') {
      throw new Error('El tiempo de uso debe ser un texto');
    }

    // Validate other fields
    if (updateData.price !== undefined && updateData.price < 0) {
      throw new Error('El precio no puede ser negativo');
    }

    if (updateData.stock_quantity !== undefined && updateData.stock_quantity < 0) {
      throw new Error('La cantidad en stock no puede ser negativa');
    }

    if (updateData.reorder_point !== undefined && updateData.reorder_point < 0) {
      throw new Error('El punto de reorden no puede ser negativo');
    }

    if (updateData.sku !== undefined && updateData.sku !== product.sku) {
      const existingProduct = await Product.findBySKU(updateData.sku);
      if (existingProduct) {
        throw new Error('El SKU ya existe');
      }
    }

    // Update product
    return await Product.update(id, updateData);
  },

  // Delete product
  delete: async (id) => {
    // Check if product exists
    const product = await Product.findById(id);
    if (!product) {
      throw new Error('Producto no encontrado');
    }

    // Check if product has any sale items
    const saleItems = await SaleItem.findByProductId(id);
    if (saleItems && saleItems.length > 0) {
      throw new Error('No se puede eliminar un producto que es parte de ventas existentes');
    }

    return await Product.delete(id);
  },

  // Get products by stock status
  getByStockStatus: async (status) => {
    const allProducts = await Product.findAll();

    switch (status.toLowerCase()) {
      case 'low':
        return allProducts.filter(p => p.stock_quantity <= p.reorder_point);
      case 'in_stock':
        return allProducts.filter(p => p.stock_quantity > 0);
      case 'out_of_stock':
        return allProducts.filter(p => p.stock_quantity <= 0);
      case 'over_stock':
        return allProducts.filter(p => p.stock_quantity > p.reorder_point);
      default:
        throw new Error('Estado de stock inválido. Debe ser uno de: low, in_stock, out_of_stock, over_stock');
    }
  }
};

module.exports = ProductService;
