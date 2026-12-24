-- Partenaires affichés sur l'accueil de la vitrine, gérés dans l'admin (onglet Partenaires).
-- Ajout seul : aucune table existante n'est modifiée.
CREATE TABLE IF NOT EXISTS partners (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 note TEXT NOT NULL DEFAULT '',
 url TEXT NOT NULL DEFAULT '',
 logo TEXT NOT NULL,
 visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0,1)),
 rev INTEGER NOT NULL DEFAULT 1,
 created_at INTEGER NOT NULL,
 edited_by TEXT REFERENCES users(username)
);
-- Premier partenaire de HAFS (24/12/2026). Son logo est un fichier du site, pas un envoi de l'admin.
INSERT OR IGNORE INTO partners (id,name,note,url,logo,visible,created_at)
VALUES ('toutpret','ToutPrêt','Vos achats en Europe, livrés en Guinée et au Sénégal.','https://toutpretgn.com/','/assets/partenaire-toutpret.png',1,1798114800);
