import {availableStates,readCategories,addCategory,readOrders,readOrder,updateOrder} from './admin-shop.js';
import {cleanSite,readSite} from './admin-site-content.js';
import {readPartners,savePartner} from './partners.js';
import {mediaPath,videoPath,storePhoto,servePhoto} from './admin-media.js';
import {now} from './auth.js';
import {profileRow} from './customer.js';
const json=(v,status=200,more={})=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow',...more}});
const err=(error,status)=>json({error},status);
const validSlug=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=64;
const acceptablePhoto=s=>typeof s==='string'&&/^\/(?:media|assets)\/[a-z0-9/_-]+\.(?:jpg|jpeg|png|webp|avif)$/i.test(s)&&s.length<=220;
function productSlug(name){
 if(typeof name!=='string')return 'produit';
 return name.slice(0,100).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,54).replace(/-$/,'')||'produit';
}
function cleanProduct(x,slug){
 if(!validSlug(slug)||typeof x.name!=='string'||x.name.trim().length<1||x.name.length>100||typeof x.notes!=='string'||x.notes.length>450||!(x.image===''||acceptablePhoto(x.image)))return null;
 const category=x.category??'parfums';
 const price=x.price===''||x.price==null?null:typeof x.price==='string'&&/^\d{1,10}$/.test(x.price)?Number(x.price):x.price;
 const stock=x.stock===''||x.stock==null?null:typeof x.stock==='string'&&/^\d{1,7}$/.test(x.stock)?Number(x.stock):x.stock;
 if(stock!==null&&(!Number.isSafeInteger(stock)||stock<0||stock>9999999))return null;
 const availability=stock===null?(x.availability??'unavailable'):stock>0?'available':'unavailable';
 if(!validSlug(category)||!availableStates.includes(availability)||(price!==null&&(!Number.isSafeInteger(price)||price<1||price>999999999)))return null;
 return JSON.stringify({slug,name:x.name.trim(),notes:x.notes.trim(),image:x.image,category,availability,price,stock});
}
async function consume(db,key,limit){
 const stamp=Math.floor(now()/900);
 const r=await db.prepare('INSERT INTO throttle(key,window,hits) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN window=excluded.window THEN hits+1 ELSE 1 END,window=excluded.window WHERE window<>excluded.window OR hits<? RETURNING hits').bind(key,stamp,limit).first();
 return !!r;
}
async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')??''))throw new Error('bad-body');
 const rd=req.body?.getReader(), chunks=[];let n=0;
 if(!rd)throw new Error('bad-body');
 for(;;){const {value,done}=await rd.read();if(done)break;n+=value.length;if(n>8192){await rd.cancel();throw new Error('bad-body');}chunks.push(value);}
 try {const v=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!v||Array.isArray(v)||typeof v!=='object')throw 0;return v;}catch{throw new Error('bad-body');}
}

