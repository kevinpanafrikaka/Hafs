const store = 'https://store.hafsa.workers.dev';
const mediaPath = /^\/media\/[a-f0-9]{64}\.(?:jpg|jpeg|png|webp|avif)$/;
const methods = ['GET', 'HEAD'];
const noCache = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
export default {async fetch(request,env) {
 const {pathname:path} = new URL(request.url);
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
 if (path === '/api/catalogue' || mediaPath.test(path)) {
  if (!methods.includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD',...noCache}});
  try {
   const response = await env.STORE.fetch(new Request(store+path,{method:request.method}));
   if (path !== '/api/catalogue' || !response.ok || request.method === 'HEAD') return response;
   const {products} = await response.json();
   if (!Array.isArray(products)) throw new Error('Format catalogue');
   return Response.json({products:products.slice(0,6).map(({slug,status,name,notes,image})=>({slug,status,name,notes,image}))},{headers:noCache});
  } catch {
   return Response.json({error:'Catalogue momentanément indisponible.'},{status:503,headers:noCache});
  }
 }
 if (methods.includes(request.method) && (path === '/boutique' || path === '/boutique/')) return Response.redirect(store+'/',302);
 const asset=await env.ASSETS.fetch(request);
 const h=new Headers(asset.headers);h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','strict-origin-when-cross-origin');h.set('X-Frame-Options','SAMEORIGIN');
 return new Response(asset.body,{status:asset.status,headers:h});
}};
