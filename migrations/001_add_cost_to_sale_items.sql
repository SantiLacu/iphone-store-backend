-- Migration: Add cost column to sale_items table
-- Created: 2026-08-19

-- Add cost column to track the cost price at the time of sale
ALTER TABLE sale_items
ADD COLUMN IF NOT EXISTS cost DECIMAL(10, 2) DEFAULT 0;

-- Update existing records to set cost from product's current cost or leave as 0
-- Note: This won't have historical accuracy for existing sales, but prevents NULL values
UPDATE sale_items
SET cost = 0
WHERE cost IS NULL;
