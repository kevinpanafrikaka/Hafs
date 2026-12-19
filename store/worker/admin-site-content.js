import {mediaPath,videoPath} from './admin-media.js';
const hosts={
 instagram:['instagram.com','www.instagram.com'],
 facebook:['facebook.com','www.facebook.com','m.facebook.com'],
 tiktok:['tiktok.com','www.tiktok.com','vm.tiktok.com']
};
function social(raw,network){
 if(raw==='')return raw;
 if(typeof raw!=='string'||raw.length>500)return null;
 try{
  const u=new URL(raw);
  if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.pathname!=='/'&&hosts[network].includes(u.hostname))return u.href;
 }catch{}
 return null;
}
export function cleanSite(x){
 if(typeof x.email!=='string'||x.email.length>180||typeof x.phone!=='string'||typeof x.location!=='string'||x.location.length>180)return null;
 const email=x.email.trim(),phone=x.phone.replace(/\s+/g,''),location=x.location.trim();
 // WhatsApp : facultatif (les anciens réglages ne l'ont pas), même format international que le téléphone.
 if(x.whatsapp!==undefined&&typeof x.whatsapp!=='string')return null;
 const whatsapp=(x.whatsapp??'').replace(/\s+/g,'');
 if(whatsapp&&!/^\+[1-9][0-9]{6,14}$/.test(whatsapp))return null;
 if(email&&!/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))return null;
 if(phone&&!/^\+[1-9][0-9]{6,14}$/.test(phone))return null;
 const socials=Object.fromEntries(Object.keys(hosts).map(k=>[k,social(x.socials?.[k],k)]));
 if(Object.values(socials).some(v=>v===null))return null;
 const image=x.hero?.image,video=x.hero?.video;
 if(typeof image!=='string'||typeof video!=='string'||(image&&!mediaPath.test(image))||(video&&!videoPath.test(video)))return null;
 return JSON.stringify({email,phone,whatsapp,location,socials,hero:{image,video}});
}
export async function readSite(db,withDraft=false){
 const q=await db.prepare(withDraft?'SELECT draft,live,rev FROM site_content WHERE id=1':'SELECT live FROM site_content WHERE id=1').first();
 if(!q)throw new Error('missing site content');
 return withDraft?{draft:JSON.parse(q.draft),live:JSON.parse(q.live),rev:q.rev}:JSON.parse(q.live);
}

