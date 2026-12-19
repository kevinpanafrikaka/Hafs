// Adresses utilisées à plusieurs endroits de la vitrine.
// La boutique est un site séparé : on y renvoie toujours par son adresse complète.
export const STORE_URL = 'https://store.hafsa.workers.dev/';

// Liens du menu principal : [texte affiché, adresse].
export const MAIN_LINKS = [
  ['Accueil', '/'],
  ['Notre histoire', '/a-propos/'],
  ['Contact', '/contact/'],
];

// Liens du pied de page : les mêmes que le menu, avec la boutique.
export const FOOTER_LINKS = [
  ['Accueil', '/'],
  ['Notre histoire', '/a-propos/'],
  ['Boutique', STORE_URL],
  ['Contact', '/contact/'],
];
