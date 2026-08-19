const pool = require('../config/database');

const Product = {
  // Create a new product
  create: async (productData) => {
    const { name, category, sku, price, stock_quantity, reorder_point, condition, battery_percentage, usage_time, trade_customer_name, trade_customer_phone, cost, image_base64 } = productData;
    const query = `
      INSERT INTO products (name, category, sku, price, stock_quantity, reorder_point, condition, battery_percentage, usage_time, trade_customer_name, trade_customer_phone, cost, image_base64)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *;
    `;
    const values = [name, category, sku, price, stock_quantity, reorder_point, condition, battery_percentage, usage_time, trade_customer_name, trade_customer_phone, cost, image_base64];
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
  // if `includeTradeData` is false, excludes trade_customer_name and trade_customer_phone
  findAll: async (includeTradeData = true) => {
    let query = 'SELECT * FROM products ORDER BY created_at DESC;';
    if (!includeTradeData) {
      query = 'SELECT id, name, category, sku, price, stock_quantity, reorder_point, condition, battery_percentage, usage_time, created_at FROM products ORDER BY created_at DESC;';
    }
    const result = await pool.query(query);
    return result.rows;
  },

  // Update product
update: async (id, updateData) => {
  const { name, category, sku, price, stock_quantity, reorder_point, condition, battery_percentage, usage_time, trade_customer_name, trade_customer_phone, cost, image_base64 } = updateData;
  const setClauses = [];
  const values = [];
  let idx = 1;

  if (name !== undefined) {
    setClauses.push(`name = $${idx}`);
    values.push(name);
    idx++;
  }
  if (category !== undefined) {
    setClauses.push(`category = $${idx}`);
    values.push(category);
    idx++;
  }
  if (sku !== undefined) {
    setClauses.push(`sku = $${idx}`);
    values.push(sku);
    idx++;
  }
  if (price !== undefined) {
    setClauses.push(`price = $${idx}`);
    values.push(price);
    idx++;
  }
  if (cost !== undefined) {
    setClauses.push(`cost = $${idx}`);
    values.push(cost);
    idx++;
  }
  if (stock_quantity !== undefined) {
    setClauses.push(`stock_quantity = $${idx}`);
    values.push(stock_quantity);
    idx++;
  }
  if (reorder_point !== undefined) {
    setClauses.push(`reorder_point = $${idx}`);
    values.push(reorder_point);
    idx++;
  }
  if (condition !== undefined) {
    setClauses.push(`condition = $${idx}`);
    values.push(condition);
    idx++;
  }
  if (battery_percentage !== undefined) {
    setClauses.push(`battery_percentage = $${idx}`);
    values.push(battery_percentage);
    idx++;
  }
  if (usage_time !== undefined) {
    setClauses.push(`usage_time = $${idx}`);
    values.push(usage_time);
    idx++;
  }
  if (trade_customer_name !== undefined) {
    setClauses.push(`trade_customer_name = $${idx}`);
    values.push(trade_customer_name);
    idx++;
  }
  if (trade_customer_phone !== undefined) {
    setClauses.push(`trade_customer_phone = $${idx}`);
    values.push(trade_customer_phone);
    idx++;
  }
  if (image_base64 !== undefined) {
    setClauses.push(`image_base64 = $${idx}`);
    values.push(image_base64);
    idx++;
  }

  setClauses.push(`id = $${idx}`);
  values.push(id);

  const query = `
    UPDATE products 
    SET ${setClauses.join(', ')}
    WHERE id = $${idx}
    RETURNING *;
  `;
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
  // if `includeTradeData` is false, excludes trade_customer_name and trade_customer_phone
  findByCategory: async (category, includeTradeData = true) => {
    let query;
    if (includeTradeData) {
      query = 'SELECT * FROM products WHERE category = $1 ORDER BY name;';
    } else {
      query = 'SELECT id, name, category, sku, price, stock_quantity, reorder_point, condition, battery_percentage, usage_time, created_at FROM products WHERE category = $1 ORDER BY name;';
    }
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