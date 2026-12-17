const store = 'https://store.hafsa.workers.dev';
const mediaPath = /^\/media\/[a-f0-9]{64}\.(?:jpg|jpeg|png|webp|avif)$/;
const methods = ['GET', 'HEAD'];
const noCache = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
export default {async fetch(request,env) {
 const {pathname:path} = new URL(request.url);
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
