jest.mock('../config/database');
jest.mock('../models/Product');
jest.mock('../models/SaleItem');

const Product = require('../models/Product');
const SaleItem = require('../models/SaleItem');
const ProductService = require('../services/ProductService');
const ProductController = require('../controllers/ProductController');

describe('ProductService - Product CRUD', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const validProduct = {
      name: 'iPhone 15 Pro',
      category: 'phone_new',
      sku: 'IPH15P-128',
      price: 999.99,
      stock_quantity: 10,
      reorder_point: 2,
    };

    it('should create a new product successfully', async () => {
      const mockProduct = { id: 'prod-1', ...validProduct };
      Product.findBySKU.mockResolvedValue(null);
      Product.create.mockResolvedValue(mockProduct);

      const result = await ProductService.create(validProduct);

      expect(Product.findBySKU).toHaveBeenCalledWith('IPH15P-128');
      expect(Product.create).toHaveBeenCalledWith(validProduct);
      expect(result.name).toBe('iPhone 15 Pro');
      expect(result.category).toBe('phone_new');
    });

    it('should throw error for invalid category', async () => {
      await expect(ProductService.create({ ...validProduct, category: 'invalid' }))
        .rejects.toThrow('Invalid category');
    });

    it('should throw error when SKU already exists', async () => {
      Product.findBySKU.mockResolvedValue({ id: 'existing', sku: 'IPH15P-128' });

      await expect(ProductService.create(validProduct))
        .rejects.toThrow('SKU already exists');
    });

    it('should throw error for negative price', async () => {
      Product.findBySKU.mockResolvedValue(null);
      await expect(ProductService.create({ ...validProduct, price: -100 }))
        .rejects.toThrow('Price cannot be negative');
    });

    it('should throw error for negative stock quantity', async () => {
      Product.findBySKU.mockResolvedValue(null);
      await expect(ProductService.create({ ...validProduct, stock_quantity: -5 }))
        .rejects.toThrow('Stock quantity cannot be negative');
    });

    it('should throw error when reorder_point exceeds stock', async () => {
      Product.findBySKU.mockResolvedValue(null);
      await expect(ProductService.create({ ...validProduct, reorder_point: 15, stock_quantity: 10 }))
        .rejects.toThrow('Reorder point cannot be greater than stock quantity');
    });

    it('should accept phone_used category', async () => {
      Product.findBySKU.mockResolvedValue(null);
      Product.create.mockResolvedValue({ id: 'prod-2', category: 'phone_used' });

      await ProductService.create({ ...validProduct, category: 'phone_used', sku: 'IPH14P-USED' });
      expect(Product.create).toHaveBeenCalled();
    });

    it('should accept accessory category', async () => {
      Product.findBySKU.mockResolvedValue(null);
      Product.create.mockResolvedValue({ id: 'prod-3', category: 'accessory' });

      await ProductService.create({ ...validProduct, category: 'accessory', sku: 'CASE-BLK-01' });
      expect(Product.create).toHaveBeenCalled();
    });
  });

  describe('getById', () => {
    it('should return product when found', async () => {
      const mockProduct = { id: 'prod-1', name: 'iPhone 15 Pro', category: 'phone_new' };
      Product.findById.mockResolvedValue(mockProduct);

      const result = await ProductService.getById('prod-1');

      expect(result).toEqual(mockProduct);
    });

    it('should throw error when product not found', async () => {
      Product.findById.mockResolvedValue(null);

      await expect(ProductService.getById('nonexistent'))
        .rejects.toThrow('Product not found');
    });
  });

  describe('list', () => {
    it('should return all products when no category specified', async () => {
      const mockProducts = [
        { id: '1', name: 'iPhone 15', category: 'phone_new' },
        { id: '2', name: 'AirPods', category: 'accessory' },
      ];
      Product.findAll.mockResolvedValue(mockProducts);

      const result = await ProductService.list();

      expect(Product.findByCategory).not.toHaveBeenCalled();
      expect(Product.findAll).toHaveBeenCalled();
      expect(result).toHaveLength(2);
    });

    it('should return products filtered by category', async () => {
      const mockProducts = [
        { id: '1', name: 'iPhone 15', category: 'phone_new' },
        { id: '2', name: 'iPhone 14', category: 'phone_new' },
      ];
      Product.findByCategory.mockResolvedValue(mockProducts);

      const result = await ProductService.list('phone_new');

      expect(Product.findByCategory).toHaveBeenCalledWith('phone_new');
      expect(result).toHaveLength(2);
    });

    it('should throw error for invalid category filter', async () => {
      await expect(ProductService.list('invalid_category'))
        .rejects.toThrow('Invalid category');
    });
  });

  describe('update', () => {
    const existingProduct = { id: 'prod-1', name: 'iPhone 14', category: 'phone_new', sku: 'IPH14-128' };

    it('should update product successfully', async () => {
      Product.findById.mockResolvedValue(existingProduct);
      Product.findBySKU.mockResolvedValue(null);
      Product.update.mockResolvedValue({ ...existingProduct, name: 'iPhone 14 Pro' });

      const result = await ProductService.update('prod-1', { name: 'iPhone 14 Pro' });

      expect(result.name).toBe('iPhone 14 Pro');
    });

    it('should throw error when product not found', async () => {
      Product.findById.mockResolvedValue(null);

      await expect(ProductService.update('nonexistent', { name: 'New Name' }))
        .rejects.toThrow('Product not found');
    });

    it('should throw error for invalid category on update', async () => {
      Product.findById.mockResolvedValue(existingProduct);

      await expect(ProductService.update('prod-1', { category: 'invalid' }))
        .rejects.toThrow('Invalid category');
    });

    it('should throw error when SKU already exists for different product', async () => {
      Product.findById.mockResolvedValue(existingProduct);
      Product.findBySKU.mockResolvedValue({ id: 'other-product' });

      await expect(ProductService.update('prod-1', { sku: 'IPH14-128' }))
        .rejects.toThrow('SKU already exists');
    });

    it('should allow keeping the same SKU', async () => {
      Product.findById.mockResolvedValue(existingProduct);
      Product.findBySKU.mockResolvedValue({ id: 'prod-1', sku: 'IPH14-128' });
      Product.update.mockResolvedValue(existingProduct);

      const result = await ProductService.update('prod-1', { sku: 'IPH14-128' });
      expect(result).toEqual(existingProduct);
    });
  });

  describe('delete', () => {
    it('should delete product successfully', async () => {
      Product.findById.mockResolvedValue({ id: 'prod-1', name: 'iPhone 15' });
      SaleItem.findByProductId.mockResolvedValue([]);
      Product.delete.mockResolvedValue({ id: 'prod-1' });

      const result = await ProductService.delete('prod-1');

      expect(result).toEqual({ id: 'prod-1' });
    });

    it('should throw error when product not found', async () => {
      Product.findById.mockResolvedValue(null);

      await expect(ProductService.delete('nonexistent'))
        .rejects.toThrow('Product not found');
    });

    it('should throw error when product has sale items', async () => {
      Product.findById.mockResolvedValue({ id: 'prod-1', name: 'iPhone 15' });
      SaleItem.findByProductId.mockResolvedValue([{ id: 'item-1', sale_id: 'sale-1' }]);

      await expect(ProductService.delete('prod-1'))
        .rejects.toThrow('Cannot delete product that is part of existing sales');
    });
  });
});

describe('ProductController', () => {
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

  describe('list', () => {
    it('should return products with category filter', async () => {
      const mockProducts = [{ id: '1', name: 'iPhone 15', category: 'phone_new' }];
      jest.spyOn(ProductService, 'list').mockResolvedValue(mockProducts);

      mockReq.query = { category: 'phone_new' };
      await ProductController.list(mockReq, mockRes, mockNext);

      expect(ProductService.list).toHaveBeenCalledWith('phone_new');
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockProducts,
      });
    });
  });
});
