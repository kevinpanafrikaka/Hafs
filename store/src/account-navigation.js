export function accountReturnPath(value){
 if(typeof value!=='string'||value.length>100)return '/';
 return /^(?:\/(?:panier|profil|mes-achats|admin)\/?|\/parfums\/[a-z0-9]+(?:-[a-z0-9]+)*\/?)$/.test(value)?value:'/';
}

export function accountLoginUrl(returnTo){
 const next=accountReturnPath(returnTo);
 return next==='/'?'/connexion':'/connexion?retour='+encodeURIComponent(next);
}
