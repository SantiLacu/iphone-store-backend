const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const User = {
  // Create a new user
  create: async (userData) => {
    const { email, password, role = 'cashier' } = userData;
    
    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    
    const query = `
      INSERT INTO users (email, password_hash, role)
      VALUES ($1, $2, $3)
      RETURNING id, email, role, created_at;
    `;
    const values = [email, password_hash, role];
    const result = await pool.query(query, values);
    return result.rows[0];
  },

  // Find user by email
  findByEmail: async (email) => {
    const query = 'SELECT * FROM users WHERE email = $1;';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  },

  // Find user by ID
  findById: async (id) => {
    const query = 'SELECT id, email, role, created_at FROM users WHERE id = $1;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Verify user password
  verifyPassword: async (email, password) => {
    const user = await User.findByEmail(email);
    if (!user) {
      return false;
    }
    
    const isValid = await bcrypt.compare(password, user.password_hash);
    return isValid ? user : false;
  },

  // Find all users
  findAll: async () => {
    const query = 'SELECT id, email, role, created_at FROM users ORDER BY created_at DESC;';
    const result = await pool.query(query);
    return result.rows;
  },

  // Update user role
  updateRole: async (id, role) => {
    const query = 'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, email, role;';
    const result = await pool.query(query, [role, id]);
    return result.rows[0];
  },

  // Delete user
  delete: async (id) => {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING id;';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  // Find users by role
  findByRole: async (role) => {
    const query = 'SELECT id, email, role, created_at FROM users WHERE role = $1 ORDER BY created_at DESC;';
    const result = await pool.query(query, [role]);
    return result.rows;
  }
};

module.exports = User;