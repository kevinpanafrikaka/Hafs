import {readPublishedCatalogue} from './published-catalogue.js';
import {profileRow} from './customer.js';
import {digest} from './auth.js';

const reply=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'no-store'}});
const fail=(error,status)=>reply({error},status);
async function readInput(request,maxBytes=2048){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')??''))return null;
 const reader=request.body?.getReader();
 if(!reader)return null;
 try{
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let text='', bytes=0;
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   bytes+=value.length;
   if(bytes>maxBytes){await reader.cancel();return null;}
   text+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
 }catch{return null;}
}
export async function createTestOrder(request,db,catalogue){
 if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}});
 if(request.headers.get('origin')!==new URL(request.url).origin)return fail('Origine non autorisée.',403);
 if(!db)return fail('Commandes de test indisponibles.',503);
 const input=await readInput(request);
 if(!input||typeof input!=='object'||Object.keys(input).length!==2||
    typeof input.attempt!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(input.attempt))||
    !input.cart||typeof input.cart!=='object'||Array.isArray(input.cart))return fail('Panier invalide.',400);
 try{catalogue??=await readPublishedCatalogue(db);}catch{return fail('Catalogue momentanément indisponible.',503);}
 const entries=Object.entries(input.cart).sort(([a],[b])=>a.localeCompare(b));
 if(!entries.length||entries.length>catalogue.length)return fail('Panier vide ou invalide.',400);
 const lines=[];
 let subtotal=0;
 for(const [id,quantity] of entries){
  const product=catalogue.find(p=>p.id===id&&p.inStock);
  if(!product||!Number.isInteger(quantity)||quantity<1||quantity>(product.maxQuantity??10))return fail('Vérifiez les produits et les quantités du panier.',400);
  lines.push({name:product.name,quantity,unit_price_gnf:product.price});
  subtotal+=quantity*product.price;
 }
 const reference='TEST-'+input.attempt.replaceAll('-','').toUpperCase(), saved=JSON.stringify(lines);
 try{
  const owner=(await profileRow(request,db,'c.id'))?.id??null;
  const existing=await db.prepare('SELECT lines,subtotal_gnf,customer_id FROM test_orders WHERE reference=?').bind(reference).first();
  if(existing)return existing.lines===saved&&existing.customer_id===owner?reply({reference,subtotal:existing.subtotal_gnf}):fail('Le panier a changé. Rouvre la commande de test.',409);
  const stamp=Math.floor(Date.now()/900000);
  const allowed=await db.prepare('INSERT INTO throttle(key,window,hits) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN window=excluded.window THEN hits+1 ELSE 1 END,window=excluded.window WHERE window<>excluded.window OR hits<60 RETURNING hits').bind('shop-test-order:global',stamp).first();
  if(!allowed)return fail('Trop de commandes de test. Réessaie dans quelques minutes.',429);
  const inserted=await db.prepare('INSERT INTO test_orders(reference,customer_name,customer_phone,delivery_address,lines,subtotal_gnf,customer_id) VALUES(?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING reference').bind(reference,'Client recette fictif','000000000','Adresse fictive · Aucune livraison',saved,subtotal,owner).first();
  if(inserted)return reply({reference,subtotal},201);
  const raced=await db.prepare('SELECT lines,subtotal_gnf,customer_id FROM test_orders WHERE reference=?').bind(reference).first();
  return raced?.lines===saved&&raced.customer_id===owner?reply({reference,subtotal:raced.subtotal_gnf}):fail('Le panier a changé. Rouvre la commande de test.',409);
 }catch{return fail('Impossible d’enregistrer la commande de test. Réessaie.',503);}
}

