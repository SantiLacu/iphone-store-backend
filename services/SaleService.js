const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const InventoryMovement = require('../models/InventoryMovement');

function _generateSaleNumber() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000 + 1000).toString();
  const num = `V${y}${m}${d}${rand}`;
  return num.slice(0, 20);
}

const SaleService = {
  // Create a complete sale with items and inventory updates
  createSale: async (saleData) => {
    const { cashier_id, total_amount, payment_method, exchange_phone, items } = saleData;

    // Validate and fix sale_number length (max 20 chars per database schema)
    // Always generate automatic sale number for safety - VARCHAR(20) limit
    let sale_number = saleData.sale_number;
    // Debug: log what we're receiving
    console.log('SaleService: sale_data received keys:', Object.keys(saleData));
    console.log('SaleService: sale_number value:', sale_number, 'type:', typeof sale_number);

    // Ensure sale_number is always valid before insertion
    // If undefined, empty, or too long, generate a new auto number
    if (!sale_number || typeof sale_number !== 'string' || sale_number.trim().length === 0 || sale_number.length > 20) {
      sale_number = _generateSaleNumber();
      console.log('SaleService: Generated automatic sale_number (replaced invalid):', sale_number, 'length:', sale_number.length);
    } else if (sale_number.length <= 20 && sale_number.length >= 3) {
      // Valid sale number - truncate to max 20 chars for safety
      sale_number = sale_number.substring(0, 20);
      console.log('SaleService: Using passed sale_number (truncated):', sale_number);
    } else {
      // Fallback: generate auto number if length is between 1-2 but not valid
      sale_number = _generateSaleNumber();
      console.log('SaleService: Generated automatic sale_number (fallback):', sale_number);
    }

    // Debug: log all field values and lengths before insertion
    console.log('SaleService: About to create sale with the following fields:');
    console.log('  - sale_number:', sale_number, 'length:', sale_number.length);
    console.log('  - cashier_id:', cashier_id);
    console.log('  - total_amount:', total_amount);
    console.log('  - payment_method:', payment_method, 'type:', typeof payment_method);
    console.log('  - exchange_phone:', JSON.stringify(exchange_phone));

    // Validate required fields
    if (!cashier_id) {
      throw new Error('Se requiere ID de cajero');
    }

    // Ensure total_amount is a number
    const totalAmountValue = parseFloat(total_amount);

    // Ensure payment_method is a valid string and within DB limits (VARCHAR(50))
    const safePaymentMethod = typeof payment_method === 'string' ? payment_method.trim().slice(0, 50) : '';
    if (!safePaymentMethod) {
      throw new Error('Se requiere método de pago');
    }

    if (!items || items.length === 0) {
      throw new Error('La venta debe tener al menos un artículo');
    }

    // Hard guard: sale_number must never exceed 20 chars
    if (!sale_number || sale_number.length > 20) {
      throw new Error(`sale_number inválido (longitud ${sale_number ? sale_number.length : 0}), imposible continuar`);
    }

    // Start transaction process
    try {
      // Parse exchange_phone format: "phone_model:discount_price" or null
      let exchangePhoneValue = exchange_phone;
      if (exchange_phone && typeof exchange_phone === 'string') {
        // Truncar a 100 caracteres si es necesario (VARCHAR(100) en DB)
        exchangePhoneValue = exchange_phone.length > 100
          ? exchange_phone.substring(0, 100)
          : exchange_phone;
        if (exchangePhoneValue.includes(':')) {
          const [model, price] = exchangePhoneValue.split(':');
          exchangePhoneValue = { model, discount_price: parseFloat(price) };
        } else {
          exchangePhoneValue = null;
        }
      }

      // Create the sale
      const sale = await Sale.create({
        sale_number,
        cashier_id,
        total_amount: totalAmountValue,
        payment_method: safePaymentMethod,
        exchange_phone: exchangePhoneValue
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
          discount_amount: item.discount_amount || 0,
          cost: item.cost
        });

        calculatedTotal += saleItem.quantity * saleItem.unit_price - saleItem.discount_amount;
      }

      return await Sale.findById(sale.id);

    } catch (error) {
      console.error('SaleService: Error creating sale:', error.message);
      console.error('SaleError: sale_number was:', sale_number, 'length:', sale_number ? sale_number.length : 'N/A');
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
      throw new Error('El descuento por intercambio no puede exceder el total de la venta');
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