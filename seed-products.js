const pool = require('./config/database');

const products = [
  {
    name: 'iPhone 15 Pro',
    category: 'phone_new',
    sku: 'IP15P-128',
    price: 1299.99,
    stock_quantity: 5,
    reorder_point: 1,
    image_url: null,
  },
  {
    name: 'iPhone 15 Pro Max',
    category: 'phone_new',
    sku: 'IP15PM-256',
    price: 1599.99,
    stock_quantity: 3,
    reorder_point: 2,
    image_url: null,
  },
  {
    name: 'iPhone 14',
    category: 'phone_used',
    sku: 'IP14-128-U',
    price: 799.99,
    stock_quantity: 8,
    reorder_point: 2,
    image_url: null,
  },
  {
    name: 'AirPods Pro 2',
    category: 'accessory',
    sku: 'APP2',
    price: 249.99,
    stock_quantity: 20,
    reorder_point: 5,
    image_url: null,
  },
  {
    name: 'Cargador Inalámbrico',
    category: 'accessory',
    sku: 'CHG-WIRELESS',
    price: 59.99,
    stock_quantity: 15,
    reorder_point: 3,
    image_url: null,
  },
];

async function seed() {
  try {
    console.log('Insertando productos de prueba...');
    const client = await pool.connect();

    for (const p of products) {
      try {
        await client.query(
          'INSERT INTO products (id, name, category, sku, price, stock_quantity, reorder_point, image_base64, created_at) VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, NOW())',
          [p.name, p.category, p.sku, p.price, p.stock_quantity, p.reorder_point, p.image_url]
        );
        console.log(`✓ ${p.name} (${p.sku}) - $${p.price} stock:${p.stock_quantity}`);
      } catch (err) {
        if (err.code === '23505') {
          console.log(`⚠ ${p.sku} ya existe - omitido`);
        } else {
          console.error(`✗ Error ${p.sku}:`, err.message);
        }
      }
    }

    console.log('\nProductos de prueba insertados.');
    client.release();
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error fatal:', err.message);
    process.exit(1);
  }
}

seed();
