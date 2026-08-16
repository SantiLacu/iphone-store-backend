const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function runMigrations() {
  console.log('Ejecutando migraciones...');

  const migrationsDir = path.join(__dirname, '../migrations');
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
      if (err.code === '42P07' || err.message.includes('already exists')) {
        console.log(`⚠ ${file} ya existe - omitido`);
      } else {
        console.error(`✗ Error en ${file}:`, err.message);
      }
    }
  }

  console.log('Migraciones completadas.');
}

module.exports = runMigrations;
