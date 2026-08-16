const pool = require('../config/database');

const InventoryMovement = {
  // Create a new inventory movement record
  create: async (movementData) => {
    const { product_id, movement_type, quantity, reference_id } = movementData;
    const query = `
      INSERT INTO inventory_movements (product_id, movement_type, quantity, reference_id)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const values = [product_id, movement_type, quantity, reference_id];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Find all inventory movements
  findAll: async () => {
    const query = `
      SELECT im.*, p.name as product_name, p.category, p.sku
      FROM inventory_movements im
      JOIN products p ON im.product_id = p.id
      ORDER BY im.created_at DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  // Find movements by product ID
  findByProductId: async (productId) => {
    const query = `
      SELECT im.*, p.name as product_name, p.category, p.sku
      FROM inventory_movements im
      JOIN products p ON im.product_id = p.id
      WHERE im.product_id = $1
      ORDER BY im.created_at DESC;
    `;
    const result = await pool.query(query, [productId]);
    return result.rows;
  },

  // Find movements by movement type
  findByMovementType: async (movementType) => {
    const query = `
      SELECT im.*, p.name as product_name, p.category
      FROM inventory_movements im
      JOIN products p ON im.product_id = p.id
      WHERE im.movement_type = $1
      ORDER BY im.created_at DESC;
    `;
    const result = await pool.query(query, [movementType]);
    return result.rows;
  },

  // Find movements by date range
  findByDateRange: async (startDate, endDate) => {
    const query = `
      SELECT im.*, p.name as product_name, p.category
      FROM inventory_movements im
      JOIN products p ON im.product_id = p.id
      WHERE im.created_at BETWEEN $1 AND $2
      ORDER BY im.created_at DESC;
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows;
  }
};

module.exports = InventoryMovement;