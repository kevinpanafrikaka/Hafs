CREATE TABLE IF NOT EXISTS hafs_customers (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
 password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, residence TEXT, phone TEXT, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS hafs_signup (
 id TEXT PRIMARY KEY, email TEXT NOT NULL, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
 code_hash TEXT, proof_hash TEXT, tries INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hafs_signup_expiry ON hafs_signup (expires);
CREATE INDEX IF NOT EXISTS hafs_signup_proof ON hafs_signup (proof_hash);
CREATE TABLE IF NOT EXISTS hafs_customer_sessions (
 id_hash TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES hafs_customers(id) ON DELETE CASCADE,
 expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hafs_customer_session_expiry ON hafs_customer_sessions (expires);
CREATE TABLE IF NOT EXISTS hafs_customer_limits (
 id TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hafs_customer_limit_expiry ON hafs_customer_limits (expires);
