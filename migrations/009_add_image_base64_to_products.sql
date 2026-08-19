-- Migration 009: Add image_base64 column to products table
-- Stores base64-encoded images (resized and compressed on frontend)
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_base64 TEXT NULL DEFAULT NULL;
