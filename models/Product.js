const pool = require('../config/database');

const Product = {
  // Create a new product
  create: async (productData) => {
    const { name, category, sku, price, stock_quantity, reorder_point } = productData;
    const query = `
      INSERT INTO products (name, category, sku, price, stock_quantity, reorder_point)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;
    const values = [name, category, sku, price, stock_quantity, reorder_point];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Find product by ID
  findById: async (id) => {
    const query = 'SELECT * FROM products WHERE id = $1;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Find all products
  findAll: async () => {
    const query = 'SELECT * FROM products ORDER BY created_at DESC;';
    const result = await pool.query(query);
    return result.rows;
  },

  // Update product
  update: async (id, updateData) => {
    const { name, category, sku, price, stock_quantity, reorder_point } = updateData;
    const query = `
      UPDATE products 
      SET name = $1, category = $2, sku = $3, price = $4, 
          stock_quantity = $5, reorder_point = $6
      WHERE id = $7
      RETURNING *;
    `;
    const values = [name, category, sku, price, stock_quantity, reorder_point, id];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Delete product
  delete: async (id) => {
    const query = 'DELETE FROM products WHERE id = $1 RETURNING *;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Find products by category
  findByCategory: async (category) => {
    const query = 'SELECT * FROM products WHERE category = $1 ORDER BY name;';
    const result = await pool.query(query, [category]);
    return result.rows;
  },

  // Find product by SKU
  findBySKU: async (sku) => {
    const query = 'SELECT * FROM products WHERE sku = $1;';
    const result = await pool.query(query, [sku]);
    return result.rows[0];
  },

  // Update stock quantity
  updateStock: async (id, quantity) => {
    const query = `
      UPDATE products 
      SET stock_quantity = stock_quantity + $1
      WHERE id = $2
      RETURNING *;
    `;
    const result = await pool.query(query, [quantity, id]);
    return result.rows[0];
  }
};

module.exports = Product;