import {equal,digest} from './auth.js';
const policy={"cache-control":"no-store","x-content-type-options":"nosniff","x-robots-tag":"noindex, nofollow","referrer-policy":"no-referrer"};
const cookie='__Host-hafs_review';
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>HAFS · Recette privée</title><body><main><h1>HAFS · Version de test</h1><p id="state">Utilise le lien privé reçu dans ChatGPT. Cet aperçu n’est pas le site public.</p></main><script src="/__review.js" defer></script></body></html>';
const js=`(async()=>{const key=location.hash.slice(1);if(!/^[A-Za-z0-9_-]{43}$/.test(key))return;history.replaceState(null,'',location.pathname);const p=document.getElementById('state');p.textContent='Ouverture de la version de test…';try{const r=await fetch('/__review',{method:'POST',headers:{'content-type':'text/plain'},body:key});if(!r.ok)throw 0;location.replace(r.headers.get('x-hafs-start')||'/');}catch{p.textContent='Ce lien est invalide ou expiré.';}})();`;
export function protect(app,start){
 return {async fetch(req,env,ctx){
  const u=new URL(req.url);const now=Date.now();
  if(!/^[A-Za-z0-9_-]{43}$/.test(env.REVIEW_KEY??'')||now>=Number(env.REVIEW_UNTIL||0))return new Response('Cette recette est terminée.',{status:410,headers:policy});
  const direct=u.pathname.match(/^\/acces-inscription\/([a-f0-9]{64})$/);
  if(direct&&req.method==='GET'){
   if(!equal(direct[1],await digest('signup-link:'+env.REVIEW_KEY)))return new Response('Ce lien privé est invalide.',{status:403,headers:policy});
   return new Response(null,{status:303,headers:{...policy,location:'/inscription','set-cookie':cookie+'='+await digest('cookie:'+env.REVIEW_KEY)+'; Path=/; Max-Age='+Math.ceil((Number(env.REVIEW_UNTIL)-now)/1000)+'; Secure; HttpOnly; SameSite=Lax'}});
  }
  if(u.pathname==='/__review.js'&&req.method==='GET')return new Response(js,{headers:{...policy,'content-type':'text/javascript; charset=utf-8'}});
  if(u.pathname==='/__review'&&req.method==='POST'){
   if(req.headers.get('origin')!==u.origin||Number(req.headers.get('content-length'))!==43)return new Response(null,{status:403,headers:policy});
   const value=await req.text();
   if(!equal(value,env.REVIEW_KEY))return new Response(null,{status:403,headers:policy});
   return new Response(null,{status:204,headers:{...policy,'x-hafs-start':start,'set-cookie':cookie+'='+await digest('cookie:'+env.REVIEW_KEY)+'; Path=/; Max-Age='+Math.ceil((Number(env.REVIEW_UNTIL)-now)/1000)+'; Secure; HttpOnly; SameSite=Strict'}});
  }
  const got=req.headers.get('cookie')?.match(/(?:^|; *)__Host-hafs_review=([a-f0-9]{64})(?:;|$)/)?.[1];
  if(!got||!equal(got,await digest('cookie:'+env.REVIEW_KEY))){
   if(req.method!=='GET'||u.pathname.startsWith('/api/')||u.pathname.startsWith('/media/'))return new Response(null,{status:403,headers:policy});
   return new Response(html,{status:200,headers:{...policy,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'"}});
  }
  const out=await app.fetch(req,env,ctx);const r=new Response(out.body,out);
  for(const [k,v] of Object.entries(policy))r.headers.set(k,v);
  return r;
 }};
}

