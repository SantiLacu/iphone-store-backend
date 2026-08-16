const Joi = require('joi');

const validation = (schema, source = 'body') => {
  return (req, res, next) => {
    const data = req[source];
    const { error, value } = schema.validate(data, {
      allowUnknown: true,
      stripUnknown: true
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validación fallida',
        errors: error.details.map(detail => detail.message),
        data: source === 'query' ? req.query : req.body
      });
    }

    req[source] = value;
    next();
  };
};

module.exports = validation;
