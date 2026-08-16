const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const Expense = require('../models/Expense');

const ReportService = {
  // Get net profit (revenue - expenses)
  getNetProfit: async (startDate, endDate) => {
    // Get revenue (total from sales)
    const sales = await Sale.findByDateRange(startDate, endDate);
    let totalRevenue = 0;

    for (const sale of sales) {
      totalRevenue += parseFloat(sale.total_amount);
    }

    // Get expenses
    const expenses = await Expense.findByDateRange(startDate, endDate);
    let totalExpenses = 0;

    for (const expense of expenses) {
      totalExpenses += parseFloat(expense.amount);
    }

    const netProfit = totalRevenue - totalExpenses;

    return {
      revenue: totalRevenue,
      expenses: totalExpenses,
      netProfit,
      period: { startDate, endDate },
      salesCount: sales.length,
      expensesCount: expenses.length
    };
  },

  // Get gross profit (revenue - item discounts)
  getGrossProfit: async (startDate, endDate) => {
    // Get all sales in date range
    const sales = await Sale.findByDateRange(startDate, endDate);
    let totalRevenue = 0;
    let totalDiscounts = 0;
    let totalItems = 0;

    for (const sale of sales) {
      totalRevenue += parseFloat(sale.total_amount);

      // Get sale items to calculate discounts
      const items = await SaleItem.findBySaleId(sale.id);

      for (const item of items) {
        totalItems++;
        totalDiscounts += parseFloat(item.discount_amount || 0);
      }
    }

    const grossProfit = totalRevenue - totalDiscounts;

    return {
      revenue: totalRevenue,
      discounts: totalDiscounts,
      grossProfit,
      period: { startDate, endDate },
      salesCount: sales.length,
      itemsCount: totalItems
    };
  },

  // Get daily expenses
  getDailyExpenses: async (startDate, endDate) => {
    const expenses = await Expense.findByDateRange(startDate, endDate);

    // Group by date
    const dailyExpenses = {};

    for (const expense of expenses) {
      if (!dailyExpenses[expense.expense_date]) {
        dailyExpenses[expense.expense_date] = {
          date: expense.expense_date,
          total: 0,
          count: 0,
          expenses: []
        };
      }

      dailyExpenses[expense.expense_date].total += parseFloat(expense.amount);
      dailyExpenses[expense.expense_date].count++;
      dailyExpenses[expense.expense_date].expenses.push({
        id: expense.id,
        description: expense.description,
        amount: expense.amount
      });
    }

    // Convert to array and sort by date
    const result = Object.values(dailyExpenses).sort((a, b) => new Date(a.date) - new Date(b.date));

    return {
      dailyTotals: result,
      totalExpenses: result.reduce((sum, day) => sum + day.total, 0),
      totalCount: result.reduce((sum, day) => sum + day.count, 0),
      period: { startDate, endDate }
    };
  },

  // Export report to CSV
  exportToCsv: (reportType, data) => {
    let headers = [];
    let rows = [];

    switch (reportType.toLowerCase()) {
      case 'netprofit':
        headers = ['Periodo', 'Ingresos', 'Gastos', 'Utilidad Neta', 'Conteo de Ventas', 'Conteo de Gastos'];
        rows = data.map(item => [
          `${item.period.startDate} a ${item.period.endDate}`,
          item.revenue.toFixed(2),
          item.expenses.toFixed(2),
          item.netProfit.toFixed(2),
          item.salesCount,
          item.expensesCount
        ]);
        break;

      case 'grossprofit':
        headers = ['Periodo', 'Ingresos', 'Descuentos', 'Utilidad Bruta', 'Conteo de Ventas', 'Conteo de Artículos'];
        rows = data.map(item => [
          `${item.period.startDate} a ${item.period.endDate}`,
          item.revenue.toFixed(2),
          item.discounts.toFixed(2),
          item.grossProfit.toFixed(2),
          item.salesCount,
          item.itemsCount
        ]);
        break;

      case 'dailyexpenses':
        headers = ['Fecha', 'Monto Total', 'Conteo de Gastos', 'Descripción', 'Monto'];
        rows = [];
        data.dailyTotals.forEach(day => {
          day.expenses.forEach(expense => {
            rows.push([
              day.date,
              day.total.toFixed(2),
              day.count,
              expense.description,
              expense.amount.toFixed(2)
            ]);
          });
        });
        break;

      default:
        throw new Error('Tipo de reporte inválido. Debe ser uno de: netprofit, grossprofit, dailyexpenses');
    }

    // Create CSV content
    const csvRows = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        // Escape quotes and wrap in quotes if contains commas or quotes
        const cellStr = String(cell);
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return '"' + cellStr.replace(/"/g, '""') + '"';
        }
        return cellStr;
      }).join(','))
    ];

    return csvRows.join('\n');
  }
};

module.exports = ReportService;
