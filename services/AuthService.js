const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_here';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const AuthService = {
  // Register a new user
  register: async (email, password, role) => {
    // Validate role
    const validRoles = ['admin', 'cashier', 'manager'];
    if (!validRoles.includes(role)) {
      throw new Error('Rol inválido. Debe ser uno de: ' + validRoles.join(', '));
    }

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new Error('El email ya está registrado');
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Create user
    const userData = {
      email,
      password, // temporary for bcrypt hashing
      role,
      password_hash
    };

    const user = await User.create(userData);

    // Remove sensitive data
    delete user.password_hash;

    return user;
  },

  // Authenticate user and generate token
  login: async (email, password) => {
    // Find user by email
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error('Email o contraseña inválidos');
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new Error('Email o contraseña inválidos');
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + (JWT_EXPIRES_IN.includes('d')
          ? parseInt(JWT_EXPIRES_IN) * 24 * 60 * 60
          : JWT_EXPIRES_IN.includes('h')
          ? parseInt(JWT_EXPIRES_IN) * 60 * 60
          : JWT_EXPIRES_IN.includes('m')
          ? parseInt(JWT_EXPIRES_IN) * 60
          : 24 * 60 * 60)
      },
      JWT_SECRET,
      {
        issuer: 'iphone-store-api',
        audience: 'iphone-store-clients'
      }
    );

    // Remove sensitive data from response
    const { password_hash, ...userWithoutHash } = user;

    return {
      user: userWithoutHash,
      token
    };
  }
};

module.exports = AuthService;
