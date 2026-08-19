const ReportService = require('../services/ReportService');
const Sale = require('../models/Sale');
const Expense = require('../models/Expense');

const ReportController = {
  getNetProfit: async (req, res, next) => {
    try {
      const { startDate, endDate } = req.query;
      const isManager = req.user.role === 'manager';

      if (isManager) {
        const report = await ReportService.getNetProfit(startDate, endDate);
        res.json({
          success: true,
          data: report
        });
      } else {
        const cashierSales = await Sale.findByCashierId(req.user.userId);
        const filteredSales = cashierSales.filter(sale => {
          const saleDate = new Date(sale.created_at);
          return saleDate >= new Date(startDate) && saleDate <= new Date(endDate);
        });

        const expenses = await Expense.findByDateRange(startDate, endDate);

        let totalRevenue = 0;
        let totalExpenses = 0;

        for (const sale of filteredSales) {
          totalRevenue += parseFloat(sale.total_amount);
        }

        for (const expense of expenses) {
          totalExpenses += parseFloat(expense.amount);
        }

        const netProfit = totalRevenue - totalExpenses;

        res.json({
          success: true,
          data: {
            revenue: totalRevenue,
            expenses: totalExpenses,
            netProfit,
            period: { startDate, endDate },
            salesCount: filteredSales.length,
            expensesCount: expenses.length,
            role: 'cashier',
            note: 'Mostrando datos a nivel de cajero para sus ventas únicamente'
          }
        });
      }
    } catch (error) {
      next(error);
    }
  },

  getGrossProfit: async (req, res, next) => {
    try {
      const { startDate, endDate } = req.query;
      const isManager = req.user.role === 'manager';

      if (isManager) {
        const report = await ReportService.getGrossProfit(startDate, endDate);
        res.json({
          success: true,
          data: report
        });
      } else {
        const cashierSales = await Sale.findByCashierId(req.user.userId);
        const filteredSales = cashierSales.filter(sale => {
          const saleDate = new Date(sale.created_at);
          return saleDate >= new Date(startDate) && saleDate <= new Date(endDate);
        });

        let totalRevenue = 0;
        let totalDiscounts = 0;
        let totalItems = 0;

        for (const sale of filteredSales) {
          totalRevenue += parseFloat(sale.total_amount);
        }

        const grossProfit = totalRevenue - totalDiscounts;

        res.json({
          success: true,
          data: {
            revenue: totalRevenue,
            discounts: totalDiscounts,
            grossProfit,
            period: { startDate, endDate },
            salesCount: filteredSales.length,
            itemsCount: totalItems,
            role: 'cashier',
            note: 'Mostrando datos a nivel de cajero para sus ventas únicamente'
          }
        });
      }
    } catch (error) {
      next(error);
    }
  },

  getDailyExpenses: async (req, res, next) => {
    try {
      const { startDate, endDate } = req.query;
      const report = await ReportService.getDailyExpenses(startDate, endDate);
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      next(error);
    }
  },

  exportReport: async (req, res, next) => {
    try {
      const { reportType, startDate, endDate } = req.query;
      let normalizedType = reportType.toLowerCase().replace(/[-_]/g, '');

      let data;

      switch (normalizedType) {
        case 'netprofit':
          data = [await ReportService.getNetProfit(startDate, endDate)];
          break;

        case 'grossprofit':
          data = [await ReportService.getGrossProfit(startDate, endDate)];
          break;

        case 'dailyexpenses':
          data = await ReportService.getDailyExpenses(startDate, endDate);
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Tipo de reporte inválido. Debe ser uno de: netprofit, grossprofit, dailyexpenses'
          });
      }

      const csvContent = ReportService.exportToCsv(reportType, data);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${reportType}_report.csv`);
      res.send(csvContent);
    } catch (error) {
      next(error);
    }
  },

  // Export complete sales history to CSV (row per product)
  exportSalesHistory: async (req, res, next) => {
    try {
      const csvContent = await ReportService.exportSalesHistoryToCsv();

      const filename = `historico_ventas_${new Date().toISOString().split('T')[0]}.csv`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csvContent);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = ReportController;
