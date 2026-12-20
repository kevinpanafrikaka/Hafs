import {demoProducts} from './fixtures/demo-catalogue.js';
import {createTestOrder} from '../worker/orders.js';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {Miniflare} from '../../hafs-admin-reprise/hafs-admin/node_modules/miniflare/dist/src/index.js';
import {accountReturnPath,accountLoginUrl} from '../src/account-navigation.js';
import {digest} from '../worker/auth.js';
const review='Q'.repeat(43), previewCookie=await digest('cookie:'+review);
const port=Number(process.env.HAFS_AUTH_TEST_PORT??4194), origin='https://127.0.0.1:'+port;
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
let sent=null;
const mf=new Miniflare({host:'127.0.0.1',port,https:true,modules:true,modulesRules:[{type:'ESModule',include:['**/*.js']}],
 scriptPath:resolve('worker/index.js'),compatibilityDate:'2026-08-06',compatibilityFlags:['nodejs_compat'],
 d1Databases:{RECIPE_DB:'local-customer-fixture'},r2Buckets:{MEDIA:'test-recipe-photos'},bindings:{REVIEW_KEY:review,REVIEW_UNTIL:String(Date.now()+3600000),BREVO_API_KEY:'local-fake',BREVO_SENDER_EMAIL:'sender@example.org',CUSTOMER_PASSWORD_PEPPER:'fixture-only-not-a-real-pepper'},
 outboundService:async req=>{
  assert.equal(req.url,'https://api.brevo.com/v3/smtp/email');
  assert.equal(req.headers.get('api-key'),'local-fake');
  const data=await req.json();
  if(!data.headers){sent=data;
    if(process.env.HAFS_FIXTURE_INBOX)await writeFile(process.env.HAFS_FIXTURE_INBOX,JSON.stringify(data),{mode:0o600});}
 else assert.equal(data.headers['X-Sib-Sandbox'],'drop');
 const code=data.textContent.match(/\b\d{6}\b/)[0];
 assert.match(data.htmlContent,/Vérifiez votre adresse e-mail/);
 assert.ok(data.htmlContent.includes('>'+code+'</td>'));
 assert.match(data.htmlContent,/10 minutes/);
 assert.doesNotMatch(data.htmlContent,/<img\b|<script\b|<a\b/i);
  return Response.json({messageId:'local-fixture'},{status:201});
 },
 serviceBindings:{ASSETS:async req=>{
  const u=new URL(req.url),file=u.pathname==='/'?'/index.html':u.pathname;
  try{return new Response(await readFile('dist'+file),{headers:{'content-type':mime[extname(file)]??'application/octet-stream'}});}
  catch{return new Response(null,{status:404});}
 }},
});
const db=await mf.getD1Database('RECIPE_DB');
for(const file of ['migrations/001-customer-auth.sql','migrations/003-customer-avatar.sql','../hafs-admin-reprise/test-orders.sql','migrations/004-shop-access.sql'])for(const stmt of (await readFile(file,'utf8')).split(';').map(x=>x.trim()).filter(Boolean))await db.prepare(stmt).run();
for(const name of ['0001_admin','0002_site','0003_shop_admin']){
 const sql=await readFile('../hafs-admin-reprise/hafs-admin/migrations/'+name+'.sql','utf8');
 const triggers=[];
 const ordinary=sql.replace(/CREATE TRIGGER[\s\S]*?\nEND;/g,x=>{triggers.push(x);return '';});
 for(const stmt of ordinary.split(';').map(x=>x.trim()).filter(Boolean))await db.prepare(stmt).run();
 for(const trigger of triggers)await db.prepare(trigger).run();
}
await db.prepare((await readFile('migrations/005-integrated-admin.sql','utf8')).trim()).run();
if(process.env.HAFS_FIXTURE_INBOX){console.log('E2E READY '+previewCookie);setInterval(()=>{},30000);}
else try{
 let auth='__Host-hafs_review='+previewCookie;
 const call=(action,data,opts={})=>mf.dispatchFetch(origin+'/api/customer/'+action,{method:data===undefined?'GET':'POST',
  headers:{Cookie:opts.cookie??auth,Origin:opts.origin??origin,'Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});
 for(const bad of [null,'//example.org','/\\example.org','/panier?retour=//example.org','https://example.org','/profil%2F'])assert.equal(accountReturnPath(bad),'/');
 for(const good of ['/profil','/panier','/parfums/bois-noir'])assert.equal(accountReturnPath(good),good);
 assert.equal(accountLoginUrl('/panier'),'/connexion?retour=%2Fpanier');
 assert.deepEqual(await (await call('profile')).json(),{user:null});
 const page=await mf.dispatchFetch(origin+'/profil',{headers:{Cookie:auth}});assert.equal(page.status,200);assert.match(await page.text(),/id="root"/);
 const password='Fictif-HAFS-2026-X',email='alice@example.org';
 const blank=await call('session',undefined,{cookie:''});assert.equal(blank.status,403);
 const csrf=await call('signup/start',{},{origin:'https://different.example'});assert.equal(csrf.status,403);
 const sandbox=await call('mail-check',{});assert.equal(sandbox.status,200);assert.equal(sent,null);
 const start=await call('signup/start',{first:'Alice',last:'Diallo',email});assert.equal(start.status,201);
 const {id}=await start.json(),code=sent.textContent.match(/\b\d{6}\b/)[0];assert.equal(sent.to[0].email,email);
 assert.equal((await call('signup/verify',{id,code:'000000'})).status,400);
 assert.equal((await call('signup/finish',{proof:'a'.repeat(43),password})).status,400);
 const verified=await call('signup/verify',{id,code});assert.equal(verified.status,200);
 const {proof}=await verified.json();assert.equal((await call('signup/verify',{id,code})).status,400);
 const finish=await call('signup/finish',{proof,password});if(finish.status!==201)console.log('Finish status',finish.status,await finish.clone().text());assert.equal(finish.status,201);
 const auto=finish.headers.get('set-cookie');assert.match(auto,/^__Host-hafs_customer=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/);
 const preview=auth;auth+='; '+auto.split(';')[0];
 const profile=await call('profile');assert.equal(profile.headers.get('cache-control'),'no-store');
 assert.deepEqual(await profile.json(),{user:{firstName:'Alice',lastName:'Diallo',email,hasPhoto:0}});
 assert.equal((await call('profile',{first:'Aïcha',last:'Bah'},{cookie:preview})).status,401);
 assert.equal((await call('profile',{first:'Aïcha',last:'Bah'},{origin:'https://elsewhere.example'})).status,403);
 assert.equal((await call('profile',{first:' ',last:'Bah'})).status,400);
 const renamed=await call('profile',{first:' Aïcha ',last:'Bah',email:'wrong@example.org'});
 assert.deepEqual(await renamed.json(),{user:{firstName:'Aïcha',lastName:'Bah',email,hasPhoto:0}});
 const jpeg=await readFile('design/profile-avatar-fixture.jpg');
 assert.equal((await call('profile/photo',{image:jpeg.toString('base64')},{cookie:preview})).status,401);
 assert.equal((await call('profile/photo',{image:Buffer.from('<svg/>').toString('base64')})).status,400);
 const uploaded=await call('profile/photo',{image:jpeg.toString('base64')});
 assert.equal((await uploaded.json()).user.hasPhoto,1);
 assert.deepEqual(await (await call('session')).json(),{user:{firstName:'Aïcha',hasPhoto:1,isAdmin:0}});
 const photo=await call('profile/photo');
 assert.equal(photo.headers.get('content-type'),'image/jpeg');
 assert.match(photo.headers.get('cache-control'),/no-store/);
 assert.deepEqual(Buffer.from(await photo.arrayBuffer()),jpeg);
 assert.equal((await call('profile/photo',undefined,{cookie:preview})).status,404);
 assert.equal((await call('session')).headers.get('cache-control'),'no-store');
 assert.equal((await (await call('session')).json()).user.isAdmin,0);
 await db.prepare('INSERT INTO hafs_shop_admins(customer_id) SELECT id FROM hafs_customers WHERE email=?').bind(email).run();
 assert.deepEqual(await (await call('checkout')).json(),{user:{firstName:'Aïcha',lastName:'Bah',email,phone:null}});
 assert.deepEqual(await (await call('checkout',undefined,{cookie:preview})).json(),{user:null});
 const makeOrder=(cookie,attempt)=>new Request(origin+'/api/test-orders',{method:'POST',
 headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({cart:{'02':1},attempt})});
 const createOrder=(cookie,attempt)=>createTestOrder(makeOrder(cookie,attempt),db,demoProducts);
 const oldRequest=makeOrder(preview,'ffed1000-1000-4100-8100-000000000000');
 const rejectedOld=await mf.dispatchFetch(oldRequest.url,{method:oldRequest.method,headers:Object.fromEntries(oldRequest.headers),body:await oldRequest.text()});
 assert.equal(rejectedOld.status,400);
 assert.equal((await call('orders',undefined,{cookie:preview})).status,401);
 const guestAttempt='ffed1000-1000-4100-8100-000000000001', ownAttempt='ffed1000-1000-4100-8100-000000000002';
 assert.equal((await createOrder(preview,guestAttempt)).status,201);
 assert.equal((await createOrder(auth,guestAttempt)).status,409);
 assert.equal((await createOrder(auth,ownAttempt)).status,201);
 assert.equal((await createOrder(auth,ownAttempt)).status,200);
 assert.equal((await createOrder(preview,ownAttempt)).status,409);
 const history=(await (await call('orders')).json()).orders;
 assert.equal(history.length,1);
 assert.equal(history[0].reference,'TEST-'+ownAttempt.replaceAll('-','').toUpperCase());
 assert.equal(history[0].lines[0].name,'Fleur de Brume');
 const otherStart=await call('signup/start',{first:'Autre',last:'Client',email:'other@example.org'},{cookie:preview});
 assert.equal(otherStart.status,201);
 const otherId=(await otherStart.json()).id;
 const otherCode=sent.textContent.match(/\b\d{6}\b/)[0];
 const otherProof=(await (await call('signup/verify',{id:otherId,code:otherCode},{cookie:preview})).json()).proof;
 const other=await call('signup/finish',{proof:otherProof,password},{cookie:preview});
 assert.equal(other.status,201);
 const otherCookie=preview+'; '+other.headers.get('set-cookie').split(';')[0];
 const admin=(path,session=auth,opts={})=>mf.dispatchFetch(origin+path,{redirect:'manual',method:opts.method??'GET',
  headers:{Cookie:session,...(opts.method?{Origin:opts.origin??origin,'Content-Type':opts.type??'application/json'}:{})},
  ...(opts.method?{body:opts.body??'{}'}:{})});
 assert.equal((await admin('/admin',preview)).headers.get('location'),'/connexion?retour=%2Fadmin');
 assert.equal((await admin('/admin',otherCookie)).status,403);
 assert.equal((await admin('/admin/api/state',otherCookie)).status,403);
 assert.equal((await admin('/admin',auth)).status,403); // a shop role without an editor assignment cannot edit
 await db.prepare('UPDATE hafs_shop_admins SET editor_username=? WHERE customer_id=(SELECT id FROM hafs_customers WHERE email=?)').bind('kevin',email).run();
 const adminHtml=await admin('/admin');
 assert.equal(adminHtml.status,200);assert.match(adminHtml.headers.get('cache-control'),/no-store/);
 const markup=await adminHtml.text();assert.match(markup,/id="view-products"/);assert.doesNotMatch(markup,/id="login-password"/);
 assert.equal((await admin('/admin-ui/page.txt')).status,404);
 assert.equal((await admin('/admin/assets/app.js')).status,200);
 assert.equal((await admin('/admin/assets/product-grid.js',otherCookie)).status,403);
 assert.equal((await admin('/admin/assets/product-grid.js')).status,200);
 assert.equal((await admin('/admin/api/state')).status,200);
 assert.equal((await admin('/admin/api/draft',auth,{method:'POST',origin:'https://outside.example'})).status,403);
 assert.notEqual((await admin('/admin/api/login',auth,{method:'POST'})).status,200);
 const put=await admin('/admin/api/photo',auth,{method:'POST',type:'image/jpeg',body:jpeg});
 assert.equal(put.status,201);
 const {path:media}=await put.json();
 assert.equal((await admin(media.replace('/media/','/admin/api/photo/'),otherCookie)).status,403);
 const fixture={name:'Article intégré',image:media,notes:'Fiche fictive',price:12000,category:'parfums',availability:'available',rev:0};
 const invalidStock=await admin('/admin/api/draft',auth,{method:'POST',body:JSON.stringify({...fixture,stock:-1})});
 assert.equal(invalidStock.status,400);
 const draft=await admin('/admin/api/draft',auth,{method:'POST',body:JSON.stringify(fixture)});
 assert.equal(draft.status,200);
 assert.equal((await admin('/api/catalogue','')).status,403);
 assert.deepEqual(await (await admin('/api/catalogue',preview)).json(),{products:[]});
 assert.equal((await admin(media,preview)).status,404);
 const draftData=await draft.json();
 assert.equal((await admin('/admin/api/publish',auth,{method:'POST',body:JSON.stringify(draftData)})).status,400);
 const stocked=await admin('/admin/api/draft',auth,{method:'POST',body:JSON.stringify({...fixture,...draftData,stock:0})});
 assert.equal(stocked.status,200);
 const stockedData=await stocked.json();
 assert.equal((await admin('/admin/api/publish',auth,{method:'POST',body:JSON.stringify(stockedData)})).status,200);
 const item=await db.prepare('SELECT live FROM products WHERE slug=?').bind(draftData.slug).first();
 assert.equal(JSON.parse(item.live).stock,0);
 assert.equal(JSON.parse(item.live).availability,'unavailable');
 const catalogue=await admin('/api/catalogue',preview);
 assert.match(catalogue.headers.get('cache-control'),/no-store/);
 const {products}=await catalogue.json();
 assert.deepEqual(products,[{id:draftData.slug,slug:draftData.slug,status:'published',
  name:fixture.name,notes:fixture.notes,description:fixture.notes,image:media,
  category:'Parfums',price:fixture.price,maxQuantity:0,inStock:false}]);
 const productPhoto=await admin(media,preview);
 assert.equal(productPhoto.headers.get('content-type'),'image/jpeg');
 assert.deepEqual(Buffer.from(await productPhoto.arrayBuffer()),jpeg);
 const liveRev=(await db.prepare('SELECT rev FROM products WHERE slug=?').bind(draftData.slug).first()).rev;
 const changed=await admin('/admin/api/draft',auth,{method:'POST',body:JSON.stringify({...fixture,slug:draftData.slug,rev:liveRev,name:'Modification non publiée',stock:2})});
 assert.equal(changed.status,200);
 assert.deepEqual((await (await admin('/api/catalogue',preview)).json()).products,products);
 const unpub=await admin('/admin/api/unpublish',auth,{method:'POST',body:JSON.stringify(await changed.json())});
 assert.equal(unpub.status,200);
 assert.deepEqual(await (await admin('/api/catalogue',preview)).json(),{products:[]});
 assert.equal((await admin(media,preview)).status,404);
 assert.equal((await db.prepare('SELECT edited_by FROM products WHERE slug=?').bind(draftData.slug).first()).edited_by,'kevin');
 const site=await admin('/admin/api/site');
 assert.equal(site.status,200);
 const initialSite=await site.json();
 assert.match(markup, /role="tab"[^>]+aria-controls="site-panel-contact"/);
 assert.match(markup, /role="tab"[^>]+aria-controls="site-panel-social"/);
 assert.match(markup, /E-mail public<input name="email" type="email"/);
 assert.doesNotMatch(markup, /id="hero-image"|id="hero-video"|id="site-tab-email"/);
 const savedSite=await admin('/admin/api/site/draft',auth,{method:'POST',body:JSON.stringify({
  ...initialSite.draft,email:'public-test@example.org',phone:'+224 610 000 000',location:'Conakry, Guinée',
  socials:{...initialSite.draft.socials,instagram:'https://www.instagram.com/hafs-test/'},rev:initialSite.rev
 })});
 assert.equal(savedSite.status,200);
 const stagedSite=await (await admin('/admin/api/site')).json();
 assert.deepEqual(stagedSite.live,initialSite.live);
 assert.equal(stagedSite.draft.email,'public-test@example.org');
 assert.equal(stagedSite.live.email,initialSite.live.email);
 assert.deepEqual(stagedSite.draft.hero,initialSite.draft.hero);
 assert.equal(stagedSite.draft.phone,'+224610000000');
 assert.equal((await admin('/admin/api/site/publish',auth,{method:'POST',body:JSON.stringify({rev:stagedSite.rev})})).status,200);
 const releasedSite=await (await admin('/admin/api/site')).json();
 assert.deepEqual(releasedSite.live,stagedSite.draft);
 assert.notEqual(releasedSite.rev,stagedSite.rev);
 
 assert.deepEqual(await (await call('orders',undefined,{cookie:otherCookie})).json(),{orders:[]});
 assert.equal((await (await call('session',undefined,{cookie:otherCookie})).json()).user.isAdmin,0);

 assert.equal((await (await call('profile/photo/remove',{})).json()).user.hasPhoto,0);
 assert.equal((await call('profile/photo')).status,404);
 assert.deepEqual(await (await call('session')).json(),{user:{firstName:'Aïcha',hasPhoto:0,isAdmin:1}});
 const replay=await call('signup/finish',{proof,password});assert.equal(replay.status,400);assert.equal(replay.headers.get('set-cookie'),null);
 const stored=await db.prepare('SELECT password_hash FROM hafs_customers').first();assert.match(stored.password_hash,/^[a-f0-9]{64}$/);assert.notEqual(stored.password_hash,password);
 assert.equal((await call('login',{email,password:'faux-mot-de-passe'})).status,401);
 const logged=await call('login',{email,password});assert.equal(logged.status,200);
 const session=logged.headers.get('set-cookie');assert.match(session,/HttpOnly; Secure; SameSite=Lax/);auth=preview+'; '+session.split(';')[0];
 assert.deepEqual(await (await call('profile',undefined,{cookie:preview+'; '+auto.split(';')[0]})).json(),{user:null});
 assert.deepEqual(await (await call('session')).json(),{user:{firstName:'Aïcha',hasPhoto:0,isAdmin:1}});
 assert.equal((await call('logout',{})).status,200);
 assert.deepEqual(await (await call('session')).json(),{user:null});
 assert.equal((await admin('/admin/api/state')).status,401);
 const expiredStart=await call('signup/start',{first:'E',last:'D',email:'expire@example.org'});assert.equal(expiredStart.status,201);
 const exp=(await expiredStart.json()).id, stale=sent.textContent.match(/\b\d{6}\b/)[0];
 await db.prepare('UPDATE hafs_signup SET expires=unixepoch()-1 WHERE id=?').bind(exp).run();
 assert.equal((await call('signup/verify',{id:exp,code:stale})).status,400);
 console.log('OK: verification, expiration, replay, private profile, role assignment, guest checkout, account-only order history, logout and safe return paths.');
}finally{await mf.dispose();}
