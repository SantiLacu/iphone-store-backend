const pool = require('../config/database');

const SaleItem = {
  // Create a new sale item
create: async (saleItemData) => {
    const { sale_id, product_id, quantity, unit_price, discount_amount, cost } = saleItemData;
    
    // First, verify the sale exists
    const saleQuery = 'SELECT * FROM sales WHERE id = $1;';
    const saleResult = await pool.query(saleQuery, [sale_id]);
    
    if (saleResult.rows.length === 0) {
      throw new Error('Venta no encontrada');
    }
    
    // Verify product exists and has enough stock
    const productQuery = 'SELECT * FROM products WHERE id = $1 FOR UPDATE;';
    const productResult = await pool.query(productQuery, [product_id]);
    
    if (productResult.rows.length === 0) {
      throw new Error('Producto no encontrado');
    }
    
    const product = productResult.rows[0];
    if (product.stock_quantity < quantity) {
      throw new Error('Stock insuficiente');
    }
    
    // Use cost from sale item if provided, otherwise product's current cost, otherwise 0
    const itemCost = cost !== undefined ? cost : (product.cost !== null ? product.cost : 0);
    
    // Create the sale item (include cost if provided)
    const insertQuery = `
      INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, discount_amount, cost)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;
    const insertValues = [sale_id, product_id, quantity, unit_price, discount_amount, itemCost];
    const insertResult = await pool.query(insertQuery, insertValues);
    
    // Update product stock
    const stockUpdateQuery = `
      UPDATE products 
      SET stock_quantity = stock_quantity - $1
      WHERE id = $2
      RETURNING *;
    `;
    await pool.query(stockUpdateQuery, [quantity, product_id]);
    
    // Create inventory movement record
    const movementQuery = `
      INSERT INTO inventory_movements (product_id, movement_type, quantity, reference_id)
      VALUES ($1, 'SALE', $2, $3)
      RETURNING *;
    `;
    await pool.query(movementQuery, [product_id, -quantity, sale_id]);
    
    return insertResult.rows[0];
  },

  // Find all sale items
  findAll: async () => {
    const query = `
      SELECT si.*, s.sale_number, s.created_at as sale_date,
             p.name as product_name, p.category, p.sku
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      ORDER BY s.created_at DESC, si.created_at DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  // Find sale items by sale ID
  findBySaleId: async (saleId) => {
    const query = `
      SELECT si.*, p.name as product_name, p.category, p.sku
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      WHERE si.sale_id = $1
      ORDER BY si.created_at;
    `;
    const result = await pool.query(query, [saleId]);
    return result.rows;
  },

  // Find sale items by product ID
  findByProductId: async (productId) => {
    const query = `
      SELECT si.*, s.sale_number, s.created_at as sale_date,
             u.email as cashier_name
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      JOIN users u ON s.cashier_id = u.id
      WHERE si.product_id = $1
      ORDER BY s.created_at DESC;
    `;
    const result = await pool.query(query, [productId]);
    return result.rows;
  },

  // Find all sale items with search
  search: async (searchTerm) => {
    const query = `
      SELECT si.*, s.sale_number, s.created_at as sale_date,
             p.name as product_name, p.category, p.sku,
             u.name as cashier_name
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      JOIN users u ON s.cashier_id = u.id
      WHERE p.name ILIKE $1 OR p.sku ILIKE $1
      ORDER BY s.created_at DESC;
    `;
    const searchPattern = `%${searchTerm}%`;
    const result = await pool.query(query, [searchPattern]);
    return result.rows;
  }
};

module.exports = SaleItem;