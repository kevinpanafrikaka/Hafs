export function accountReturnPath(value){
 if(typeof value!=='string'||value.length>100)return '/';
 // /admin?commande=HAFS-… : lien du message WhatsApp, pour qu'Hafsa arrive sur la commande après connexion.
 return /^(?:\/(?:panier|profil|mes-achats|admin)\/?|\/admin\?commande=HAFS-[0-9A-Z-]{6,20}|\/parfums\/[a-z0-9]+(?:-[a-z0-9]+)*\/?)$/.test(value)?value:'/';
}

// Même principe pour l'inscription : le client revient là où il était une fois son compte créé.
export function accountSignupUrl(returnTo){
 const next=accountReturnPath(returnTo);
 return next==='/'?'/inscription':'/inscription?retour='+encodeURIComponent(next);
}

export function accountLoginUrl(returnTo){
 const next=accountReturnPath(returnTo);
 return next==='/'?'/connexion':'/connexion?retour='+encodeURIComponent(next);
}
