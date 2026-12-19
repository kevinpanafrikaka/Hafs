# HAFS - Etape 1 : demandes de commande en recette

Cette copie locale prolonge l'archive fournie. Aucun deploiement ou changement de donnees Cloudflare n'a ete effectue.

## Changements
- Le formulaire existant envoie le panier et les coordonnees fictives a POST /api/order-requests. Aucun pre-remplissage avec les coordonnees du compte en mode test.
- Les prix et quantites sont verifies par le serveur. La reference TEST-... et l'empreinte de la demande permettent de rejouer une tentative sans creer un doublon, y compris apres un changement de prix.
- Les demandes sont ajoutees dans orders (lue par l'admin), pas dans test_orders. Les anciennes commandes de test et leur route restent intactes.
- Les frais de livraison restent NULL, le paiement reste unpaid, le statut de livraison initial est new. Aucun paiement, envoi de message, reservation de stock ou livraison n'est declenche.
- L'admin affiche les coordonnees (dont l'e-mail si fourni), le sous-total et les frais a confirmer. Le role est toujours verifie cote serveur.
- Les demandes d'un client connecte conservent son identifiant pour la prochaine etape. Mes achats lit encore test_orders, pas les nouvelles demandes.

## Avant tout deploiement de recette
1. Confirmer que le dossier source et ses assets sont bien la version a utiliser ; l'archive initiale ne contient pas de configuration Wrangler.
2. Reconstituer/verifier la configuration du Worker boutique-recette et ses bindings ; ne jamais reutiliser les ressources de production.
3. Verifier que les tables orders et order_events existent et que les colonnes de la migration 006 n'existent pas deja. Appliquer la migration uniquement a la base de recette. Ne pas reexecuter une migration ALTER TABLE deja appliquee.
4. Configurer ORDER_REQUESTS_TEST=enabled uniquement sur la recette, conserver les secrets existants et la porte privee. L'API refuse les demandes par defaut sans ce drapeau. Ne jamais activer cette route sur la production.
5. npm ci puis npm run build, verifier le parcours complet sur PC et mobile dans la recette protegee, avec des donnees exclusivement fictives.

## Verification locale
Node 22 : node design/test-order-requests.mjs. Douze tests passes, dont double soumission simultanee, montant serveur, stock insuffisant, retry apres changement du prix, conflit de donnees, refus d'origine, controle des roles, acces admin, email facultatif, et audit des statuts. Ce test utilise SQLite en memoire et un adaptateur D1 ; il n'est pas un test d'integration Cloudflare. Le build Vite et les tests navigateur n'ont pas ete executes : les dependances npm ne sont pas disponibles dans l'environnement de travail.

## Etapes restantes
- Mes achats : afficher les nouvelles demandes du compte uniquement, en conservant l'historique de test.
- Confirmation des frais et gestion de stock (politique de reservation/annulation a valider).
- Validation fonctionnelle sur PC/mobile, puis validation explicite avant toute mise en production.
