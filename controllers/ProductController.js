const ProductService = require('../services/ProductService');

const ProductController = {
  create: async (req, res, next) => {
    try {
      const product = await ProductService.create(req.body);
      res.status(201).json({
        success: true,
        message: 'Producto creado exitosamente',
        data: product
      });
    } catch (error) {
      next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const product = await ProductService.getById(req.params.id);
      res.json({
        success: true,
        data: product
      });
    } catch (error) {
      next(error);
    }
  },

  list: async (req, res, next) => {
    try {
      const { category, forSales } = req.query;
      const products = await ProductService.list(category, forSales === 'true');
      res.json({
        success: true,
        data: products
      });
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const product = await ProductService.update(req.params.id, req.body);
      res.json({
        success: true,
        message: 'Producto actualizado exitosamente',
        data: product
      });
    } catch (error) {
      next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await ProductService.delete(req.params.id);
      res.json({
        success: true,
        message: 'Producto eliminado exitosamente'
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = ProductController;