CREATE TABLE IF NOT EXISTS hafs_shop_admins (
 customer_id TEXT PRIMARY KEY REFERENCES hafs_customers(id) ON DELETE CASCADE
);
ALTER TABLE test_orders ADD COLUMN customer_id TEXT REFERENCES hafs_customers(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS hafs_customer_order_lookup ON test_orders(customer_id,created_at DESC,reference DESC);
