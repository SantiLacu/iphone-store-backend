require('dotenv').config();
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_here';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const signToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'iphone-store-api',
    audience: 'iphone-store-clients'
  });
};

const verifyToken = (token) => {
  return jwt.verify(token, JWT_SECRET, {
    issuer: 'iphone-store-api',
    audience: 'iphone-store-clients'
  });
};

module.exports = {
  signToken,
  verifyToken
};