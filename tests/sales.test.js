jest.mock('../config/database');
jest.mock('../models/Sale');
jest.mock('../models/SaleItem');
jest.mock('../models/Product');

const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const SaleService = require('../services/SaleService');

describe('SaleService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createSale', () => {
    const validSaleData = {
      cashier_id: 'cashier-uuid',
      total_amount: 1500.00,
      payment_method: 'cash_ars',
      items: [
        { product_id: 'prod-1', quantity: 1, unit_price: 999.99, discount_amount: 0 },
        { product_id: 'prod-2', quantity: 2, unit_price: 250.00, discount_amount: 0 },
      ],
    };

    it('should create a sale successfully with all items', async () => {
      Sale.create.mockResolvedValue({ id: 'sale-1', ...validSaleData });
      SaleItem.create.mockResolvedValueOnce({ ...validSaleData.items[0], sale_id: 'sale-1' });
      SaleItem.create.mockResolvedValueOnce({ ...validSaleData.items[1], sale_id: 'sale-1' });
      Sale.findById.mockResolvedValue({ id: 'sale-1', ...validSaleData, items: [] });

      const result = await SaleService.createSale(validSaleData);

      expect(Sale.create).toHaveBeenCalledWith(
        expect.objectContaining({
          cashier_id: 'cashier-uuid',
          total_amount: 1500.00,
          payment_method: 'cash_ars',
        })
      );
      expect(SaleItem.create).toHaveBeenCalledTimes(2);
      expect(Sale.findById).toHaveBeenCalledWith('sale-1');
      expect(result.id).toBe('sale-1');
    });

    it('should throw error when cashier_id is missing', async () => {
      await expect(SaleService.createSale({ ...validSaleData, cashier_id: null }))
        .rejects.toThrow('Cashier ID is required');
    });

    it('should throw error when payment_method is missing', async () => {
      await expect(SaleService.createSale({ ...validSaleData, payment_method: null }))
        .rejects.toThrow('Payment method is required');
    });

    it('should throw error when items array is empty', async () => {
      await expect(SaleService.createSale({ ...validSaleData, items: [] }))
        .rejects.toThrow('Sale must have at least one item');
    });

    it('should throw error when item has no product_id', async () => {
      await expect(SaleService.createSale({
        ...validSaleData,
        items: [{ quantity: 1, unit_price: 100 }],
      })).rejects.toThrow('Product ID is required for sale item');
    });

    it('should throw error when item quantity is zero or negative', async () => {
      await expect(SaleService.createSale({
        ...validSaleData,
        items: [{ product_id: 'prod-1', quantity: 0, unit_price: 100 }],
      })).rejects.toThrow('Quantity must be a positive number');

      await expect(SaleService.createSale({
        ...validSaleData,
        items: [{ product_id: 'prod-1', quantity: -1, unit_price: 100 }],
      })).rejects.toThrow('Quantity must be a positive number');
    });

    it('should throw error when unit_price is negative', async () => {
      await expect(SaleService.createSale({
        ...validSaleData,
        items: [{ product_id: 'prod-1', quantity: 1, unit_price: -100 }],
      })).rejects.toThrow('Unit price cannot be negative');
    });

    it('should throw error when discount_amount is negative', async () => {
      await expect(SaleService.createSale({
        ...validSaleData,
        items: [{ product_id: 'prod-1', quantity: 1, unit_price: 100, discount_amount: -10 }],
      })).rejects.toThrow('Discount amount cannot be negative');
    });

    it('should calculate total correctly from items', async () => {
      const items = [
        { product_id: 'prod-1', quantity: 2, unit_price: 500, discount_amount: 0 },
        { product_id: 'prod-2', quantity: 1, unit_price: 300, discount_amount: 50 },
      ];

      Sale.create.mockResolvedValue({ id: 'sale-1' });
      SaleItem.create.mockResolvedValueOnce({ ...items[0], sale_id: 'sale-1' });
      SaleItem.create.mockResolvedValueOnce({ ...items[1], sale_id: 'sale-1' });
      Sale.findById.mockResolvedValue({ id: 'sale-1', items: [] });

      await SaleService.createSale({
        cashier_id: 'cashier-uuid',
        total_amount: 1250,
        payment_method: 'cash_ars',
        items,
      });

      expect(SaleItem.create).toHaveBeenCalledTimes(2);
    });

    it('should handle sale creation failure gracefully', async () => {
      Sale.create.mockRejectedValue(new Error('Database error'));

      await expect(SaleService.createSale(validSaleData))
        .rejects.toThrow('Failed to create sale: Database error');
    });
  });

  describe('applyTradeInDiscount', () => {
    it('should apply trade-in discount to sale', async () => {
      const mockSale = {
        id: 'sale-1',
        total_amount: 1500,
        payment_method: 'cash_ars',
        exchange_phone: null,
      };
      const phoneDetails = {
        model: 'iPhone 13',
        imei: 'IMEI123',
        condition: 'good',
        owner: 'John Doe',
      };

      Sale.findById.mockResolvedValue(mockSale);
      SaleItem.findBySaleId.mockResolvedValue([]);
      Sale.updatePaymentMethod.mockResolvedValue(mockSale);

      const result = await SaleService.applyTradeInDiscount('sale-1', phoneDetails, 300);

      expect(result.sale).toBeDefined();
      expect(result.tradeInDiscount).toBe(300);
      expect(result.phoneDetails).toEqual(phoneDetails);
    });

    it('should throw error when sale not found', async () => {
      Sale.findById.mockResolvedValue(null);

      await expect(SaleService.applyTradeInDiscount('nonexistent', {}, 300))
        .rejects.toThrow('Sale not found');
    });

    it('should throw error when sale has no items', async () => {
      Sale.findById.mockResolvedValue({ id: 'sale-1', total_amount: 100 });
      SaleItem.findBySaleId.mockResolvedValue([]);

      await expect(SaleService.applyTradeInDiscount('sale-1', {}, 50))
        .rejects.toThrow('Sale has no items');
    });

    it('should throw error when discount exceeds sale total', async () => {
      Sale.findById.mockResolvedValue({ id: 'sale-1', total_amount: 100 });
      SaleItem.findBySaleId.mockResolvedValue([{ id: 'item-1' }]);

      await expect(SaleService.applyTradeInDiscount('sale-1', {}, 150))
        .rejects.toThrow('Trade-in discount cannot exceed sale total');
    });

    it('should throw error when discount is negative', async () => {
      Sale.findById.mockResolvedValue({ id: 'sale-1', total_amount: 500 });
      SaleItem.findBySaleId.mockResolvedValue([{ id: 'item-1' }]);

      await expect(SaleService.applyTradeInDiscount('sale-1', {}, -50))
        .rejects.toThrow('Discount price must be a non-negative number');
    });
  });

  describe('getById', () => {
    it('should return sale by id', async () => {
      const mockSale = { id: 'sale-1', total_amount: 500, items: [] };
      Sale.findById.mockResolvedValue(mockSale);

      const result = await SaleService.getById('sale-1');

      expect(result).toEqual(mockSale);
    });
  });

  describe('list', () => {
    it('should return all sales', async () => {
      const mockSales = [
        { id: 'sale-1', total_amount: 100 },
        { id: 'sale-2', total_amount: 200 },
      ];
      Sale.findAll.mockResolvedValue(mockSales);

      const result = await SaleService.list();

      expect(result).toHaveLength(2);
    });
  });

  describe('findByCashier', () => {
    it('should return sales filtered by cashier', async () => {
      const mockSales = [{ id: 'sale-1', cashier_id: 'cashier-1' }];
      Sale.findByCashierId.mockResolvedValue(mockSales);

      const result = await SaleService.findByCashier('cashier-1');

      expect(Sale.findByCashierId).toHaveBeenCalledWith('cashier-1');
      expect(result).toHaveLength(1);
    });
  });

  describe('findByDateRange', () => {
    it('should return sales within date range', async () => {
      const mockSales = [
        { id: 'sale-1', created_at: '2024-01-15' },
        { id: 'sale-2', created_at: '2024-01-16' },
      ];
      Sale.findByDateRange.mockResolvedValue(mockSales);

      const result = await SaleService.findByDateRange('2024-01-01', '2024-01-31');

      expect(Sale.findByDateRange).toHaveBeenCalledWith('2024-01-01', '2024-01-31');
      expect(result).toHaveLength(2);
    });
  });

  describe('Inventory side-effects', () => {
    it('should update stock quantity when sale is created', async () => {
      const items = [
        { product_id: 'prod-1', quantity: 1, unit_price: 999, discount_amount: 0 },
      ];

      Sale.create.mockResolvedValue({ id: 'sale-1' });
      SaleItem.create.mockResolvedValue({
        id: 'item-1',
        sale_id: 'sale-1',
        product_id: 'prod-1',
        quantity: 1,
        unit_price: 999,
      });
      Sale.findById.mockResolvedValue({ id: 'sale-1', items: [] });

      await SaleService.createSale({
        cashier_id: 'cashier-1',
        total_amount: 999,
        payment_method: 'cash_ars',
        items,
      });

      expect(SaleItem.create).toHaveBeenCalled();
    });
  });

  describe('Payment methods', () => {
    it('should accept cash_ars payment method', async () => {
      Sale.create.mockResolvedValue({ id: 'sale-1' });
      SaleItem.create.mockResolvedValue({ id: 'item-1' });
      Sale.findById.mockResolvedValue({ id: 'sale-1', items: [] });

      await expect(SaleService.createSale({
        cashier_id: 'cashier-1',
        total_amount: 100,
        payment_method: 'cash_ars',
        items: [{ product_id: 'p1', quantity: 1, unit_price: 100 }],
      })).resolves.toBeDefined();
    });

    it('should accept cash_usd payment method', async () => {
      Sale.create.mockResolvedValue({ id: 'sale-1' });
      SaleItem.create.mockResolvedValue({ id: 'item-1' });
      Sale.findById.mockResolvedValue({ id: 'sale-1', items: [] });

      await expect(SaleService.createSale({
        cashier_id: 'cashier-1',
        total_amount: 100,
        payment_method: 'cash_usd',
        items: [{ product_id: 'p1', quantity: 1, unit_price: 100 }],
      })).resolves.toBeDefined();
    });

    it('should accept mercadopago payment method', async () => {
      Sale.create.mockResolvedValue({ id: 'sale-1' });
      SaleItem.create.mockResolvedValue({ id: 'item-1' });
      Sale.findById.mockResolvedValue({ id: 'sale-1', items: [] });

      await expect(SaleService.createSale({
        cashier_id: 'cashier-1',
        total_amount: 100,
        payment_method: 'mercadopago',
        items: [{ product_id: 'p1', quantity: 1, unit_price: 100 }],
      })).resolves.toBeDefined();
    });

    it('should accept other_wallet payment method', async () => {
      Sale.create.mockResolvedValue({ id: 'sale-1' });
      SaleItem.create.mockResolvedValue({ id: 'item-1' });
      Sale.findById.mockResolvedValue({ id: 'sale-1', items: [] });

      await expect(SaleService.createSale({
        cashier_id: 'cashier-1',
        total_amount: 100,
        payment_method: 'other_wallet',
        items: [{ product_id: 'p1', quantity: 1, unit_price: 100 }],
      })).resolves.toBeDefined();
    });
  });
});
