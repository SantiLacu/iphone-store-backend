/**
 * Simple database migration runner
 * Run with: node scripts/run-migrations.js
 */

const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

async function runMigrations() {
  console.log('🔄 Running database migrations...\n');

  try {
    // Ensure migrations table exists to track executed migrations
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Get list of already executed migrations
    const { rows: executedMigrations } = await pool.query(
      'SELECT filename FROM schema_migrations ORDER BY id'
    );
    const executedFiles = new Set(executedMigrations.map((m) => m.filename));

    // Read migration files
    const migrationFiles = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    if (migrationFiles.length === 0) {
      console.log('✅ No migrations to run');
      return;
    }

    let executedCount = 0;

    for (const filename of migrationFiles) {
      if (executedFiles.has(filename)) {
        console.log(`⏭️  Skipping (already executed): ${filename}`);
        continue;
      }

      const filepath = path.join(MIGRATIONS_DIR, filename);
      const sql = fs.readFileSync(filepath, 'utf8');

      console.log(`📝 Executing: ${filename}`);

      try {
        await pool.query(sql);
        await pool.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [
          filename,
        ]);
        console.log(`✅ Completed: ${filename}\n`);
        executedCount++;
      } catch (error) {
        console.error(`❌ Failed: ${filename}`);
        console.error(error.message);
        throw error;
      }
    }

    console.log(`\n✅ All migrations completed! (${executedCount} executed)`);
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    process.exit(1);
  }
}

// Export for use as module
module.exports = runMigrations;

// Run directly if executed from command line
if (require.main === module) {
  runMigrations().then(() => {
    pool.end();
  }).catch(() => {
    pool.end();
    process.exit(1);
  });
}
