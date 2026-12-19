ALTER TABLE hafs_shop_admins ADD COLUMN editor_username TEXT REFERENCES users(username);
