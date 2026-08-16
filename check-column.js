const pool = require('./config/database');

(async () => {
  try {
    const res = await pool.query(
      "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'image_url'"
    );
    if (res.rows.length > 0) {
      console.log('✅ Columna image_url existe:');
      console.log('  data_type:', res.rows[0].data_type);
      console.log('  is_nullable:', res.rows[0].is_nullable);
    } else {
      console.log('❌ Columna image_url NO existe. Aplicando migración...');
      await pool.query('ALTER TABLE products ADD COLUMN image_url VARCHAR(500) NULL');
      console.log('✅ Migración aplicada manualmente');
    }
    await pool.end();
    process.exit(0);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
})();
