const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Expense = require('../models/Expense');

const clients = new Map();

const DashboardController = {
  getTodaySummary: async (req, res, next) => {
    try {
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);

      const startStr = startOfDay.toISOString().split('T')[0];
      const endStr = endOfDay.toISOString().split('T')[0];

      const sales = await Sale.findByDateRange(startStr, endStr);

      let totalRevenue = 0;
      sales.forEach((sale) => {
        totalRevenue += parseFloat(sale.total_amount);
      });

      const salesCount = sales.length;
      const averageTicket = salesCount > 0 ? totalRevenue / salesCount : 0;

      const allProducts = await Product.findAll();
      const lowStockCount = allProducts.filter(
        (p) => p.stock_quantity <= p.reorder_point
      ).length;

      res.json({
        success: true,
        data: {
          date: startStr,
          revenue: parseFloat(totalRevenue.toFixed(2)),
          salesCount,
          averageTicket: parseFloat(averageTicket.toFixed(2)),
          lowStockCount,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  streamUpdates: (req, res, next) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');

    const clientId = Date.now().toString();
    clients.set(clientId, { req, res });

    const sendUpdate = (data) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    res.write(`retry: 5000\n\n`);
    sendUpdate({ type: 'connected', clientId });

    req.on('close', () => {
      clients.delete(clientId);
      res.end();
    });

    req.on('error', () => {
      clients.delete(clientId);
    });
  },

  broadcast(data) {
    clients.forEach(({ res }, clientId) => {
      try {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      } catch (err) {
        clients.delete(clientId);
      }
    });
  },
};

module.exports = DashboardController;
