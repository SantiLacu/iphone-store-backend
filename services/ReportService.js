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

  // Get gross profit (revenue - item costs)
  getGrossProfit: async (startDate, endDate) => {
    // Get all sales in date range
    const sales = await Sale.findByDateRange(startDate, endDate);
    let totalRevenue = 0;
    let totalCosts = 0;
    let totalItems = 0;

    for (const sale of sales) {
      totalRevenue += parseFloat(sale.total_amount);

      // Get sale items to calculate costs
      const items = await SaleItem.findBySaleId(sale.id);

      for (const item of items) {
        totalItems++;
        // Use the cost snapshot from the sale item (capturado al momento de la venta)
        // Si no hay costo registrado, mostramos como "sin datos" en lugar de asumir 0
        const itemCost = item.cost !== undefined && item.cost !== null ? parseFloat(item.cost) : null;
        if (itemCost !== null) {
          totalCosts += itemCost * item.quantity;
        }
        // Si itemCost es null, no lo includo en el total de costos para no distorsionar
      }
    }

    // Calcular gross profit solo si hay datos de costo
    let grossProfit;
    if (totalItems > 0 && totalCosts > 0) {
      grossProfit = totalRevenue - totalCosts;
    } else {
      // No hay datos de costo suficientes - retornamos null y la UI lo mostrará como "sin datos"
      grossProfit = null;
    }

    return {
      revenue: totalRevenue,
      costs: totalCosts,
      grossProfit,  // Puede ser null si no hay datos de costo
      period: { startDate, endDate },
      salesCount: sales.length,
      itemsCount: totalItems,
      hasCostData: totalCosts > 0  // Flag para la UI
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
        headers = ['Periodo', 'Ingresos', 'Costos', 'Utilidad Bruta', 'Conteo de Ventas', 'Conteo de Artículos', 'Tiene Datos de Costo'];
        rows = data.map(item => [
          `${item.period.startDate} a ${item.period.endDate}`,
          item.revenue.toFixed(2),
          item.costs.toFixed(2),
          item.grossProfit !== null ? item.grossProfit.toFixed(2) : 'Sin datos',
          item.salesCount,
          item.itemsCount,
          item.hasCostData ? 'Sí' : 'No'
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
  },

  // Export complete sales history with items (row per product)
  // Returns: Array of sale items with cost snapshot for CSV export
  getSalesHistory: async () => {
    // Get ALL sales with items - NO date filter for complete history
    const query = `
      SELECT
        s.id as sale_id,
        s.created_at,
        s.sale_number,
        si.product_id,
        si.quantity,
        si.unit_price,
        si.cost as cost_snapshot,
        p.name as product_name,
        p.sku
      FROM sales s
      JOIN sale_items si ON s.id = si.sale_id
      JOIN products p ON si.product_id = p.id
      ORDER BY s.created_at DESC, si.id ASC;
    `;

    const pool = require('../config/database');
    const result = await pool.query(query);
    return result.rows;
  },

  // Export sales history to CSV with columns: Fecha, Producto, Costo, Precio, Ganancia
  exportSalesHistoryToCsv: async () => {
    const items = await ReportService.getSalesHistory();

    // Headers: Fecha, Producto, Costo, Precio, Ganancia
    const headers = ['Fecha', 'Producto', 'Costo', 'Precio', 'Ganancia'];
    const rows = [];

    for (const item of items) {
      const fecha = new Date(item.created_at).toLocaleDateString('es-AR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });

      const producto = item.product_name || 'Producto desconocido';

      // Cost snapshot from sale moment (may be null for historical sales before Phase 4)
      const costoRaw = item.cost_snapshot !== null && item.cost_snapshot !== undefined
        ? parseFloat(item.cost_snapshot)
        : null;

      const precioRaw = parseFloat(item.unit_price);

      // Format values - show N/D for historic sales without cost data
      const costo = costoRaw !== null ? costoRaw.toFixed(2) : 'N/D';
      const precio = precioRaw.toFixed(2);

      // Calculate profit only if we have valid cost data
      // For multiple quantity items: unit profit = unit_price - unit_cost
      let ganancia;
      if (costoRaw !== null) {
        const unitProfit = precioRaw - costoRaw;
        ganancia = unitProfit.toFixed(2);
      } else {
        ganancia = 'N/D';
      }

      rows.push([fecha, producto, costo, precio, ganancia]);
    }

    // Create CSV with UTF-8 BOM for Excel compatibility
    const bom = '\uFEFF';
    const csvRows = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        const cellStr = String(cell);
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return '"' + cellStr.replace(/"/g, '""') + '"';
        }
        return cellStr;
      }).join(','))
    ];

    return bom + csvRows.join('\n');
  }
};

module.exports = ReportService;
