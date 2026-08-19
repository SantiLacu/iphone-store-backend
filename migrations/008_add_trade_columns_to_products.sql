-- Migration 008: Add trade-in columns to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS condition VARCHAR(20) NOT NULL DEFAULT 'nuevo';
ALTER TABLE products ADD COLUMN IF NOT EXISTS battery_percentage INTEGER NULL DEFAULT NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS usage_time VARCHAR(50) NULL DEFAULT NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS trade_customer_name VARCHAR(255) NULL DEFAULT NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS trade_customer_phone VARCHAR(50) NULL DEFAULT NULL;

-- Set default condition='nuevo' for existing rows (already set by DEFAULT, but explicit for clarity)
UPDATE products SET condition = 'nuevo' WHERE condition IS NULL;