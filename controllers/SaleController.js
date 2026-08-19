const SaleService = require('../services/SaleService');
const DashboardController = require('../controllers/DashboardController');

const SaleController = {
  create: async (req, res, next) => {
    try {
      const saleData = {
        ...req.body,
        cashier_id: req.user.userId
      };
      const sale = await SaleService.createSale(saleData);
      // Broadcast the new sale to all connected SSE clients so metrics update in real-time
      DashboardController.broadcast({
        type: 'saleCreated',
        sale: sale
      });
      res.status(201).json({
        success: true,
        message: 'Venta creada exitosamente',
        data: sale
      });
    } catch (error) {
      next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const sale = await SaleService.getById(req.params.id);
      if (!sale) {
        return res.status(404).json({
          success: false,
          message: 'Venta no encontrada'
        });
      }
      res.json({
        success: true,
        data: sale
      });
    } catch (error) {
      next(error);
    }
  },

  list: async (req, res, next) => {
    try {
      const isManager = req.user.role === 'manager';
      let sales;

      if (isManager) {
        sales = await SaleService.list();
      } else {
        sales = await SaleService.findByCashier(req.user.userId);
      }

      res.json({
        success: true,
        data: sales
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = SaleController;