const adminAssets={
 '/admin':'page.txt','/admin/':'page.txt','/admin/assets/app.js':'app.js','/admin/assets/product-grid.js':'product-grid.js','/admin/assets/admin-select.js':'admin-select.js','/admin/assets/style.css':'style.css',
 '/admin/assets/logo.svg':'logo.svg','/admin/assets/fonts/fraunces-normal.woff2':'fonts/fraunces-normal.woff2',
 '/admin/assets/fonts/source-sans-3.woff2':'fonts/source-sans-3.woff2',
};
const types={txt:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',woff2:'font/woff2'};
function secure(res){
 const outcome=new Response(res.body,res);
 for(const [name,value] of Object.entries({
  'Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
  'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff',
  'Cross-Origin-Resource-Policy':'same-origin',
 }))outcome.headers.set(name,value);
 return outcome;
}
export async function adminModule(req,env){
 try{
  const url=new URL(req.url),path=url.pathname,db=env.RECIPE_DB;
  const landing=path==='/admin'||path==='/admin/';
  const account=await profileRow(req,db,'c.id, (SELECT a.editor_username FROM hafs_shop_admins a WHERE a.customer_id=c.id) AS editor');
  if(!account){
   if(req.method==='GET'&&landing){
    // Garde la commande demandée (lien du message WhatsApp) pour y revenir après la connexion.
    const order=url.searchParams.get('commande'),back='/admin'+(/^HAFS-[0-9A-Z-]{6,20}$/.test(order??'')?'?commande='+order:'');
    return secure(new Response(null,{status:303,headers:{Location:'/connexion?retour='+encodeURIComponent(back)}}));
   }
   return err('Connecte-toi pour continuer.',401);
  }
  if(!account.editor)return err('Cet espace est réservé à l’administration.',403);
  const actor=await db.prepare('SELECT username,label FROM users WHERE username=?').bind(account.editor).first();
  if(!actor)return err('Cet espace est réservé à l’administration.',403);
  if(Object.hasOwn(adminAssets,path)){
   if(req.method!=='GET'&&req.method!=='HEAD')return err('Méthode non autorisée.',405);
   const asset=adminAssets[path],target=new URL('/admin-ui/'+asset,url.origin);
   const raw=await env.ASSETS.fetch(new Request(target,{method:req.method}));
   const out=secure(raw);
   if(out.ok)out.headers.set('Content-Type',types[asset.split('.').at(-1)]);
   return out;
  }
  if(!path.startsWith('/admin/api/'))return err('Page introuvable.',404);
  const p=path.slice('/admin'.length);
  if(req.method!=='GET'&&req.method!=='POST')return err('Méthode non autorisée.',405);
  if(req.method==='POST'&&req.headers.get('origin')!==url.origin)return err('Origine non autorisée.',403);
  if(req.method==='POST'&&(p==='/api/photo'||p==='/api/video')){
   if(!env.MEDIA)return err('Stockage photo non configuré.',503);
   if(!await consume(db,'photo:'+actor.username,25))return err('Trop de fichiers envoyés. Réessaie plus tard.',429);
   const photo=await storePhoto(req,env.MEDIA,p==='/api/video');
   return photo.error?err(photo.error,photo.status):json(photo,201);
  }
  if(req.method==='GET'&&p.startsWith('/api/photo/')){
   const key=p.replace('/api/photo/','/media/').match(mediaPath)?.[1]??p.replace('/api/photo/','/media/').match(videoPath)?.[1];
   return key&&env.MEDIA?secure(await servePhoto(env.MEDIA,key,'GET',req.headers)):err('Photo introuvable.',404);
  }
  if(req.method==='GET'&&p==='/api/state'){
   const [items,events]=await db.batch([db.prepare('SELECT slug,draft,live,rev FROM products ORDER BY slug'),db.prepare('SELECT events.*,users.label FROM events JOIN users ON username=actor ORDER BY id DESC LIMIT 25')]);
   return json({actor:{label:actor.label},items:items.results.map(x=>({...x,draft:JSON.parse(x.draft),live:JSON.parse(x.live)})),events:events.results});
  }
  const output=r=>r.error?err(r.error,r.status):json(r.data,r.status??200);
  if(p==='/api/categories')return req.method==='GET'?json(await readCategories(db)):output(await addCategory(db,await body(req)));
  if(p==='/api/partners')return req.method==='GET'?json(await readPartners(db)):output(await savePartner(db,env.MEDIA,await body(req),actor.username));
  if(p==='/api/orders'&&req.method==='GET')return output(await readOrders(db,url));
  if(p.startsWith('/api/orders/')){
   const ref=p.slice('/api/orders/'.length);
   return output(req.method==='GET'?await readOrder(db,ref):await updateOrder(db,ref,await body(req)));
  }
  if(req.method==='GET'&&p==='/api/site')return json(await readSite(db,true));
  if(req.method==='POST'&&(p==='/api/site/draft'||p==='/api/site/publish')){
   const b=await body(req), site=await readSite(db,true);
   if(b.rev!==site.rev)return err('Les réglages ont changé. Recharge avant de réessayer.',409);
   const publish=p==='/api/site/publish';
   const value=publish?JSON.stringify(site.draft):cleanSite(b);
   if(!value)return err('Vérifie les coordonnées, les adresses et les médias.',400);
   const data=JSON.parse(value);
   for(const path of [data.hero.image,data.hero.video].filter(Boolean)){
    if(!env.MEDIA||!await env.MEDIA.head(path.slice(7)))return err('Envoie à nouveau le média manquant.',400);
   }
   if(publish&&value===JSON.stringify(site.live))return json({ok:true,rev:site.rev});
   const update=await db.prepare(publish?'UPDATE site_content SET live=?,rev=rev+1,edited_by=? WHERE id=1 AND rev=? RETURNING rev':'UPDATE site_content SET draft=?,rev=rev+1,edited_by=? WHERE id=1 AND rev=? RETURNING rev').bind(value,actor.username,b.rev).first();
   return update?json({ok:true,rev:update.rev}):err('Les réglages ont changé. Recharge avant de réessayer.',409);
  }
  if(req.method!=='POST')return err('Page introuvable.',404);
  const b=await body(req),slug=b.slug;
  if(p==='/api/draft'&&(!validSlug(b.category??'parfums')||!await db.prepare('SELECT 1 FROM categories WHERE slug=?').bind(b.category??'parfums').first()))return err('Choisis une catégorie existante.',400);
  if(p==='/api/draft'&&slug===undefined&&b.rev===0){
   const base=productSlug(b.name);
   for(let n=1;n<=24;n++){
    const candidate=n===1?base:n===24?base+'-'+crypto.randomUUID().slice(0,8):base+'-'+n;
    const draft=cleanProduct(b,candidate);
    if(!draft)return err('Vérifie les informations de la fiche, notamment le prix, le stock et la photo.',400);
    const created=await db.prepare('INSERT INTO products VALUES(?,?,NULL,1,?) ON CONFLICT DO NOTHING RETURNING rev').bind(candidate,draft,actor.username).first();
    if(created)return json({ok:true,slug:candidate,rev:created.rev});
   }
   return err('Impossible de créer la fiche pour le moment. Réessaie.',409);
  }
  if(!validSlug(slug)||!Number.isSafeInteger(b.rev)||b.rev<0)return err('Référence ou version invalide.',400);
  let changed;
  if(p==='/api/draft'){
   const draft=cleanProduct(b,slug);
   if(!draft)return err('Vérifie les informations de la fiche, notamment le prix, le stock et la photo.',400);
   changed=b.rev===0?
    await db.prepare('INSERT INTO products VALUES(?,?,NULL,1,?) ON CONFLICT DO NOTHING RETURNING rev').bind(slug,draft,actor.username).first():
    await db.prepare('UPDATE products SET draft=?,rev=rev+1,edited_by=? WHERE slug=? AND rev=? RETURNING rev').bind(draft,actor.username,slug,b.rev).first();
  }else if(p==='/api/publish'||p==='/api/unpublish'){
   const x=await db.prepare('SELECT draft,live,rev FROM products WHERE slug=?').bind(slug).first();
   if(!x||x.rev!==b.rev)return err('La fiche a changé. Recharge avant de réessayer.',409);
   const live=p==='/api/publish'?x.draft:null;
   if(live){
    const product=JSON.parse(live);
    if(!Number.isSafeInteger(product.price)||product.price<1)return err('Enregistre un prix en GNF avant de publier.',400);
    if(!Number.isSafeInteger(product.stock)||product.stock<0)return err('Enregistre un stock avant de publier. Tu peux saisir 0.',400);
    const key=product.image.match(mediaPath)?.[1];
    if(!key || !env.MEDIA || !await env.MEDIA.head(key))return err('Téléverse une vraie photo avant de publier.',400);
   }
   if(live===x.live)return json({ok:true,rev:x.rev});
   changed=await db.prepare('UPDATE products SET live=?,rev=rev+1,edited_by=? WHERE slug=? AND rev=? RETURNING rev').bind(live,actor.username,slug,b.rev).first();
  }else return err('Page introuvable.',404);
  return changed?json({ok:true,slug,rev:changed.rev}):err('La fiche a changé. Recharge avant de réessayer.',409);
 }catch(e){if(e.message==='bad-body')return err('Requête invalide.',400);return err('Administration momentanément indisponible.',503);}
}

