const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const pool = require('../config/database');

jest.mock('../config/database');
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');
jest.mock('../models/User');

const User = require('../models/User');
const AuthService = require('../services/AuthService');
const AuthController = require('../controllers/AuthController');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'test_secret';
    process.env.JWT_EXPIRES_IN = '24h';
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'cashier',
        created_at: new Date().toISOString(),
      };

      User.findByEmail.mockResolvedValue(null);
      User.create.mockResolvedValue(mockUser);

      bcrypt.genSalt.mockResolvedValue('salt');
      bcrypt.hash.mockResolvedValue('hashed_password');

      const result = await AuthService.register('test@example.com', 'password123', 'cashier');

      expect(User.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(User.create).toHaveBeenCalled();
      expect(result).not.toHaveProperty('password_hash');
      expect(result.email).toBe('test@example.com');
      expect(result.role).toBe('cashier');
    });

    it('should throw error when email is already registered', async () => {
      User.findByEmail.mockResolvedValue({ id: 'existing-id', email: 'test@example.com' });

      await expect(AuthService.register('test@example.com', 'password123', 'cashier'))
        .rejects.toThrow('Email already registered');
    });

    it('should throw error for invalid role', async () => {
      User.findByEmail.mockResolvedValue(null);

      await expect(AuthService.register('test@example.com', 'password123', 'invalid_role'))
        .rejects.toThrow('Invalid role');
    });

    it('should throw error for manager role validation', async () => {
      User.findByEmail.mockResolvedValue(null);

      await expect(AuthService.register('test@example.com', 'password123', 'superadmin'))
        .rejects.toThrow('Invalid role. Must be one of: admin, cashier, manager');
    });
  });

  describe('login', () => {
    it('should login successfully with valid credentials', async () => {
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        password_hash: 'hashed_password',
        role: 'cashier',
        name: 'Test User',
      };

      User.findByEmail.mockResolvedValue(mockUser);
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue('valid_jwt_token');

      const result = await AuthService.login('test@example.com', 'password123');

      expect(User.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed_password');
      expect(jwt.sign).toHaveBeenCalled();
      expect(result).toHaveProperty('token', 'valid_jwt_token');
      expect(result.user).not.toHaveProperty('password_hash');
      expect(result.user.email).toBe('test@example.com');
      expect(result.user.role).toBe('cashier');
    });

    it('should throw error when user does not exist', async () => {
      User.findByEmail.mockResolvedValue(null);

      await expect(AuthService.login('nonexistent@example.com', 'password123'))
        .rejects.toThrow('Invalid email or password');
    });

    it('should throw error when password is incorrect', async () => {
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        password_hash: 'hashed_password',
        role: 'cashier',
      };

      User.findByEmail.mockResolvedValue(mockUser);
      bcrypt.compare.mockResolvedValue(false);

      await expect(AuthService.login('test@example.com', 'wrongpassword'))
        .rejects.toThrow('Invalid email or password');
    });

    it('should include correct JWT payload', async () => {
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        password_hash: 'hashed_password',
        role: 'manager',
      };

      User.findByEmail.mockResolvedValue(mockUser);
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockImplementation((payload, secret, opts) => {
        expect(payload.userId).toBe(mockUser.id);
        expect(payload.email).toBe(mockUser.email);
        expect(payload.role).toBe('manager');
        return 'token';
      });

      await AuthService.login('test@example.com', 'password123');
      expect(jwt.sign).toHaveBeenCalled();
    });
  });
});

describe('AuthController', () => {
  let mockReq, mockRes, mockNext;

  beforeEach(() => {
    jest.clearAllMocks();
    mockReq = { body: {}, params: {}, query: {}, user: {} };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
  });

  describe('register', () => {
    it('should return 201 on successful registration', async () => {
      const mockUser = { id: '123', email: 'test@example.com', role: 'cashier' };
      jest.spyOn(AuthService, 'register').mockResolvedValue(mockUser);

      mockReq.body = { email: 'test@example.com', password: 'password123', role: 'cashier' };

      await AuthController.register(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        message: 'User registered successfully',
        data: mockUser,
      });
    });

    it('should call next with error on registration failure', async () => {
      const error = new Error('Registration failed');
      jest.spyOn(AuthService, 'register').mockRejectedValue(error);

      mockReq.body = { email: 'test@example.com', password: 'password123', role: 'invalid' };

      await AuthController.register(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
    });
  });

  describe('login', () => {
    it('should return 200 with token on successful login', async () => {
      const mockResult = {
        user: { id: '123', email: 'test@example.com', role: 'cashier' },
        token: 'jwt_token',
      };
      jest.spyOn(AuthService, 'login').mockResolvedValue(mockResult);

      mockReq.body = { email: 'test@example.com', password: 'password123' };

      await AuthController.login(mockReq, mockRes, mockNext);

      expect(mockRes.status).not.toHaveBeenCalled();
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        message: 'Login successful',
        data: mockResult,
      });
    });

    it('should call next with error on login failure', async () => {
      const error = new Error('Invalid email or password');
      jest.spyOn(AuthService, 'login').mockRejectedValue(error);

      mockReq.body = { email: 'test@example.com', password: 'wrong' };

      await AuthController.login(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(error);
    });
  });
});
