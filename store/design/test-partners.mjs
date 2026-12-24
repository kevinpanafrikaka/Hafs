// Test de l'onglet Partenaires : vraie migration et vrai code serveur sur une base en mémoire, interface dans un navigateur.
// Lancement : PLAYWRIGHT_MODULE=/chemin/vers/playwright/index.js node design/test-partners.mjs (Node 22.13 ou plus)
// SHOTS=/dossier enregistre des captures. Données fictives, aucune base réelle.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {readPartners,savePartner,publicPartnersRoute} from '../worker/partners.js';
import {publishedCatalogueRoute} from '../worker/published-catalogue.js';
import {storePhoto,servePhoto} from '../worker/admin-media.js';

// Imitations minimales de D1 (base) et R2 (fichiers).
const sql=new DatabaseSync(':memory:');
sql.exec("CREATE TABLE users(username TEXT PRIMARY KEY);INSERT INTO users VALUES('test');CREATE TABLE products(live TEXT)");
const migration=readFileSync(new URL('../migrations/008-partners.sql',import.meta.url),'utf8');
sql.exec(migration);sql.exec(migration); // rejouable sans doublon
const db={prepare(q){const s=sql.prepare(q);let a=[];const o={bind(...v){a=v;return o;},all:async()=>({results:s.all(...a)}),first:async()=>s.get(...a)??null};return o;}};
const files=new Map(),media={head:async k=>files.get(k)??null,get:async k=>files.get(k)??null,put:async(k,b,m)=>{files.set(k,{body:b,size:b.length,...m});}};
const env={RECIPE_DB:db,MEDIA:media};
const listed=async()=>(await (await publicPartnersRoute(new Request('http://hafs.test/api/partners'),env)).json()).partners;
const png=readFileSync(new URL('../public/assets/partenaire-toutpret.png',import.meta.url));

// --- Serveur
assert.deepEqual((await listed()).map(p=>p.name),['ToutPrêt']);
const ok={name:'A',note:'',url:'',visible:true,logo:'/assets/partenaire-toutpret.png'};
for(const bad of [{name:' '},{name:'x'.repeat(61)},{note:'x'.repeat(141)},{url:'http://a.com'},{url:'javascript:alert(1)'},{url:'https://a:b@c.com'},{visible:1},{logo:''},{logo:undefined},{logo:'/assets/../x.png'},{logo:'/media/'+'a'.repeat(64)+'.png'}])
 assert.equal((await savePartner(db,media,{...ok,...bad},'test')).status,400,JSON.stringify(bad));
assert.equal((await savePartner(db,media,{...ok,id:'toutpret',rev:99},'test')).status,409);
assert.equal((await publicPartnersRoute(new Request('http://hafs.test/api/partners',{method:'POST'}),env)).status,405);

