const pool = require('../config/database');

const Expense = {
  // Create a new expense
  create: async (expenseData) => {
    const { description, amount, expense_date } = expenseData;
    const query = `
      INSERT INTO daily_expenses (description, amount, expense_date)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;
    const values = [description, amount, expense_date];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Find all expenses
  findAll: async () => {
    const query = 'SELECT * FROM daily_expenses ORDER BY expense_date DESC, created_at DESC;';
    const result = await pool.query(query);
    return result.rows;
  },

  // Find expenses by date range
  findByDateRange: async (startDate, endDate) => {
    // If no date range provided, return all expenses (no filter)
    if (!startDate && !endDate) {
      const query = `
        SELECT * FROM daily_expenses 
        ORDER BY expense_date DESC, created_at DESC;
      `;
      const result = await pool.query(query);
      return result.rows;
    }

    const query = `
      SELECT * FROM daily_expenses 
      WHERE expense_date BETWEEN $1 AND $2
      ORDER BY expense_date DESC, created_at DESC;
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows;
  },

  // Find expenses by single date
  findByDate: async (date) => {
    const query = 'SELECT * FROM daily_expenses WHERE expense_date = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [date]);
    return result.rows;
  },

  // Get total expenses by date range
  getTotalByDateRange: async (startDate, endDate) => {
    const query = `
      SELECT SUM(amount) as total_amount, COUNT(*) as expense_count
      FROM daily_expenses
      WHERE expense_date BETWEEN $1 AND $2;
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows[0];
  },

  // Get daily total expenses
  getDailyTotals: async (startDate, endDate) => {
    const query = `
      SELECT expense_date, SUM(amount) as daily_total
      FROM daily_expenses
      WHERE expense_date BETWEEN $1 AND $2
      GROUP BY expense_date
      ORDER BY expense_date;
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows;
  },

  // Update expense
  update: async (id, updateData) => {
    const { description, amount, expense_date } = updateData;
    const query = `
      UPDATE daily_expenses 
      SET description = $1, amount = $2, expense_date = $3
      WHERE id = $4
      RETURNING *;
    `;
    const values = [description, amount, expense_date, id];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Delete expense
  delete: async (id) => {
    const query = 'DELETE FROM daily_expenses WHERE id = $1 RETURNING *;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
};

module.exports = Expense;