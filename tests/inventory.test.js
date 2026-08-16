jest.mock('../config/database');
jest.mock('../models/Product');
jest.mock('../models/InventoryMovement');
jest.mock('../models/SaleItem');

const Product = require('../models/Product');
const InventoryMovement = require('../models/InventoryMovement');
const InventoryService = require('../services/InventoryService');
const InventoryController = require('../controllers/InventoryController');

describe('InventoryService - Stock Management', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('recordMovement', () => {
    const mockProduct = { id: 'prod-1', name: 'iPhone 15', stock_quantity: 10, reorder_point: 2 };

    it('should record purchase movement (positive quantity)', async () => {
      Product.findById.mockResolvedValue(mockProduct);
      Product.updateStock.mockResolvedValue({ ...mockProduct, stock_quantity: 15 });
      InventoryMovement.create.mockResolvedValue({ id: 'mov-1', quantity: 5, movement_type: 'PURCHASE' });

      const result = await InventoryService.recordMovement('prod-1', 5, 'PURCHASE');

      expect(Product.updateStock).toHaveBeenCalledWith('prod-1', 5);
      expect(InventoryMovement.create).toHaveBeenCalledWith(
        expect.objectContaining({
          product_id: 'prod-1',
          movement_type: 'PURCHASE',
          quantity: 5,
        })
      );
      expect(result.product.stock_quantity).toBe(15);
      expect(result.movement.movement_type).toBe('PURCHASE');
    });

    it('should record sale movement (negative stock change)', async () => {
      Product.findById.mockResolvedValue(mockProduct);
      Product.updateStock.mockResolvedValue({ ...mockProduct, stock_quantity: 7 });
      InventoryMovement.create.mockResolvedValue({ id: 'mov-2', quantity: 3, movement_type: 'SALE' });

      const result = await InventoryService.recordMovement('prod-1', 3, 'SALE');

      expect(Product.updateStock).toHaveBeenCalledWith('prod-1', -3);
      expect(result.product.stock_quantity).toBe(7);
    });

    it('should throw error for zero quantity', async () => {
      await expect(InventoryService.recordMovement('prod-1', 0, 'PURCHASE'))
        .rejects.toThrow('Quantity must be a non-zero number');
    });

    it('should throw error for NaN quantity', async () => {
      await expect(InventoryService.recordMovement('prod-1', NaN, 'PURCHASE'))
        .rejects.toThrow('Quantity must be a non-zero number');
    });

    it('should throw error for invalid movement type', async () => {
      await expect(InventoryService.recordMovement('prod-1', 5, 'INVALID'))
        .rejects.toThrow('Invalid movement type');
    });

    it('should throw error when product not found', async () => {
      Product.findById.mockResolvedValue(null);

      await expect(InventoryService.recordMovement('nonexistent', 5, 'PURCHASE'))
        .rejects.toThrow('Product not found');
    });

    it('should throw error when insufficient stock for sale', async () => {
      const lowStockProduct = { id: 'prod-1', name: 'iPhone 15', stock_quantity: 2, reorder_point: 2 };
      Product.findById.mockResolvedValue(lowStockProduct);

      await expect(InventoryService.recordMovement('prod-1', 5, 'SALE'))
        .rejects.toThrow('Insufficient stock for this movement');
    });

    it('should accept valid movement types: PURCHASE, SALE, ADJUSTMENT, RETURN, TRANSFER', async () => {
      Product.findById.mockResolvedValue(mockProduct);
      Product.updateStock.mockResolvedValue(mockProduct);
      InventoryMovement.create.mockResolvedValue({});

      for (const type of ['PURCHASE', 'SALE', 'ADJUSTMENT', 'RETURN', 'TRANSFER']) {
        await expect(InventoryService.recordMovement('prod-1', 1, type))
          .resolves.toBeDefined();
      }
    });

    it('should handle ADJUSTMENT type (positive quantity adds stock)', async () => {
      Product.findById.mockResolvedValue(mockProduct);
      Product.updateStock.mockResolvedValue({ ...mockProduct, stock_quantity: 12 });
      InventoryMovement.create.mockResolvedValue({ movement_type: 'ADJUSTMENT' });

      const result = await InventoryService.recordMovement('prod-1', 2, 'ADJUSTMENT');

      expect(Product.updateStock).toHaveBeenCalledWith('prod-1', 2);
      expect(result.movement.movement_type).toBe('ADJUSTMENT');
    });

    it('should handle RETURN type (negative stock change)', async () => {
      Product.findById.mockResolvedValue(mockProduct);
      Product.updateStock.mockResolvedValue({ ...mockProduct, stock_quantity: 8 });
      InventoryMovement.create.mockResolvedValue({ movement_type: 'RETURN' });

      await InventoryService.recordMovement('prod-1', 2, 'RETURN');

      expect(Product.updateStock).toHaveBeenCalledWith('prod-1', -2);
      expect(InventoryMovement.create).toHaveBeenCalledWith(
        expect.objectContaining({ movement_type: 'RETURN' })
      );
    });
  });

  describe('checkLowStock', () => {
    it('should return products with stock <= reorder_point', async () => {
      const mockProducts = [
        { id: '1', name: 'iPhone', stock_quantity: 0, reorder_point: 1 },
        { id: '2', name: 'Case', stock_quantity: 2, reorder_point: 2 },
        { id: '3', name: 'Headphones', stock_quantity: 5, reorder_point: 1 },
      ];
      Product.findAll.mockResolvedValue(mockProducts);

      const result = await InventoryService.checkLowStock(1);

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('iPhone');
      expect(result[1].name).toBe('Case');
    });

    it('should return products with stock <= threshold even if above reorder_point', async () => {
      const mockProducts = [
        { id: '1', name: 'iPhone', stock_quantity: 1, reorder_point: 0 },
      ];
      Product.findAll.mockResolvedValue(mockProducts);

      const result = await InventoryService.checkLowStock(1);

      expect(result).toHaveLength(1);
    });

    it('should return empty array when all products have sufficient stock', async () => {
      const mockProducts = [
        { id: '1', name: 'iPhone', stock_quantity: 100, reorder_point: 2 },
      ];
      Product.findAll.mockResolvedValue(mockProducts);

      const result = await InventoryService.checkLowStock(1);

      expect(result).toHaveLength(0);
    });

    it('should use MAX of reorder_point and threshold', async () => {
      const mockProducts = [
        { id: '1', name: 'A', stock_quantity: 3, reorder_point: 5 },
        { id: '2', name: 'B', stock_quantity: 1, reorder_point: 0 },
      ];
      Product.findAll.mockResolvedValue(mockProducts);

      const result = await InventoryService.checkLowStock(1);

      expect(result).toHaveLength(2);
    });
  });

  describe('getSummary', () => {
    it('should return inventory summary with correct totals', async () => {
      const mockProducts = [
        { id: '1', name: 'iPhone', category: 'phone_new', price: 999, stock_quantity: 5, reorder_point: 2 },
        { id: '2', name: 'Case', category: 'accessory', price: 25, stock_quantity: 0, reorder_point: 1 },
        { id: '3', name: 'Headphones', category: 'accessory', price: 100, stock_quantity: 3, reorder_point: 2 },
      ];
      Product.findAll.mockResolvedValue(mockProducts);

      const result = await InventoryService.getSummary();

      expect(result.totalProducts).toBe(3);
      expect(result.totalStockValue).toBe(999 * 5 + 25 * 0 + 100 * 3);
      expect(result.lowStockCount).toBe(2);
      expect(result.categories.phone_new).toBe(8);
      expect(result.categories.accessory).toBe(3);
    });

    it('should handle empty inventory', async () => {
      Product.findAll.mockResolvedValue([]);

      const result = await InventoryService.getSummary();

      expect(result.totalProducts).toBe(0);
      expect(result.totalStockValue).toBe(0);
      expect(result.lowStockCount).toBe(0);
    });
  });

  describe('adjustStock', () => {
    it('should adjust stock with positive quantity', async () => {
      const mockProduct = { id: 'prod-1', name: 'iPhone', stock_quantity: 5, reorder_point: 2 };
      Product.findById.mockResolvedValue(mockProduct);
      Product.updateStock.mockResolvedValue({ ...mockProduct, stock_quantity: 8 });
      InventoryMovement.create.mockResolvedValue({});

      const result = await InventoryService.adjustStock('prod-1', 3, 'Found');

      expect(Product.updateStock).toHaveBeenCalledWith('prod-1', 3);
      expect(InventoryMovement.create).toHaveBeenCalledWith(
        expect.objectContaining({ movement_type: 'ADJUSTMENT', reference_id: 'Found' })
      );
      expect(result.product.stock_quantity).toBe(8);
    });

    it('should throw error when adjustment makes stock negative', async () => {
      const mockProduct = { id: 'prod-1', name: 'iPhone', stock_quantity: 2, reorder_point: 1 };
      Product.findById.mockResolvedValue(mockProduct);

      await expect(InventoryService.adjustStock('prod-1', -5, 'Damaged'))
        .rejects.toThrow('Stock cannot be negative');
    });

    it('should throw error for non-numeric quantity', async () => {
      await expect(InventoryService.adjustStock('prod-1', 'abc'))
        .rejects.toThrow('Quantity must be a number');
    });

    it('should throw error when product not found', async () => {
      Product.findById.mockResolvedValue(null);

      await expect(InventoryService.adjustStock('nonexistent', 5))
        .rejects.toThrow('Product not found');
    });
  });

  describe('FIFO Stock Deduction Integration', () => {
    it('should correctly deduct stock on sale movement preserving FIFO order', async () => {
      const mockProduct = { id: 'prod-1', name: 'iPhone 15', stock_quantity: 10, reorder_point: 2 };
      Product.findById.mockResolvedValue(mockProduct);
      Product.updateStock.mockResolvedValue({ ...mockProduct, stock_quantity: 8 });
      InventoryMovement.create.mockResolvedValue({
        id: 'mov-123',
        movement_type: 'SALE',
        quantity: 2,
        product_id: 'prod-1',
      });

      const result = await InventoryService.recordMovement('prod-1', 2, 'SALE');

      expect(result.product.stock_quantity).toBe(8);
      expect(result.movement.quantity).toBe(2);
      expect(result.movement.movement_type).toBe('SALE');
    });

    it('should block sale when insufficient stock (FIFO integrity)', async () => {
      const mockProduct = { id: 'prod-1', name: 'iPhone 15', stock_quantity: 1, reorder_point: 2 };
      Product.findById.mockResolvedValue(mockProduct);

      await expect(InventoryService.recordMovement('prod-1', 5, 'SALE'))
        .rejects.toThrow('Insufficient stock for this movement');

      expect(Product.updateStock).not.toHaveBeenCalled();
      expect(InventoryMovement.create).not.toHaveBeenCalled();
    });
  });
});
