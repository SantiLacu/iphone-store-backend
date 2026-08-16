const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const InventoryMovement = require('../models/InventoryMovement');

const SaleService = {
  // Create a complete sale with items and inventory updates
  createSale: async (saleData) => {
    const { cashier_id, total_amount, payment_method, exchange_phone, items, sale_number } = saleData;

    // Validate required fields
    if (!cashier_id) {
      throw new Error('Se requiere ID de cajero');
    }

    if (!payment_method) {
      throw new Error('Se requiere método de pago');
    }

    if (!items || items.length === 0) {
      throw new Error('La venta debe tener al menos un artículo');
    }

    // Validate each item
    for (const item of items) {
      if (!item.product_id) {
        throw new Error('Se requiere ID de producto para el artículo de venta');
      }

      if (!item.quantity || item.quantity <= 0) {
        throw new Error('La cantidad debe ser un número positivo');
      }

      if (!item.unit_price || item.unit_price < 0) {
        throw new Error('El precio unitario no puede ser negativo');
      }

      if (item.discount_amount !== undefined && item.discount_amount < 0) {
        throw new Error('El monto del descuento no puede ser negativo');
      }
    }

    // Start transaction process
    try {
      // Create the sale
      const sale = await Sale.create({
        sale_number,
        cashier_id,
        total_amount,
        payment_method,
        exchange_phone
      });

      let calculatedTotal = 0;

      // Process each item
      for (const item of items) {
        // Create sale item (this also handles stock update and inventory movement)
        const saleItem = await SaleItem.create({
          sale_id: sale.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_amount: item.discount_amount || 0
        });

        calculatedTotal += saleItem.quantity * saleItem.unit_price - saleItem.discount_amount;
      }

      return await Sale.findById(sale.id);

    } catch (error) {
      throw new Error(`Error al crear venta: ${error.message}`);
    }
  },

  // Apply trade-in discount to a sale
  applyTradeInDiscount: async (saleId, phoneDetails, discountPrice) => {
    // Validate inputs
    if (!saleId) {
      throw new Error('Se requiere ID de venta');
    }

    if (!phoneDetails) {
      throw new Error('Se requieren detalles del teléfono');
    }

    if (typeof discountPrice !== 'number' || discountPrice < 0) {
      throw new Error('El precio de descuento debe ser un número no negativo');
    }

    // Find the sale
    const sale = await Sale.findById(saleId);
    if (!sale) {
      throw new Error('Venta no encontrada');
    }

    // Find sale items
    const saleItems = await SaleItem.findBySaleId(saleId);
    if (!saleItems || saleItems.length === 0) {
      throw new Error('La venta no tiene artículos');
    }

    // Update sale total with trade-in discount
    const newTotalAmount = sale.total_amount - discountPrice;

    if (newTotalAmount < 0) {
      throw new Error('El descuento por intercambio no puede excedir el total de la venta');
    }

    const updatedSale = await Sale.updatePaymentMethod(saleId, sale.payment_method, sale.exchange_phone);

    return {
      sale: updatedSale,
      tradeInDiscount: discountPrice,
      phoneDetails
    };
  },

  // Get sale by ID
  getById: async (id) => {
    return await Sale.findById(id);
  },

  // List all sales
  list: async () => {
    return await Sale.findAll();
  },

  // Find sales by cashier
  findByCashier: async (cashierId) => {
    return await Sale.findByCashierId(cashierId);
  },

  // Find sales by date range
  findByDateRange: async (startDate, endDate) => {
    return await Sale.findByDateRange(startDate, endDate);
  }
};

module.exports = SaleService;
