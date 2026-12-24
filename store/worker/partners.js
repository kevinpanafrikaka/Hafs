import {mediaPath} from './admin-media.js';
import {now} from './auth.js';

// Partenaires : lus par la vitrine (route publique), modifiés dans l'admin (onglet Partenaires).
// Le logo est soit un envoi de l'admin (/media/…), soit un fichier livré avec le site (/assets/partenaire-….png).
const assetLogo=/^\/assets\/partenaire-[a-z0-9-]{1,60}\.(?:png|webp)$/;
const columns='id,name,note,url,logo,visible,rev';
const row=r=>({...r,visible:r.visible===1});
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};

export async function readPartners(db){
 return (await db.prepare('SELECT '+columns+' FROM partners ORDER BY created_at,id').all()).results.map(row);
}
// Adresse du site : facultative, en https uniquement. On accepte « exemple.com » et on ajoute https://.
function cleanUrl(raw){
 const text=raw.trim();
 if(!text)return '';
 try{
  const u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(text)?text:'https://'+text);
  if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')&&u.href.length<=300)return u.href;
 }catch{}
 return null;
}
export async function savePartner(db,media,b,actor){
 if(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>60)return {status:400,error:'Le nom doit faire entre 1 et 60 caractères.'};
 if(typeof b.note!=='string'||b.note.trim().length>140)return {status:400,error:'La phrase ne doit pas dépasser 140 caractères.'};
 if(typeof b.url!=='string'||typeof b.visible!=='boolean')return {status:400,error:'Vérifie les informations du partenaire.'};
 const url=cleanUrl(b.url);
 if(url===null)return {status:400,error:'L’adresse du site doit commencer par https://'};
 const key=typeof b.logo==='string'?b.logo.match(mediaPath)?.[1]:null;
 if(!(key?media&&await media.head(key):assetLogo.test(b.logo??'')))return {status:400,error:'Ajoute le logo du partenaire.'};
 const values=[b.name.trim(),b.note.trim(),url,b.logo,b.visible?1:0,actor];
 if(b.id===undefined){
  const created=await db.prepare('INSERT INTO partners(name,note,url,logo,visible,edited_by,id,created_at) VALUES(?,?,?,?,?,?,?,?) RETURNING '+columns).bind(...values,crypto.randomUUID(),now()).first();
  return {status:201,data:row(created)};
 }
 if(typeof b.id!=='string'||!Number.isSafeInteger(b.rev))return {status:400,error:'Partenaire invalide.'};
 const changed=await db.prepare('UPDATE partners SET name=?,note=?,url=?,logo=?,visible=?,edited_by=?,rev=rev+1 WHERE id=? AND rev=? RETURNING '+columns).bind(...values,b.id,b.rev).first();
 return changed?{data:row(changed)}:{status:409,error:'Ce partenaire a changé. Recharge la page avant de réessayer.'};
}
// Vrai si l'image est le logo d'un partenaire affiché : elle peut alors être servie au public.
export async function isPartnerLogo(db,path){
 return !!await db.prepare('SELECT 1 AS visible FROM partners WHERE visible=1 AND logo=? LIMIT 1').bind(path).first();
}
// Route publique GET /api/partners : seulement les partenaires affichés, sans les champs internes.
export async function publicPartnersRoute(request,env){
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405,headers:{...headers,allow:'GET, HEAD'}});
 try{
  const partners=(await readPartners(env.RECIPE_DB)).filter(p=>p.visible).map(({id,name,note,url,logo})=>({id,name,note,url,logo}));
  return new Response(request.method==='HEAD'?null:JSON.stringify({partners}),{headers});
 }catch{
  return new Response(JSON.stringify({error:'Partenaires momentanément indisponibles.'}),{status:503,headers});
 }
}