// Commandes de la boutique : enregistrées dans orders (visibles dans l'admin), puis confirmées
// par le client sur WhatsApp. Pas de paiement en ligne (paiement à la livraison), pas de réservation de stock.
const attemptPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function cleanText(value,max){
 if(typeof value!=='string'||value.length>max||/[\p{Cc}]/u.test(value))return null;
 return value.trim().normalize('NFC');
}
function cleanDelivery(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['recipient','phone','email','address'].includes(k)))return null;
 const recipient=cleanText(value.recipient,80),address=cleanText(value.address,140),rawPhone=cleanText(value.phone,24),rawEmail=cleanText(value.email??'',254);
 if(!recipient||!address||address.length<10||!rawPhone||rawEmail===null)return null;
 let phone=rawPhone.replace(/[\s().-]/g,'').replace(/^00(?=\d{8,})/,'+');
 if(/^\d{9}$/.test(phone))phone='+224'+phone;
 if(!(phone.startsWith('+224')?/^\+224\d{9}$/.test(phone):/^\+[1-9]\d{7,14}$/.test(phone)))return null;
 const email=rawEmail.toLowerCase();
 if(email&&!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))return null;
 return {recipient,phone,email:email||null,address};
}
export async function createOrderRequest(request,env){
 if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}});
 if(request.headers.get('origin')!==new URL(request.url).origin)return fail('Origine non autorisée.',403);
 // Ouverture explicite : la variable ORDER_REQUESTS doit valoir "enabled" (voir wrangler.jsonc).
 if(env.ORDER_REQUESTS!=='enabled'||!env.RECIPE_DB)return fail('Demandes de commande indisponibles.',503);
 const db=env.RECIPE_DB,input=await readInput(request,8192);
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==3||!attemptPattern.test(typeof input.attempt==='string'?input.attempt:'')||!input.cart||typeof input.cart!=='object'||Array.isArray(input.cart))return fail('Demande invalide.',400);
 const delivery=cleanDelivery(input.delivery);
 if(!delivery)return fail('Vérifiez les coordonnées de livraison.',400);
 const entries=Object.entries(input.cart).sort(([a],[b])=>a.localeCompare(b));
 if(!entries.length||entries.length>100||entries.some(([id,n])=>id.length>64||!slugPattern.test(id)||!Number.isInteger(n)||n<1||n>10))return fail('Panier vide ou invalide.',400);
 // Référence lisible : HAFS-AAMMJJ-NN, par exemple HAFS-261220-01 pour la 1re commande du 20/12/2026.
 // Le jour est celui de Conakry, qui est à l'heure UTC toute l'année.
 const prefix='HAFS-'+new Date().toISOString().slice(2,10).replaceAll('-','')+'-';
 // Clé de tentative : un client qui renvoie la même commande (double clic, coupure réseau)
 // retrouve la même référence au lieu de créer une 2e commande.
 const key=input.attempt+':';
 try{
  const owner=(await profileRow(request,db,'c.id'))?.id??null;
  const fingerprint=key+await digest(JSON.stringify({entries,delivery,owner}));
  const existing=()=>db.prepare("SELECT reference,request_fingerprint,subtotal_gnf FROM orders WHERE request_fingerprint>=? AND request_fingerprint<? LIMIT 1").bind(key,input.attempt+';').first();
  const respond=row=>row?.request_fingerprint===fingerprint?reply({reference:row.reference,subtotal:row.subtotal_gnf,deliveryFee:null,payment:'unpaid'}):fail('Cette tentative correspond à une autre commande. Rechargez la page avant de recommencer.',409);
  // Check before reading the catalogue: a retry stays valid if prices or stocks changed.
  const previous=await existing();
  if(previous)return respond(previous);
  const catalogue=await readPublishedCatalogue(db),lines=[];
  let subtotal=0;
  for(const [id,quantity] of entries){
   const product=catalogue.find(p=>p.id===id&&p.inStock);
   if(!product||quantity>product.maxQuantity)return fail('Vérifiez les produits et les quantités du panier.',400);
   lines.push({id,name:product.name,quantity,unit_price_gnf:product.price});
   subtotal+=quantity*product.price;
  }
  if(!Number.isSafeInteger(subtotal)||subtotal<=0)return fail('Montant invalide.',400);
  const stamp=Math.floor(Date.now()/900000);
  const allowed=await db.prepare('INSERT INTO throttle(key,window,hits) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN window=excluded.window THEN hits+1 ELSE 1 END,window=excluded.window WHERE window<>excluded.window OR hits<60 RETURNING hits').bind('shop-order-request',stamp).first();
  if(!allowed)return fail('Trop de commandes en ce moment. Réessayez dans quelques minutes.',429);
  // Une seule requête SQL, donc exécutée d'un bloc : elle calcule le numéro suivant du jour
  // (01, 02…) et n'insère rien si cette tentative a déjà été enregistrée entre-temps.
  const insert=db.prepare(`INSERT INTO orders(reference,customer_name,customer_phone,delivery_address,lines,subtotal_gnf,customer_email,customer_id,request_fingerprint)
   SELECT ?1||printf('%02d',(SELECT coalesce(max(CAST(substr(reference,?2) AS INTEGER)),0)+1 FROM orders WHERE reference>=?1 AND reference<?3)),?4,?5,?6,?7,?8,?9,?10,?11
   WHERE NOT EXISTS(SELECT 1 FROM orders WHERE request_fingerprint>=?12 AND request_fingerprint<?13)
   ON CONFLICT(reference) DO NOTHING RETURNING reference`).bind(prefix,prefix.length+1,prefix.slice(0,-1)+'.',delivery.recipient,delivery.phone,delivery.address,JSON.stringify(lines),subtotal,delivery.email,owner,fingerprint,key,input.attempt+';');
  // Rare : deux clients différents à la même milliseconde. La base refuse le doublon, on réessaie.
  for(let i=0;i<3;i++){
   const inserted=await insert.first();
   if(inserted)return reply({reference:inserted.reference,subtotal,deliveryFee:null,payment:'unpaid'},201);
   const again=await existing();
   if(again)return respond(again);
  }
  return fail('Impossible d’enregistrer la commande. Réessayez.',503);
 }catch{return fail('Impossible d’enregistrer la commande. Réessayez.',503);}
}
