const store = 'https://store.maisonhafs.com';
const mediaPath = /^\/media\/[a-f0-9]{64}\.(?:jpg|jpeg|png|webp|avif)$/;
const methods = ['GET', 'HEAD'];
// Pages de la vitrine (les mêmes que dans src/App.jsx). Toute autre adresse HTML = 404.
const pages = ['/', '/a-propos/', '/contact/', '/faq/'];
const isKnownPage = (path) => {
 const p = path.replace(/\/+$/,'') + '/';
 return pages.includes(p) || p === '/index.html/' || p === '/notre-histoire/' || p.startsWith('/parfums/')
  // Page de signature e-mail à copier dans Gmail (fichier réel, hors sitemap).
  || p === '/assets/signature-email/' || p === '/assets/signature-email.html/';
};
const sitemap = (origin) => '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
 + pages.map((p) => `  <url><loc>${origin}${p}</loc></url>`).join('\n') + '\n</urlset>\n';
const textFile = (request, type, body) => new Response(request.method === 'HEAD' ? null : body,
 {headers:{'Content-Type':`${type}; charset=utf-8`,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
const noCache = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
export default {async fetch(request,env) {
 const {pathname:path} = new URL(request.url);
 // www.maisonhafs.com → maisonhafs.com (une seule adresse pour Google et les clientes).
 const requestUrl = new URL(request.url);
 // Ancienne adresse home.hafsa.workers.dev → maisonhafs.com (même chemin).
 if (requestUrl.hostname.endsWith('.workers.dev')) {
  requestUrl.protocol = 'https:';
  requestUrl.hostname = 'maisonhafs.com';
  requestUrl.port = '';
  return new Response(null, { status: methods.includes(request.method) ? 301 : 308, headers: { Location: requestUrl.toString(), 'Cache-Control': 'no-store' } });
 }
 if (requestUrl.hostname === 'www.maisonhafs.com') {
  requestUrl.hostname = 'maisonhafs.com';
  return Response.redirect(requestUrl.toString(), 301);
 }
 // Coordonnées réglées dans l'admin de la boutique : on les demande au Worker store.
 if (path === '/api/site-settings') {
  if (!methods.includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD',...noCache}});
  try {
   const response = await env.STORE.fetch(new Request(store+path,{method:'GET'}));
   if (!response.ok) throw new Error('Réglages indisponibles');
   const {email,phone,location,socials} = await response.json();
   const body = JSON.stringify({email,phone,location,socials});
   return new Response(request.method === 'HEAD' ? null : body,{headers:{'Content-Type':'application/json',...noCache}});
  } catch {
   // La vitrine garde alors ses coordonnées par défaut.
   return Response.json({error:'Réglages momentanément indisponibles.'},{status:503,headers:noCache});
  }
 }
 // Partenaires gérés dans l'admin de la boutique. En cas de souci, la vitrine n'affiche pas la section.
 if (path === '/api/partners') {
  if (!methods.includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD',...noCache}});
  try {
   const response = await env.STORE.fetch(new Request(store+path,{method:'GET'}));
   if (!response.ok) throw new Error('Partenaires indisponibles');
   const {partners} = await response.json();
   if (!Array.isArray(partners)) throw new Error('Format partenaires');
   const body = JSON.stringify({partners});
   return new Response(request.method === 'HEAD' ? null : body,{headers:{'Content-Type':'application/json',...noCache}});
  } catch {
   return Response.json({error:'Partenaires momentanément indisponibles.'},{status:503,headers:noCache});
  }
 }
 if (path === '/api/catalogue' || mediaPath.test(path)) {
  if (!methods.includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD',...noCache}});
  try {
   const response = await env.STORE.fetch(new Request(store+path,{method:request.method}));
   if (path !== '/api/catalogue' || !response.ok || request.method === 'HEAD') return response;
   const {products} = await response.json();
   if (!Array.isArray(products)) throw new Error('Format catalogue');
   return Response.json({products:products.map(({slug,status,name,notes,image})=>({slug,status,name,notes,image}))},{headers:noCache});
  } catch {
   return Response.json({error:'Catalogue momentanément indisponible.'},{status:503,headers:noCache});
  }
 }
 if (methods.includes(request.method) && (path === '/boutique' || path === '/boutique/')) return Response.redirect(store+'/',302);
 // Fichiers pour les moteurs de recherche, écrits avec l'adresse de la requête :
 // ils resteront justes le jour où la vitrine passera sur son nom de domaine.
 const origin = new URL(request.url).origin;
 if (path === '/robots.txt') return textFile(request,'text/plain',`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
 if (path === '/sitemap.xml') return textFile(request,'application/xml',sitemap(origin));
 const asset=await env.ASSETS.fetch(request);
 const h=new Headers(asset.headers);h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','strict-origin-when-cross-origin');h.set('X-Frame-Options','SAMEORIGIN');
 // Adresse inconnue : Cloudflare renvoie index.html (React affiche « Page introuvable »).
 // On garde cette page, mais avec le vrai code 404, et Google ne la range pas.
 let status = asset.status;
 if (status === 200 && (h.get('Content-Type')||'').includes('text/html') && !isKnownPage(path)) {
  status = 404; h.set('X-Robots-Tag','noindex'); h.set('Cache-Control','no-store');
 }
 return new Response(asset.body,{status,headers:h});
}};
