import {adminModule} from './admin.js';
import {customerApi} from './customer.js';
import {createOrderRequest} from './orders.js';
import {publishedCatalogueRoute} from './published-catalogue.js';
import {publicPartnersRoute} from './partners.js';
import {publicSiteSettingsRoute} from './public-site-settings.js';
// The upload metadata is not always sufficient for correct browser MIME handling.
const assetTypes={
 js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',
 webp:'image/webp',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json',txt:'text/plain; charset=utf-8'
};
const shop={async fetch(request,env,ctx){
 // Ancienne adresse store.hafsa.workers.dev → store.maisonhafs.com (même chemin).
 // 301 pour une simple visite, 308 pour un envoi de formulaire (garde la méthode).
 const incoming=new URL(request.url);
 if(incoming.hostname.endsWith('.workers.dev')){
  incoming.protocol='https:';incoming.hostname='store.maisonhafs.com';incoming.port='';
  return new Response(null,{status:['GET','HEAD'].includes(request.method)?301:308,headers:{Location:incoming.toString(),'cache-control':'no-store'}});
 }
 const target=new URL(request.url).pathname;
 if(target==='/admin'||target.startsWith('/admin/'))return adminModule(request,env);
 if(target==='/api/catalogue'||target.startsWith('/media/'))return publishedCatalogueRoute(request,env,target);
 if(target==='/api/site-settings')return publicSiteSettingsRoute(request,env);
 if(target==='/api/partners')return publicPartnersRoute(request,env);
 // Comme en production : la vérification d'envoi d'e-mail de la recette n'est pas exposée,
 // et l'inscription répond clairement tant que la clé Brevo n'est pas réglée.
 if(target==='/api/customer/mail-check')return new Response(null,{status:404});
 if(target.startsWith('/api/customer/reset/')&&!env.BREVO_API_KEY)return Response.json({error:'Réinitialisation indisponible.'},{status:503,headers:{'cache-control':'no-store'}});
 if(target.startsWith('/api/customer/signup/')&&!env.BREVO_API_KEY)return Response.json({error:'Inscriptions pas encore ouvertes.'},{status:503,headers:{'cache-control':'no-store'}});
 if(target.startsWith('/api/customer/'))return customerApi(request,env,ctx);
 // Commandes : répond 503 tant que ORDER_REQUESTS ne vaut pas "enabled".
 if(target==='/api/order-requests')return createOrderRequest(request,env);
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Méthode non autorisée',{status:405,headers:{Allow:'GET, HEAD'}});
 const url=new URL(request.url),path=url.pathname;
 const productRoute=/^\/parfums\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(path)&&path.length<=100;
 const cartRoute=path==='/panier'||path==='/panier/';
 // Google : la boutique est publique, sauf le panier, le compte et l'admin.
 if(path==='/robots.txt')return new Response('User-agent: *\nDisallow: /admin\nDisallow: /panier\nDisallow: /connexion\nDisallow: /inscription\nDisallow: /mot-de-passe-oublie\nDisallow: /profil\nDisallow: /mes-achats\nAllow: /\n',{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'public, max-age=3600'}});
 if(path==='/'&&url.searchParams.get('inscription')==='1')return new Response(null,{status:302,headers:{Location:'/inscription'}});
 const loginRoute=['/connexion','/connexion/','/inscription','/inscription/','/mot-de-passe-oublie','/mot-de-passe-oublie/','/profil','/profil/','/mes-achats','/mes-achats/'].includes(path);
 const appRoute=productRoute||cartRoute||loginRoute;
 if(path!=='/'&&!appRoute&&!/^\/(assets|fonts)\/[a-zA-Z0-9._-]+$/.test(path))return new Response('Page introuvable',{status:404});
 // Serve the same React shell for direct or refreshed product and cart links, behind the preview gate.
 if(appRoute){url.pathname='/';url.search='';}
 const a=await env.ASSETS.fetch(appRoute?new Request(url,request):request);
 const response=new Response(a.body,a);
 const contentType=path==='/'||appRoute?'text/html; charset=utf-8':assetTypes[path.split('.').pop()];
 if(a.ok&&contentType)response.headers.set('content-type',contentType);
 // Pages personnelles (panier, compte) : jamais dans Google.
 if(loginRoute||cartRoute)response.headers.set('x-robots-tag','noindex');
 response.headers.set('content-security-policy',"default-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
 return response;
}};
// La boutique est publique, comme en production : pas de porte privée (gate.js) devant.
export default shop;
