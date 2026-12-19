# Reprendre la boutique de recette dans Codex

Cette archive contient la copie de travail disponible de la boutique de recette et de son administration intégrée. Ce n'est ni le dossier de la vitrine ni la configuration déployée de production.

- Décompresser et ouvrir le dossier `boutique-recette` dans Codex.
- `npm ci`, puis `npm run dev` pour l'interface ou `npm run build` pour compiler. Le serveur Vite ne fournit pas à lui seul les API Worker nécessaires au parcours complet.
- `src/`: boutique ; `worker/index.js`: point d'entrée Worker ; `worker/orders.js`: commandes ; `public/admin-ui/`: interface d'administration ; `migrations/`: scripts SQL ; `design/`: tests et leurs exemples concernés.
- La copie ne contient pas de configuration Wrangler. Valider la configuration et les bindings du Worker de recette avant tout déploiement ; ne pas utiliser les ressources de production.
- Le test d'authentification utilise Miniflare et des migrations auxiliaires d'un ancien projet admin, non fournies ici. Le build Vite a été vérifié ; l'exécution autonome de tous les tests Worker n'a pas été vérifiée.
- `dist/`, `node_modules/`, captures de référence, données Cloudflare, secrets et historique Git ne sont pas inclus. Le README original contient des notes historiques ; ne pas le prendre comme description exacte de la version déployée.
