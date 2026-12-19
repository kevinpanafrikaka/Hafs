import assert from 'node:assert/strict';
import worker from '../worker/index.js';
// Boutique publique (comme en production) : plus de porte privée devant les pages.
const requests=[];
const site={email:'contact@exemple.com',phone:'+224620747534',location:'Conakry, Guinée',socials:{instagram:'',facebook:'',tiktok:''},hero:{image:'',video:''}};
const db={prepare:()=>({first:async()=>({live:JSON.stringify(site)})})};
const env={RECIPE_DB:db,ASSETS:{fetch:async req=>{requests.push(new URL(req.url).pathname);return new Response('React shell',{headers:{'content-type':'application/null'}})}}};
const req=(path,method='GET')=>new Request('https://boutique.example'+path,{method});

for(const path of ['/','/panier','/panier/','/parfums/fleur-de-brume','/connexion','/inscription','/inscription/','/mes-achats']){
 const response=await worker.fetch(req(path),env);
 assert.equal(await response.text(),'React shell');
 assert.equal(response.headers.get('content-type'),'text/html; charset=utf-8');
 assert.match(response.headers.get('content-security-policy'),/default-src 'self'/);
}
assert.deepEqual(requests,['/','/','/','/','/','/','/','/']);
for(const [path,type] of [
 ['/assets/index-test.js','text/javascript; charset=utf-8'],
 ['/assets/index-test.css','text/css; charset=utf-8'],
 ['/assets/hafs.svg','image/svg+xml'],
 ['/fonts/fraunces-normal.woff2','font/woff2']
]){
 assert.equal((await worker.fetch(req(path),env)).headers.get('content-type'),type);
}
assert.equal((await worker.fetch(req('/panier/inconnu'),env)).status,404);
assert.equal((await worker.fetch(req('/panier','POST'),env)).status,405);
assert.equal((await worker.fetch(req('/?inscription=1'),env)).headers.get('location'),'/inscription');
// Les anciennes adresses de la porte privée ne mènent plus nulle part.
assert.equal((await worker.fetch(req('/acces-inscription/'+'a'.repeat(64)),env)).status,404);
assert.equal((await worker.fetch(req('/__review','POST'),env)).status,405);
console.log('Panier : accès public direct et routes inchangées vérifiés.');

// Protections reprises de la production.
assert.equal((await worker.fetch(req('/api/customer/mail-check','POST'),env)).status,404);
const signup=await worker.fetch(req('/api/customer/signup/start','POST'),env);
assert.equal(signup.status,503);
assert.match((await signup.json()).error,/pas encore ouvertes/);
assert.equal((await worker.fetch(req('/api/test-orders','POST'),env)).status,405);
assert.equal((await worker.fetch(req('/api/order-requests','POST'),env)).status,403);
const order=await worker.fetch(new Request('https://boutique.example/api/order-requests',{method:'POST',headers:{origin:'https://boutique.example'}}),env);
assert.equal(order.status,503);
console.log('Routes de recette coupées, inscription fermée sans clé Brevo.');

// Réglages publics lus par la vitrine.
const settings=await worker.fetch(req('/api/site-settings'),env);
assert.equal(settings.status,200);
assert.deepEqual(await settings.json(),{email:site.email,phone:site.phone,location:site.location,socials:site.socials});
assert.equal((await worker.fetch(req('/api/site-settings','POST'),env)).status,405);
console.log('/api/site-settings : champs publics seulement, GET et HEAD uniquement.');
