-- Add new columns to orders table for controller order creation feature

-- Add new columns if they don't exist
ALTER TABLE orders ADD COLUMN IF NOT EXISTS title VARCHAR(200);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_location TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_code_visible BOOLEAN DEFAULT TRUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_delivery_code VARCHAR(10);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON orders(created_by);
CREATE INDEX IF NOT EXISTS idx_orders_title ON orders(title);
CREATE INDEX IF NOT EXISTS idx_orders_pickup_location ON orders(pickup_location);

-- Update existing orders to have default values for new columns
UPDATE orders SET 
  qr_code_visible = TRUE,
  title = 'Legacy Order',
  description = 'Order created before controller order creation feature'
WHERE title IS NULL;