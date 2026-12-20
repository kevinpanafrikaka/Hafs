-- Mot de passe oublié : codes de réinitialisation envoyés par e-mail (même principe que hafs_signup).
-- Ajout seul : aucune table existante n'est modifiée.
CREATE TABLE IF NOT EXISTS hafs_password_reset (
 id TEXT PRIMARY KEY,
 customer_id TEXT NOT NULL REFERENCES hafs_customers(id) ON DELETE CASCADE,
 code_hash TEXT, proof_hash TEXT, tries INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hafs_password_reset_expiry ON hafs_password_reset (expires);
CREATE INDEX IF NOT EXISTS hafs_password_reset_proof ON hafs_password_reset (proof_hash);
