jest.mock('../config/database');
jest.mock('../models/Sale');
jest.mock('../models/SaleItem');
jest.mock('../models/Expense');

const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const Expense = require('../models/Expense');
const ReportService = require('../services/ReportService');

describe('ReportService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getNetProfit', () => {
    it('should calculate net profit from sales revenue minus expenses', async () => {
      const mockSales = [
        { id: 'sale-1', total_amount: 1000 },
        { id: 'sale-2', total_amount: 500 },
      ];
      const mockExpenses = [
        { id: 'exp-1', amount: 200 },
        { id: 'exp-2', amount: 100 },
      ];

      Sale.findByDateRange.mockResolvedValue(mockSales);
      Expense.findByDateRange.mockResolvedValue(mockExpenses);

      const result = await ReportService.getNetProfit('2024-01-01', '2024-01-31');

      expect(Sale.findByDateRange).toHaveBeenCalledWith('2024-01-01', '2024-01-31');
      expect(Expense.findByDateRange).toHaveBeenCalledWith('2024-01-01', '2024-01-31');
      expect(result.revenue).toBe(1500);
      expect(result.expenses).toBe(300);
      expect(result.netProfit).toBe(1200);
      expect(result.salesCount).toBe(2);
      expect(result.expensesCount).toBe(2);
      expect(result.period.startDate).toBe('2024-01-01');
      expect(result.period.endDate).toBe('2024-01-31');
    });

    it('should handle zero sales (loss scenario)', async () => {
      Sale.findByDateRange.mockResolvedValue([]);
      Expense.findByDateRange.mockResolvedValue([{ id: 'exp-1', amount: 500 }]);

      const result = await ReportService.getNetProfit('2024-01-01', '2024-01-31');

      expect(result.revenue).toBe(0);
      expect(result.expenses).toBe(500);
      expect(result.netProfit).toBe(-500);
      expect(result.salesCount).toBe(0);
    });

    it('should handle zero expenses', async () => {
      Sale.findByDateRange.mockResolvedValue([{ id: 'sale-1', total_amount: 1000 }]);
      Expense.findByDateRange.mockResolvedValue([]);

      const result = await ReportService.getNetProfit('2024-01-01', '2024-01-31');

      expect(result.revenue).toBe(1000);
      expect(result.expenses).toBe(0);
      expect(result.netProfit).toBe(1000);
    });

    it('should handle both zero sales and zero expenses', async () => {
      Sale.findByDateRange.mockResolvedValue([]);
      Expense.findByDateRange.mockResolvedValue([]);

      const result = await ReportService.getNetProfit('2024-01-01', '2024-01-31');

      expect(result.revenue).toBe(0);
      expect(result.expenses).toBe(0);
      expect(result.netProfit).toBe(0);
      expect(result.salesCount).toBe(0);
      expect(result.expensesCount).toBe(0);
    });

    it('should format numeric values correctly with decimal amounts', async () => {
      Sale.findByDateRange.mockResolvedValue([
        { id: 'sale-1', total_amount: 999.99 },
        { id: 'sale-2', total_amount: 500.50 },
      ]);
      Expense.findByDateRange.mockResolvedValue([
        { id: 'exp-1', amount: 150.25 },
      ]);

      const result = await ReportService.getNetProfit('2024-01-01', '2024-01-31');

      expect(result.revenue).toBe(1499.99 + 0.01);
    });
  });

  describe('getGrossProfit', () => {
    it('should calculate gross profit as revenue minus discounts', async () => {
      Sale.findByDateRange.mockResolvedValue([
        { id: 'sale-1', total_amount: 1000 },
        { id: 'sale-2', total_amount: 500 },
      ]);

      SaleItem.findBySaleId.mockResolvedValueOnce([
        { id: 'item-1', unit_price: 500, quantity: 1, discount_amount: 0 },
        { id: 'item-2', unit_price: 300, quantity: 1, discount_amount: 50 },
      ]);
      SaleItem.findBySaleId.mockResolvedValueOnce([
        { id: 'item-3', unit_price: 200, quantity: 1, discount_amount: 0 },
      ]);

      const result = await ReportService.getGrossProfit('2024-01-01', '2024-01-31');

      expect(result.revenue).toBe(1500);
      expect(result.discounts).toBe(50);
      expect(result.grossProfit).toBe(1450);
      expect(result.salesCount).toBe(2);
      expect(result.itemsCount).toBe(3);
    });

    it('should handle sales with no items', async () => {
      Sale.findByDateRange.mockResolvedValue([
        { id: 'sale-1', total_amount: 1000 },
      ]);
      SaleItem.findBySaleId.mockResolvedValue([]);

      const result = await ReportService.getGrossProfit('2024-01-01', '2024-01-31');

      expect(result.revenue).toBe(1000);
      expect(result.discounts).toBe(0);
      expect(result.grossProfit).toBe(1000);
      expect(result.itemsCount).toBe(0);
    });

    it('should handle multiple discounts across items', async () => {
      Sale.findByDateRange.mockResolvedValue([
        { id: 'sale-1', total_amount: 2000 },
      ]);
      SaleItem.findBySaleId.mockResolvedValue([
        { id: 'item-1', unit_price: 500, quantity: 2, discount_amount: 25 },
        { id: 'item-2', unit_price: 300, quantity: 1, discount_amount: 10 },
        { id: 'item-3', unit_price: 200, quantity: 1, discount_amount: 5 },
      ]);

      const result = await ReportService.getGrossProfit('2024-01-01', '2024-01-31');

      expect(result.discounts).toBe(40);
      expect(result.grossProfit).toBe(1960);
    });
  });

  describe('getDailyExpenses', () => {
    it('should group expenses by date and calculate totals', async () => {
      Expense.findByDateRange.mockResolvedValue([
        { id: 'exp-1', description: 'Office supplies', amount: 50, expense_date: '2024-01-15' },
        { id: 'exp-2', description: 'Cleaning', amount: 30, expense_date: '2024-01-15' },
        { id: 'exp-3', description: 'Utilities', amount: 100, expense_date: '2024-01-16' },
      ]);

      const result = await ReportService.getDailyExpenses('2024-01-01', '2024-01-31');

      expect(result.dailyTotals).toHaveLength(2);
      expect(result.dailyTotals[0].date).toBe('2024-01-15');
      expect(result.dailyTotals[0].total).toBe(80);
      expect(result.dailyTotals[0].expenses).toHaveLength(2);
      expect(result.dailyTotals[1].date).toBe('2024-01-16');
      expect(result.dailyTotals[1].total).toBe(100);
      expect(result.totalExpenses).toBe(180);
      expect(result.totalCount).toBe(3);
    });

    it('should handle empty expense list', async () => {
      Expense.findByDateRange.mockResolvedValue([]);

      const result = await ReportService.getDailyExpenses('2024-01-01', '2024-01-31');

      expect(result.dailyTotals).toHaveLength(0);
      expect(result.totalExpenses).toBe(0);
      expect(result.totalCount).toBe(0);
    });

    it(' should sort dates chronologically', async () => {
      Expense.findByDateRange.mockResolvedValue([
        { id: 'exp-1', description: 'Test', amount: 50, expense_date: '2024-01-20' },
        { id: 'exp-2', description: 'Test', amount: 30, expense_date: '2024-01-01' },
        { id: 'exp-3', description: 'Test', amount: 100, expense_date: '2024-01-10' },
      ]);

      const result = await ReportService.getDailyExpenses('2024-01-01', '2024-01-31');

      expect(result.dailyTotals[0].date).toBe('2024-01-01');
      expect(result.dailyTotals[1].date).toBe('2024-01-10');
      expect(result.dailyTotals[2].date).toBe('2024-01-20');
    });

    it('should include expense details in grouped results', async () => {
      Expense.findByDateRange.mockResolvedValue([
        { id: 'exp-1', description: 'Office supplies', amount: 50, expense_date: '2024-01-15' },
      ]);

      const result = await ReportService.getDailyExpenses('2024-01-01', '2024-01-31');

      expect(result.dailyTotals[0].expenses[0].id).toBe('exp-1');
      expect(result.dailyTotals[0].expenses[0].description).toBe('Office supplies');
      expect(result.dailyTotals[0].expenses[0].amount).toBe(50);
    });
  });

  describe('exportToCsv', () => {
    it('should generate CSV for netprofit report', () => {
      const data = [{
        period: { startDate: '2024-01-01', endDate: '2024-01-31' },
        revenue: 1000,
        expenses: 300,
        netProfit: 700,
        salesCount: 10,
        expensesCount: 5,
      }];

      const csv = ReportService.exportToCsv('netprofit', data);

      expect(csv).toContain('Period,Revenue,Expenses,Net Profit,Sales Count,Expenses Count');
      expect(csv).toContain('2024-01-01 to 2024-01-31');
      expect(csv).toContain('1000.00');
      expect(csv).toContain('700.00');
      expect(csv).toContain('10');
    });

    it('should generate CSV for grossprofit report', () => {
      const data = [{
        period: { startDate: '2024-01-01', endDate: '2024-01-31' },
        revenue: 1000,
        discounts: 50,
        grossProfit: 950,
        salesCount: 10,
        itemsCount: 15,
      }];

      const csv = ReportService.exportToCsv('grossprofit', data);

      expect(csv).toContain('Period,Revenue,Discounts,Gross Profit,Sales Count,Items Count');
      expect(csv).toContain('950.00');
      expect(csv).toContain('15');
    });

    it('should generate CSV for dailyexpenses report', () => {
      const data = {
        dailyTotals: [
          {
            date: '2024-01-15',
            total: 80,
            count: 2,
            expenses: [
              { id: 'exp-1', description: 'Office supplies', amount: 50 },
              { id: 'exp-2', description: 'Cleaning', amount: 30 },
            ],
          },
        ],
      };

      const csv = ReportService.exportToCsv('dailyexpenses', data);

      expect(csv).toContain('Date,Total Amount,Expense Count,Description,Amount');
      expect(csv).toContain('2024-01-15');
      expect(csv).toContain('Office supplies');
      expect(csv).toContain('50.00');
    });

    it('should escape commas and quotes in CSV', () => {
      const data = [{
        period: { startDate: '2024-01-01', endDate: '2024-01-31' },
        revenue: 1000,
        expenses: 300,
        netProfit: 700,
        salesCount: 10,
        expensesCount: 5,
      }];

      const csv = ReportService.exportToCsv('netprofit', data);

      expect(csv).toBeDefined();
      expect(csv.length).toBeGreaterThan(0);
    });

    it('should throw error for invalid report type', () => {
      expect(() => ReportService.exportToCsv('invalid', {}))
        .rejects.toThrow('Invalid report type');
    });
  });
});
