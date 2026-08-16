const pool = require('../config/database');

const Sale = {
  // Create a new sale
  create: async (saleData) => {
    const { sale_number, cashier_id, total_amount, payment_method, exchange_phone } = saleData;
    const query = `
      INSERT INTO sales (sale_number, cashier_id, total_amount, payment_method, exchange_phone)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const values = [sale_number, cashier_id, total_amount, payment_method, exchange_phone];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Find all sales
  findAll: async () => {
    const query = `
      SELECT s.*, u.name as cashier_name, u.email
      FROM sales s
      JOIN users u ON s.cashier_id = u.id
      ORDER BY s.created_at DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  // Find sale by ID with items
  findById: async (id) => {
    const saleQuery = 'SELECT * FROM sales WHERE id = $1;';
    const saleResult = await pool.query(saleQuery, [id]);
    
    if (saleResult.rows.length === 0) {
      return null;
    }
    
    const sale = saleResult.rows[0];
    
    // Get sale items
    const itemsQuery = `
      SELECT si.*, p.name as product_name, p.category, p.sku
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      WHERE si.sale_id = $1;
    `;
    const itemsResult = await pool.query(itemsQuery, [id]);
    
    return { ...sale, items: itemsResult.rows };
  },

  // Find sales by cashier ID
  findByCashierId: async (cashierId) => {
    const query = `
      SELECT s.*, u.name as cashier_name
      FROM sales s
      JOIN users u ON s.cashier_id = u.id
      WHERE s.cashier_id = $1
      ORDER BY s.created_at DESC;
    `;
    const result = await pool.query(query, [cashierId]);
    return result.rows;
  },

  // Find sales by date range
  findByDateRange: async (startDate, endDate) => {
    const query = `
      SELECT s.*, u.name as cashier_name
      FROM sales s
      JOIN users u ON s.cashier_id = u.id
      WHERE s.created_at BETWEEN $1 AND $2
      ORDER BY s.created_at DESC;
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows;
  },

  // Update sale payment method
  updatePaymentMethod: async (id, paymentMethod, exchangePhone) => {
    const query = `
      UPDATE sales 
      SET payment_method = $1, exchange_phone = $2
      WHERE id = $3
      RETURNING *;
    `;
    const result = await pool.query(query, [paymentMethod, exchangePhone, id]);
    return result.rows[0];
  }
};

module.exports = Sale;