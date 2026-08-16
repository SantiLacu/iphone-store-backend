const fs = require('fs');
const path = require('path');
const pool = require('./config/database');

const migrationsDir = path.join(__dirname, 'migrations');

async function runMigrations() {
  console.log('Ejecutando migraciones...');

  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    try {
      console.log(`→ ${file}`);
      await pool.query(sql);
      console.log(`✓ ${file} completado`);
    } catch (err) {
      console.error(`✗ Error en ${file}:`, err.message);
    }
  }

  console.log('Migraciones completadas.');
  await pool.end();
}

runMigrations().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});
