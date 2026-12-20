// Test navigateur de l'onglet Réglages de l'admin (page unique, aperçu, Publier).
// Lancement : PLAYWRIGHT_MODULE=/chemin/vers/playwright/index.js node design/test-settings-ui.mjs
// (sans la variable, le module « playwright » installé est utilisé). Données fictives, aucune base réelle.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {cleanSite} from '../worker/admin-site-content.js';
const pw=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const {chromium}=pw.default??pw;
const UI=new URL('../public/admin-ui/',import.meta.url).pathname;
const page0=readFileSync(UI+'page.txt','utf8');
const live={email:'contact@exemple.gni',phone:'+224610000000',location:'Conakry',socials:{instagram:'',facebook:'',tiktok:''},hero:{image:'',video:''}};
let site={draft:structuredClone(live),live:structuredClone(live),rev:1};
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',r=>{
 const u=new URL(r.request().url()),body=()=>JSON.parse(r.request().postData());
 if(u.pathname==='/admin')return r.fulfill({body:page0,contentType:'text/html'});
 if(u.pathname.startsWith('/admin/assets/')){const f=UI+u.pathname.slice(14);return existsSync(f)?r.fulfill({path:f,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'image/svg+xml'}):r.fulfill({status:404});}
 if(u.pathname==='/admin/api/state')return r.fulfill({json:{items:[],events:[]}});
 if(u.pathname==='/admin/api/categories')return r.fulfill({json:[]});
 if(u.pathname==='/admin/api/site')return r.fulfill({json:site});
 if(u.pathname==='/admin/api/site/draft'){const b=body();assert.equal(b.rev,site.rev);const v=cleanSite(b);if(!v)return r.fulfill({status:400,json:{error:'Réglages invalides.'}});site={...site,draft:JSON.parse(v),rev:site.rev+1};return r.fulfill({json:{ok:true}});}
 if(u.pathname==='/admin/api/site/publish'){assert.equal(body().rev,site.rev);site={...site,live:structuredClone(site.draft),rev:site.rev+1};return r.fulfill({json:{ok:true}});}
 return r.fulfill({json:{items:[],counts:{}}});
});
await page.goto('http://hafs.test/admin');
await page.click('[data-view=settings]');
await page.waitForFunction(()=>document.getElementById('site-status').textContent==='Tout est en ligne');
assert.match(await page.textContent('#site-email-warning'),/gni/);
assert.equal(await page.isDisabled('#publish-site'),true);
assert.equal(await page.inputValue('[name=phone]'),'+224 610 00 00 00');
await page.fill('[name=email]','contact@exemple.gn');
assert.equal(await page.isHidden('#site-email-warning'),true);
await page.fill('[name=whatsapp]','+224 620 00 00 00');
await page.fill('[name=instagram]','https://instagram.com/hafs');
assert.equal(await page.textContent('#site-status'),'3 modifications pas encore en ligne');
assert.equal(await page.textContent('[data-preview=email] span'),'contact@exemple.gn');
// Annuler revient à la version en ligne.
await page.click('#site-cancel');
assert.equal(await page.inputValue('[name=email]'),'contact@exemple.gni');
// Téléphone sans indicatif : refusé avant d'ouvrir la fenêtre.
await page.fill('[name=phone]','610000000');await page.click('#publish-site');
assert.match(await page.textContent('#site-error'),/indicatif/);
assert.equal(await page.$eval('#site-publish-dialog',d=>d.open),false);
// « Même numéro » recopie le téléphone dans WhatsApp, puis Publier enregistre et met en ligne.
await page.fill('[name=phone]','+224 610 00 00 00');await page.fill('[name=email]','contact@exemple.gn');
await page.check('#site-same-phone');
assert.equal(await page.isDisabled('[name=whatsapp]'),true);
await page.click('#publish-site');await page.click('#site-publish-confirm');
await page.waitForFunction(()=>document.getElementById('site-status').textContent==='Tout est en ligne');
assert.equal(site.live.email,'contact@exemple.gn');
assert.equal(site.live.whatsapp,'+224610000000');
assert.deepEqual(site.live.hero,live.hero);
assert.equal(await page.isChecked('#site-same-phone'),true);
assert.deepEqual(errors,[]);
await browser.close();
console.log('OK: page unique, aperçu, alerte e-mail, annuler, validation, même numéro, publier.');
