const AuthService = require('../services/AuthService');

const AuthController = {
  register: async (req, res, next) => {
    try {
      const { email, password, role } = req.body;
      const result = await AuthService.register(email, password, role);
      res.status(201).json({
        success: true,
        message: 'Usuario registrado exitosamente',
        data: result
      });
    } catch (error) {
      next(error);
    }
  },

  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      res.json({
        success: true,
        message: 'Inicio de sesión exitoso',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = AuthController;
