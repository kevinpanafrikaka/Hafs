import {createHmac,randomInt} from 'node:crypto';
import {digest,equal,keyFor,now,token} from './auth.js';
import {avatarBytes} from './customer-avatar.js';
import {verificationEmail,verificationMinutes} from './customer-email.js';

const base='/api/customer/', cookie='__Host-hafs_customer', ttl=30*86400; // 30 jours, comme en production
const idPattern=/^[A-Za-z0-9_-]{43}$/;
const err=(message,status)=>Object.assign(new Error(message),{status});
const json=(payload,status=200,headers={})=>Response.json(payload,{status,headers:{'cache-control':'no-store',...headers}});
const getCookie=request=>request.headers.get('Cookie')?.match(/(?:^|; *)__Host-hafs_customer=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
const sessionCookie=(value,maxAge=ttl)=>cookie+'='+value+'; Path=/; Max-Age='+maxAge+'; HttpOnly; Secure; SameSite=Lax';
const mac=(env,value)=>createHmac('sha256',env.REVIEW_KEY).update('hafs-customer:'+value).digest('hex');
const normalize=(s,n)=>typeof s==='string'&&s.length<=n?s.trim().normalize('NFC'):'';
const mail=v=>{const e=normalize(v,254).toLowerCase();return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(e)?e:''};
const senderFor=env=>{
 const email=mail(env.BREVO_SENDER_EMAIL);
 if(!email)throw err('Envoi d’e-mail indisponible.',503);
 return {name:'Hafs Store',email};
};
const clientIP=req=>req.headers.get('CF-Connecting-IP')??'local';

// Private preview runs on a short CPU budget. A separate secret protects the
// password derivation against a database-only leak; never use the preview access key for it.
async function passwordKey(env,password,salt){
 if(!salt.startsWith('p2:'))return keyFor(password,salt);
 if(!env.CUSTOMER_PASSWORD_PEPPER)throw err('Service indisponible, réessayez.',503);
 const input=createHmac('sha256',env.CUSTOMER_PASSWORD_PEPPER).update('hafs-password:'+password).digest();
 const key=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:20000},key,256);
 return Buffer.from(bits).toString('hex');
}