// --- Interface
const pw=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const {chromium}=pw.default??pw;
const UI=new URL('../public/admin-ui/',import.meta.url).pathname;
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:process.env.SHOTS?2:1});
const shot=name=>process.env.SHOTS&&page.screenshot({path:`${process.env.SHOTS}/${name}.png`});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const send=async(r,res)=>r.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
await page.route('**/*',async r=>{
 const q=r.request(),u=new URL(q.url()),p=u.pathname;
 if(p==='/admin')return r.fulfill({body:readFileSync(UI+'page.txt','utf8'),contentType:'text/html'});
 if(p.startsWith('/admin/assets/')){const f=UI+p.slice(14);return existsSync(f)?r.fulfill({path:f,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'image/svg+xml'}):r.fulfill({status:404});}
 if(p==='/assets/partenaire-toutpret.png')return r.fulfill({body:png,contentType:'image/png'});
 if(p==='/admin/api/state')return r.fulfill({json:{actor:{label:'Test'},items:[],events:[]}});
 if(p==='/admin/api/categories')return r.fulfill({json:[]});
 if(p==='/admin/api/photo'){const res=await storePhoto(new Request(u,{method:'POST',headers:{'content-type':q.headers()['content-type']},body:q.postDataBuffer()}),media);return r.fulfill({status:res.status??200,json:res});}
 if(p.startsWith('/admin/api/photo/'))return send(r,await servePhoto(media,p.slice(17)));
 if(p==='/admin/api/partners'){if(q.method()==='GET')return r.fulfill({json:await readPartners(db)});const res=await savePartner(db,media,JSON.parse(q.postData()),'test');return r.fulfill({status:res.status??200,json:res.error?{error:res.error}:res.data});}
 return r.fulfill({json:{items:[],counts:{}}});
});
await page.goto('http://hafs.test/admin');
await page.click('[data-view=partners]');
const cards=page.locator('#partners-items .admin-product-card');
await cards.first().waitFor();
assert.equal(await cards.first().locator('.admin-card-stock').textContent(),'toutpretgn.com');
await page.waitForFunction(()=>document.querySelector('#partners-items img').naturalWidth>0);
await shot('admin-ordinateur');
// Ajout : bouton bloqué tant qu'il manque le logo ou le nom, aperçu en direct, puis enregistrement.
const status=text=>page.waitForFunction(t=>document.getElementById('partner-status').textContent===t,text);
const dialogs=[];let accept=true;page.on('dialog',d=>{dialogs.push(d.message());return accept?d.accept():d.dismiss();});
await page.click('#partner-new');
assert.equal(await page.isHidden('#partners-panel'),true);
await status('Ajoutez le logo et le nom pour enregistrer.');
await shot('admin-nouveau');
await page.setInputFiles('#partner-upload',{name:'logo.png',mimeType:'image/png',buffer:png});
await status('Ajoutez le nom pour enregistrer.');
assert.equal(await page.isDisabled('#partner-save'),true);
await page.fill('#partner-form [name=name]','Maison <b>Test</b>');
assert.equal(await page.textContent('#partner-preview-name'),'Maison <b>Test</b>');
await page.fill('#partner-form [name=url]','http://exemple.com');
await page.click('#partner-save');
await page.waitForFunction(()=>/https/.test(document.getElementById('partner-error').textContent));
await page.fill('#partner-form [name=url]','exemple.com');
await page.click('#partner-save');
await status('Aucune modification.');
assert.equal(await page.inputValue('#partner-form [name=url]'),'https://exemple.com/');
assert.equal(await page.textContent('#partner-title'),'Maison <b>Test</b>');
const added=(await listed())[1];
assert.equal(added.name,'Maison <b>Test</b>');assert.equal(added.url,'https://exemple.com/');
assert.match(added.logo,/^\/media\//);
assert.equal((await publishedCatalogueRoute(new Request('http://hafs.test'+added.logo),env,added.logo)).status,200);
// Masquer : disparaît du site, reste dans l'admin, et son logo n'est plus public. Deux enregistrements de suite sans recharger.
await page.click('#partner-form .pa-switch');
await status('Modifications non enregistrées.');
await page.click('#partner-save');
await status('Aucune modification.');
assert.equal(await page.textContent('#partner-state span'),'Masqué');
assert.equal((await listed()).length,1);
assert.equal((await publishedCatalogueRoute(new Request('http://hafs.test'+added.logo),env,added.logo)).status,404);
// Retour : sans question si tout est enregistré, avec confirmation sinon.
await page.click('#partner-close');
assert.deepEqual(dialogs,[]);
await page.waitForFunction(()=>document.querySelectorAll('#partners-items [data-state=draft]').length===1);
await page.click('#partners-items li:nth-child(1) .admin-card-open');
await page.mouse.move(5,890);
await shot('admin-fiche');
await page.fill('#partner-form [name=note]','Autre phrase');
accept=false;await page.click('#partner-close');
assert.equal(dialogs.length,1);assert.equal(await page.isVisible('#partner-panel'),true);
// Fiche modifiée ailleurs entre-temps : refus clair, la saisie est conservée.
sql.exec("UPDATE partners SET rev=rev+1 WHERE id='toutpret'");
await page.click('#partner-save');
await page.waitForFunction(()=>/a changé/.test(document.getElementById('partner-error').textContent));
assert.equal(await page.inputValue('#partner-form [name=note]'),'Autre phrase');
accept=true;await page.click('#partner-close');
await page.waitForFunction(()=>document.getElementById('partner-panel').hidden);
for(const width of [360,768]){
 await page.setViewportSize({width,height:width===360?740:1000});
 await page.click('#partners-items li:nth-child(1) .admin-card-open');
 await page.waitForTimeout(200);
 await shot('admin-fiche-'+width);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 if(width===360){
  assert.deepEqual(await page.$$eval('.dash-nav button',l=>l.filter(b=>b.scrollWidth>b.clientWidth).map(b=>b.textContent)),[]);
  // La barre fixe ne doit pas cacher l'interrupteur, dernier champ de la fiche.
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(200);
  await shot('admin-fiche-360-bas');
  assert.ok(await page.evaluate(()=>document.querySelector('#partner-form .pa-switch').getBoundingClientRect().bottom<=document.querySelector('#partner-form .admin-editor-save').getBoundingClientRect().top));
 }
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.click('#partner-close');
}
assert.deepEqual(errors,[]);
await browser.close();
console.log('OK: migration, règles serveur, logo public, ajout, aperçu, masquage, départ sans enregistrer, conflit, mobile.');
