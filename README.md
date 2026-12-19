# HAFS — projet unifié

Ce dépôt rassemble les deux applications de HAFS dans une seule base de travail.

- `home/` : copie de déploiement de la vitrine actuelle (Worker et interface compilée `dist/`). Les sources React originales et la configuration de compilation ne sont pas fournies ; `dist/` est volontairement versionné.
- `store/` : sources de la boutique de recette et de l'administration intégrée, avec la première étape du module de demandes de commande. Cette copie ne doit pas être considérée comme le code exact du Store de production.

## Développement local

Dans `store/`, exécuter `npm ci`, puis `npm run dev` ou `npm run build`. Le serveur Vite seul ne fournit pas les API Workers. Le test autonome du module de commandes est `node design/test-order-requests.mjs` (Node.js 22). Voir `store/ETAPE-01-COMMANDES.md` pour les limites et les migrations.

## Environnements

- Vitrine : `home.hafsa.workers.dev`, Worker `home`, service binding `STORE` vers le catalogue de production.
- Boutique : `store.hafsa.workers.dev`, Worker `store`, base et médias propres à la production.
- Recette : `boutique-recette.hafsa.workers.dev`, Worker et ressources D1/R2 distincts.

Les configurations Wrangler d'origine ne sont pas fournies. `home/wrangler.jsonc` a été reconstitué le 19/12/2026 ; la configuration de `store/` reste à reconstituer et vérifier avant tout déploiement. Le mode `ORDER_REQUESTS_TEST=enabled` est réservé à la recette ; ne pas l'activer sur la production. Les valeurs des secrets ne sont pas versionnées. Pour les e-mails de recette, configurer `BREVO_SENDER_EMAIL` (adresse d'expédition autorisée) et le secret `BREVO_API_KEY` si cette fonctionnalité est utilisée. Aucun envoi automatique n'est activé par cette unification.

Aucune CI/CD n'est ajoutée. Ne pas associer directement la branche principale à un déploiement de production sans validation. Les versions actuelles en ligne restent inchangées.

## État de reprise

L'unification conserve le design existant, le catalogue et les fonctionnalités des archives fournies. La demande de commande V1 a été testée localement côté serveur ; la compilation React et les tests dans un navigateur restent à réaliser. Le correctif de l'espacement des cartes de la vitrine n'est pas inclus.

## Déploiement automatique (Cloudflare Workers Builds)

- Worker `home` relié à ce dépôt, branche de production `main`.
- Répertoire racine `home`, aucune commande de build (interface déjà compilée), déploiement `npx wrangler deploy`.
- Retour arrière : onglet Déploiements du Worker `home` dans Cloudflare (version manuelle de référence avant l'automatisation : `f7f925d1`).
- Worker `store` : non relié au dépôt. `store/` est la copie de recette, à ne pas déployer sur la production sans vérification.
