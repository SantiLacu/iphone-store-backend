-- Migration 007: Add cost_price to sale_items table
ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS cost_price DECIMAL(10,2) NOT NULL DEFAULT 0.00;