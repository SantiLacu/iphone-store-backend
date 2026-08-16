const PaymentService = {
  // Valid payment methods
  validPaymentMethods: ['cash_ars', 'cash_usd', 'mercadopago', 'other_wallet'],

  // Validate payment method
  validatePaymentMethod: (method) => {
    if (!method) {
      return {
        valid: false,
        error: 'Se requiere método de pago'
      };
    }

    const normalizedMethod = method.toLowerCase().trim();

    if (PaymentService.validPaymentMethods.includes(normalizedMethod)) {
      return {
        valid: true,
        method: normalizedMethod
      };
    }

    return {
      valid: false,
      error: `Método de pago inválido. Debe ser uno de: ${PaymentService.validPaymentMethods.join(', ')}`
    };
  },

  // Get all valid payment methods
  getValidPaymentMethods: () => {
    return PaymentService.validPaymentMethods;
  },

  // Process payment for a sale
  processPayment: async (saleId, paymentMethod, amount, exchangePhone = null) => {
    const validation = PaymentService.validatePaymentMethod(paymentMethod);

    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return {
      saleId,
      paymentMethod: validation.method,
      amount,
      exchangePhone,
      status: 'processed'
    };
  },

  // Refund payment
  refundPayment: async (saleId, paymentMethod, amount) => {
    const validation = PaymentService.validatePaymentMethod(paymentMethod);

    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return {
      saleId,
      paymentMethod: validation.method,
      amount,
      status: 'refunded'
    };
  }
};

module.exports = PaymentService;