async function body(req,max=4096){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')??''))throw err('Format de demande incorrect.',415);
 if(!req.body)throw err('Demande vide.',400);
 const reader=req.body.getReader();let size=0, data=''; const decoder=new TextDecoder();
 while(true){const {done,value}=await reader.read();if(done)break;if((size+=value.length)>max){await reader.cancel();throw err('Demande trop longue.',413)}data+=decoder.decode(value,{stream:true});}
 try{const v=JSON.parse(data+decoder.decode());if(!v||Array.isArray(v)||typeof v!=='object')throw 0;return v;}catch{throw err('Demande invalide.',400);}
}
export async function profileRow(req,db,columns){
 const raw=getCookie(req);
 if(!raw)return null;
 return db.prepare('SELECT '+columns+' FROM hafs_customer_sessions s JOIN hafs_customers c ON c.id=s.customer_id WHERE s.id_hash=? AND s.expires>?').bind(await digest(raw),now()).first();
}
const photoColumn='EXISTS(SELECT 1 FROM hafs_customer_avatars a WHERE a.customer_id=c.id) AS hasPhoto';
const profileColumns='c.first_name AS firstName, c.last_name AS lastName, c.email, '+photoColumn;
async function bound(env,kind,key,limit,seconds=900){
 const n=now(), end=(Math.floor(n/seconds)+1)*seconds, id=mac(env,[kind,key,end].join(':'));
 const db=env.RECIPE_DB;
 const record=await db.prepare('INSERT INTO hafs_customer_limits(id,attempts,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=attempts+1 WHERE attempts<? RETURNING attempts').bind(id,end,limit).first();
 if(!record)throw err('Trop d’essais, réessayez plus tard.',429);
}
async function prune(db){
 const n=now();
 await db.batch([
  db.prepare('DELETE FROM hafs_signup WHERE expires<=?').bind(n),
  db.prepare('DELETE FROM hafs_customer_sessions WHERE expires<=?').bind(n),
  db.prepare('DELETE FROM hafs_customer_limits WHERE expires<=?').bind(n),
 ]);
}
async function sendCode(env,email,code,sandbox=false,purpose='signup'){
 if(!env.BREVO_API_KEY)throw err('Envoi d’e-mail indisponible.',503);
 const res=await fetch('https://api.brevo.com/v3/smtp/email',{
  method:'POST',headers:{'content-type':'application/json','api-key':env.BREVO_API_KEY},signal:AbortSignal.timeout(10000),
  body:JSON.stringify({sender:senderFor(env),to:[{email}],...verificationEmail(code,purpose),
   ...(sandbox?{headers:{'X-Sib-Sandbox':'drop'}}:{})}),
 }).catch(()=>null);
 if(!res||!res.ok)throw err('E-mail non envoyé, réessayez.',502);
 await res.body?.cancel();
}
export async function customerApi(req,env,ctx){
 const url=new URL(req.url),action=url.pathname.slice(base.length),db=env.RECIPE_DB;
 try{
  if(req.method==='GET'){
   if(action==='session')return json({user:await profileRow(req,db,'c.first_name AS firstName, c.last_name AS lastName, c.email, '+photoColumn+', EXISTS(SELECT 1 FROM hafs_shop_admins a WHERE a.customer_id=c.id) AS isAdmin')});
   if(action==='checkout')return json({user:await profileRow(req,db,'c.first_name AS firstName, c.last_name AS lastName, c.email, c.phone')});
   if(action==='orders'){
    const account=await profileRow(req,db,'c.id');
    if(!account)throw err('Connectez-vous pour retrouver vos achats.',401);
    const rows=await db.prepare('SELECT reference,created_at AS createdAt,subtotal_gnf AS subtotal,delivery_fee_gnf AS deliveryFee,fulfillment,lines FROM orders WHERE customer_id=? ORDER BY created_at DESC,reference DESC LIMIT 50').bind(account.id).all();
    return json({orders:rows.results.map(({lines,...order})=>({...order,lines:JSON.parse(lines)}))});
   }
   if(action==='profile')return json({user:await profileRow(req,db,profileColumns)});
   if(action==='profile/photo'){
    const account=await profileRow(req,db,'c.id');
    const photo=account&&await db.prepare('SELECT image_base64 FROM hafs_customer_avatars WHERE customer_id=?').bind(account.id).first();
    const headers={'cache-control':'private, no-store','x-content-type-options':'nosniff','cross-origin-resource-policy':'same-origin'};
    return photo?new Response(Buffer.from(photo.image_base64,'base64'),{headers:{...headers,'content-type':'image/jpeg'}}):new Response(null,{status:404,headers});
   }
  }
  if(req.method!=='POST')return json({error:'Méthode non autorisée.'},405);
  if(req.headers.get('Origin')!==url.origin)return json({error:'Demande refusée.'},403);
  // Changer son mot de passe depuis Profil : l'ancien est demandé (un téléphone resté connecté
  // ne suffit pas à prendre le compte), puis toutes les AUTRES sessions du compte sont fermées.
  if(action==='profile/password'){
   const raw=getCookie(req);
   const account=await profileRow(req,db,'c.id, c.password_hash AS hash, c.password_salt AS salt');
   if(!account)throw err('Reconnectez-vous pour continuer.',401);
   const data=await body(req);
   const {current,password}=data;
   if(typeof current!=='string'||current.length<1||current.length>128)throw err('Mot de passe actuel incorrect.',400);
   if(typeof password!=='string'||password.length<8||password.length>128)throw err('Mot de passe : 8 à 128 caractères.',400);
   await bound(env,'password-change',account.id,5);
   if(!equal(await passwordKey(env,current,account.salt??'p2:hafs-dummy-check'),account.hash??'0'.repeat(64)))throw err('Mot de passe actuel incorrect.',400);
   const salt='p2:'+token(16), hash=await passwordKey(env,password,salt);
   await db.batch([
    db.prepare('UPDATE hafs_customers SET password_hash=?,password_salt=? WHERE id=?').bind(hash,salt,account.id),
    db.prepare('DELETE FROM hafs_customer_sessions WHERE customer_id=? AND id_hash<>?').bind(account.id,await digest(raw)),
    db.prepare('DELETE FROM hafs_password_reset WHERE customer_id=?').bind(account.id),
   ]);
   return json({ok:true});
  }
  if(['profile','profile/photo','profile/photo/remove'].includes(action)){
   const account=await profileRow(req,db,'c.id');
   if(!account)throw err('Reconnectez-vous pour modifier votre profil.',401);
   const data=await body(req,action==='profile/photo'?132096:4096);
   if(action==='profile'){
    const first=normalize(data.first,80), last=normalize(data.last,80);
    if(!first||!last||/[\p{Cc}]/u.test(first+last))throw err('Indiquez un prénom et un nom valides.',400);
    await bound(env,'profile-update',account.id,30);
    await db.prepare('UPDATE hafs_customers SET first_name=?,last_name=? WHERE id=?').bind(first,last,account.id).run();
   }else if(action==='profile/photo'){
    if(!avatarBytes(data.image))throw err('La photo n’a pas pu être lue. Choisissez une autre image.',400);
    await bound(env,'profile-photo',account.id,20);
    await db.prepare('INSERT INTO hafs_customer_avatars(customer_id,image_base64) VALUES(?,?) ON CONFLICT(customer_id) DO UPDATE SET image_base64=excluded.image_base64').bind(account.id,data.image).run();
   }else{
    await bound(env,'profile-photo',account.id,20);
    await db.prepare('DELETE FROM hafs_customer_avatars WHERE customer_id=?').bind(account.id).run();
   }
   return json({user:await profileRow(req,db,profileColumns)});
  }
  const data=await body(req),ip=clientIP(req);
  if(action==='logout'){
   const raw=getCookie(req);
   if(raw)await db.prepare('DELETE FROM hafs_customer_sessions WHERE id_hash=?').bind(await digest(raw)).run();
   return json({ok:true},200,{'set-cookie':sessionCookie('',0)});
  }
  if(action==='mail-check'){
   await bound(env,'mail-check',ip,2,3600);
   await sendCode(env,senderFor(env).email,'000000',true);
   return json({ok:true,sandbox:true});
  }
  // Mot de passe oublié, en 3 étapes comme l'inscription : e-mail → code à 6 chiffres → nouveau mot de passe.
  if(action==='reset/start'){
   const email=mail(data.email);
   if(!email)throw err('Vérifiez votre adresse e-mail.',400);
   await bound(env,'reset-ip',ip,12,3600);
   await bound(env,'reset-email',email,3,3600);
   ctx?.waitUntil?.(db.prepare('DELETE FROM hafs_password_reset WHERE expires<=?').bind(now()).run().catch(()=>{}));
   const id=token(), account=await db.prepare('SELECT id FROM hafs_customers WHERE email=?').bind(email).first();
   // Même réponse si l'adresse n'a pas de compte : on ne révèle pas qui est client de la boutique.
   if(!account)return json({id},201);
   const code=String(randomInt(100000,1000000));
   await db.prepare('INSERT INTO hafs_password_reset(id,customer_id,code_hash,expires) VALUES(?,?,?,?)').bind(id,account.id,mac(env,id+':'+code),now()+verificationMinutes*60).run();
   try{await sendCode(env,email,code,false,'reset');}catch(e){await db.prepare('DELETE FROM hafs_password_reset WHERE id=?').bind(id).run();throw e;}
   return json({id},201);
  }
  if(action==='reset/verify'){
   const {id,code}=data;
   if(typeof id!=='string'||!idPattern.test(id)||typeof code!=='string'||!/^\d{6}$/.test(code))throw err('Saisissez les 6 chiffres du code.',400);
   await bound(env,'verify-ip',ip,45);
   const proof=token(), codeHash=mac(env,id+':'+code), proofHash=await digest(proof);
   const row=await db.prepare(`UPDATE hafs_password_reset SET tries=tries+1,
    proof_hash=CASE WHEN code_hash=? THEN ? ELSE NULL END,
    expires=CASE WHEN code_hash=? THEN ? ELSE expires END,
    code_hash=CASE WHEN code_hash=? THEN NULL ELSE code_hash END
    WHERE id=? AND expires>? AND tries<5 AND code_hash IS NOT NULL RETURNING proof_hash`)
    .bind(codeHash,proofHash,codeHash,now()+900,codeHash,id,now()).first();
   if(!row?.proof_hash)throw err('Code invalide ou expiré.',400);
   return json({proof});
  }
  if(action==='reset/finish'){
   const {proof,password}=data;
   if(typeof proof!=='string'||!idPattern.test(proof))throw err('Vérifiez d’abord votre e-mail.',400);
   if(typeof password!=='string'||password.length<8||password.length>128)throw err('Mot de passe : 8 à 128 caractères.',400);
   await bound(env,'finish-ip',ip,20);
   const ph=await digest(proof);
   const pending=await db.prepare('SELECT id,customer_id FROM hafs_password_reset WHERE proof_hash=? AND expires>?').bind(ph,now()).first();
   if(!pending)throw err('Délai expiré, recommencez.',400);
   const salt='p2:'+token(16), hash=await passwordKey(env,password,salt);
   // Nouveau mot de passe, puis fermeture de toutes les sessions ouvertes de ce compte (sécurité).
   await db.batch([
    db.prepare('UPDATE hafs_customers SET password_hash=?,password_salt=? WHERE id=?').bind(hash,salt,pending.customer_id),
    db.prepare('DELETE FROM hafs_customer_sessions WHERE customer_id=?').bind(pending.customer_id),
    db.prepare('DELETE FROM hafs_password_reset WHERE customer_id=?').bind(pending.customer_id),
   ]);
   return json({ok:true});
  }
  if(action==='signup/start'){
   const email=mail(data.email), first=normalize(data.first,80), last=normalize(data.last,80);
   if(!first||!last||!email)throw err('Vérifiez nom, prénom et e-mail.',400);
   if(/\.(test|invalid|example|localhost)$/.test(email))throw err('Adresse e-mail non utilisable.',400);
   await bound(env,'start-ip',ip,12,3600);
   await bound(env,'start-email',email,3,3600);
   ctx?.waitUntil?.(prune(db).catch(()=>{}));
   const id=token(), code=String(randomInt(100000,1000000));
   await db.prepare('INSERT INTO hafs_signup(id,email,first_name,last_name,code_hash,expires) VALUES(?,?,?,?,?,?)').bind(id,email,first,last,mac(env,id+':'+code),now()+verificationMinutes*60).run();
   try{await sendCode(env,email,code);}catch(e){await db.prepare('DELETE FROM hafs_signup WHERE id=?').bind(id).run();throw e;}
   return json({id},201);
  }
  if(action==='signup/verify'){
   const {id,code}=data;
   if(typeof id!=='string'||!idPattern.test(id)||typeof code!=='string'||!/^\d{6}$/.test(code))throw err('Saisissez les 6 chiffres du code.',400);
   await bound(env,'verify-ip',ip,45);
   const proof=token(), codeHash=mac(env,id+':'+code), proofHash=await digest(proof);
   const row=await db.prepare(`UPDATE hafs_signup SET tries=tries+1,
    proof_hash=CASE WHEN code_hash=? THEN ? ELSE NULL END,
    expires=CASE WHEN code_hash=? THEN ? ELSE expires END,
    code_hash=CASE WHEN code_hash=? THEN NULL ELSE code_hash END
    WHERE id=? AND expires>? AND tries<5 AND code_hash IS NOT NULL RETURNING proof_hash`)
    .bind(codeHash,proofHash,codeHash,now()+900,codeHash,id,now()).first();
   if(!row?.proof_hash)throw err('Code invalide ou expiré.',400);
   return json({proof});
  }
  if(action==='signup/finish'){
   const {proof,password}=data, residence=normalize(data.residence,100), phone=normalize(data.phone,32);
   if(typeof proof!=='string'||!idPattern.test(proof))throw err('Vérifiez d’abord votre e-mail.',400);
   if(typeof password!=='string'||password.length<8||password.length>128)throw err('Mot de passe : 8 à 128 caractères.',400);
   if((data.residence&&!residence)||(data.phone&&(!phone||!/^\+?[\d\s().-]{6,32}$/.test(phone))))throw err('Vérifiez résidence et téléphone.',400);
   await bound(env,'finish-ip',ip,20);
   const ph=await digest(proof);
   const pending=await db.prepare('SELECT id FROM hafs_signup WHERE proof_hash=? AND expires>?').bind(ph,now()).first();
   if(!pending)throw err('Délai expiré, recommencez.',400);
   const salt='p2:'+token(16), hash=await passwordKey(env,password,salt), id=token();
   const raw=token(), previous=getCookie(req);
   const d=await db.batch([
    db.prepare(`INSERT INTO hafs_customers(id,email,first_name,last_name,password_hash,password_salt,residence,phone,created_at)
     SELECT ?,email,first_name,last_name,?,?,?,?,? FROM hafs_signup WHERE id=? AND proof_hash=? AND expires>?
     ON CONFLICT(email) DO NOTHING RETURNING id`).bind(id,hash,salt,residence||null,phone||null,now(),pending.id,ph,now()),
    db.prepare('INSERT INTO hafs_customer_sessions(id_hash,customer_id,expires) SELECT ?,id,? FROM hafs_customers WHERE id=?').bind(await digest(raw),now()+ttl,id),
    ...(previous?[db.prepare('DELETE FROM hafs_customer_sessions WHERE id_hash=? AND EXISTS(SELECT 1 FROM hafs_customers WHERE id=?)').bind(await digest(previous),id)]:[]),
    db.prepare('DELETE FROM hafs_signup WHERE id=? AND proof_hash=?').bind(pending.id,ph),
   ]);
   if(!d[0]?.results?.length)throw err('Compte existant : connectez-vous.',409);
   return json({ok:true},201,{'set-cookie':sessionCookie(raw)});
  }
  if(action==='login'){
   const email=mail(data.email), password=data.password;
   if(!email||typeof password!=='string'||password.length<1||password.length>128)throw err('E-mail ou mot de passe incorrect.',401);
   await bound(env,'login-ip',ip,40);
   await bound(env,'login-email',email,10);
   const row=await db.prepare('SELECT id,password_hash,password_salt FROM hafs_customers WHERE email=?').bind(email).first();
   const candidate=await passwordKey(env,password,row?.password_salt??'p2:hafs-dummy-check');
   if(!equal(candidate,row?.password_hash??'0'.repeat(64))||!row)throw err('E-mail ou mot de passe incorrect.',401);
   const raw=token(), previous=getCookie(req), stmts=[db.prepare('INSERT INTO hafs_customer_sessions(id_hash,customer_id,expires) VALUES(?,?,?)').bind(await digest(raw),row.id,now()+ttl)];
   if(row.password_salt&&!row.password_salt.startsWith('p2:')){
    const salt='p2:'+token(16);
    stmts.push(db.prepare('UPDATE hafs_customers SET password_hash=?,password_salt=? WHERE id=? AND password_hash=?').bind(await passwordKey(env,password,salt),salt,row.id,row.password_hash));
   }
   if(previous)stmts.push(db.prepare('DELETE FROM hafs_customer_sessions WHERE id_hash=?').bind(await digest(previous)));
   await db.batch(stmts);
   ctx?.waitUntil?.(prune(db).catch(()=>{}));
   return json({ok:true},200,{'set-cookie':sessionCookie(raw)});
  }
  return json({error:'Page introuvable.'},404);
 }catch(e){
  if(Number.isInteger(e?.status))return json({error:e.message},e.status);
  return json({error:'Service indisponible, réessayez.'},503);
 }
}
