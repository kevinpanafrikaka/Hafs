CREATE TABLE IF NOT EXISTS hafs_customer_avatars (
 customer_id TEXT PRIMARY KEY REFERENCES hafs_customers(id) ON DELETE CASCADE,
 image_base64 TEXT NOT NULL CHECK(length(image_base64) BETWEEN 8 AND 131072)
);
