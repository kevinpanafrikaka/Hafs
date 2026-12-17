import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {digest} from '../worker/auth.js';
const previewKey='Z'.repeat(43);
const cookie='__Host-hafs_review='+await digest('cookie:'+previewKey);
const requests=[];
const env={REVIEW_KEY:previewKey,REVIEW_UNTIL:String(Date.now()+60000),ASSETS:{fetch:async req=>{requests.push(new URL(req.url).pathname);return new Response('React shell',{headers:{'content-type':'application/null'}})}}};
const req=(path,authed=true,method='GET')=>new Request('https://boutique.example'+path,{method,headers:authed?{cookie}:{}});
const unauth=await worker.fetch(req('/panier',false),env);
assert.match(await unauth.text(),/Recette privée/);
assert.equal(unauth.headers.get('cache-control'),'no-store');
assert.equal(requests.length,0);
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
 assert.match(await (await worker.fetch(req(path,false),env)).text(),/Recette privée/);
}
assert.equal((await worker.fetch(req('/panier/inconnu'),env)).status,404);
assert.equal((await worker.fetch(req('/panier',true,'POST'),env)).status,405);
console.log('Panier : accès direct, contrôle privé et routes inchangées vérifiés.');

const entry=await digest('signup-link:'+previewKey);
const direct=await worker.fetch(req('/acces-inscription/'+entry,false),env);
assert.equal(direct.status,303);
assert.equal(direct.headers.get('location'),'/inscription');
assert.match(direct.headers.get('set-cookie'),/HttpOnly/);
assert.equal((await worker.fetch(req('/acces-inscription/'+'a'.repeat(64),false),env)).status,403);
assert.equal((await worker.fetch(req('/?inscription=1'),env)).headers.get('location'),'/inscription');
