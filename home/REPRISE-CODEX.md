# Vitrine HAFS : copie de déploiement
Décompresse l’archive et ouvre le dossier `home` dans Codex.

- `worker.js` : point d’entrée du Worker Cloudflare home.
- `dist/index.html`, `dist/assets/`, `dist/fonts/` : interface compilée, styles, médias et polices.
- `manifest.json` : empreintes et tailles des fichiers statiques publiés.
- Cette archive ne contient pas les composants React d’origine ni un projet npm à recompiler.
- Le Worker utilise un binding `ASSETS` pour servir `dist/` et un binding de service `STORE` vers le Worker `store`, qui lui fournit le catalogue et ses images. Aucune base de données, aucun compte, aucun secret n’est inclus. Pour tester hors production, utilise un catalogue fictif ou le service de recette.
- Le correctif d’espacement nom/description reste à faire. Dans la feuille CSS référencée par `dist/index.html`, repère `#collection .perfume-card h3`. Ne modifie pas la boutique pour ce correctif. Une modification de fichier statique doit être suivie d’une régénération du manifeste avant publication.
