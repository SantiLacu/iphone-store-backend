const InventoryService = require('../services/InventoryService');

const InventoryController = {
  recordMovement: async (req, res, next) => {
    try {
      const { product_id, quantity, type, reference_id } = req.body;
      const result = await InventoryService.recordMovement(product_id, quantity, type, reference_id);
      res.status(201).json({
        success: true,
        message: 'Movimiento de inventario registrado exitosamente',
        data: result
      });
    } catch (error) {
      next(error);
    }
  },

  getLowStock: async (req, res, next) => {
    try {
      const { threshold } = req.query;
      const lowStockProducts = await InventoryService.checkLowStock(threshold ? parseInt(threshold) : 1);
      res.json({
        success: true,
        data: lowStockProducts
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = InventoryController;
