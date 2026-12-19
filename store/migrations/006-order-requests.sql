-- Apply to the isolated recipe database only after verification.
-- Existing orders and test orders are preserved.
ALTER TABLE orders ADD COLUMN customer_email TEXT;
ALTER TABLE orders ADD COLUMN customer_id TEXT REFERENCES hafs_customers(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN request_fingerprint TEXT;
CREATE INDEX IF NOT EXISTS orders_customer_created ON orders(customer_id, created_at DESC);
