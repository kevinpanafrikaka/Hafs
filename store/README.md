# HAFS Boutique — aperçu privé
Catalogue React de test : recherche, filtres, fiche produit, panier local avec quantités et sous-total. Articles, images et prix fictifs. Aucun paiement, service de commande, compte client ni connexion avec Home ou Admin.
`npm ci` puis `npm run build` construit les fichiers statiques dans dist. Le Worker de test relie les fichiers statiques à une porte privée avec REVIEW_KEY et REVIEW_UNTIL ; ne pas lui lier de données réelles.

### Comptes clients sur la recette privée

Déployer la migration `migrations/001-customer-auth.sql` uniquement sur la base de recette. Conserver les secrets Worker `BREVO_API_KEY` et `CUSTOMER_PASSWORD_PEPPER` au prochain déploiement, sans lire leurs valeurs ni les recopier dans les sources. Ne jamais faire tourner automatiquement le second secret : changer sa valeur rend les mots de passe existants invérifiables.

Les codes Brevo expirent après 10 minutes et les preuves de vérification ne sont utilisables qu'une fois. La session est conservée dans un cookie HttpOnly. Le test local `node design/test-customer-auth.mjs` vérifie le Worker et D1 avec une boîte Brevo fictive. `design/test-customer-auth.py` vérifie le parcours navigateur sur ce même serveur de test, démarré avec `HAFS_FIXTURE_INBOX` et le secret d'entrée fictif généré par le script. Le contrôle sandbox Brevo valide la requête réelle, mais ne prouve pas la réception.

Le profil de dérivation de mot de passe actuel vise uniquement le budget CPU de la recette privée et dépend d'un secret distinct. Avant une ouverture publique, utiliser un fournisseur d'identité géré ou dimensionner le budget CPU pour appliquer le coût de dérivation de production recommandé sans compromettre la disponibilité. Prévoir la récupération de compte, la purge automatisée et le contrôle de délivrabilité du domaine HAFS.
