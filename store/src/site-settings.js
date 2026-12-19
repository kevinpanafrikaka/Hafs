import {useEffect,useState} from 'react';

// Réglages publics de HAFS (admin → Réglages → Publier), lus via /api/site-settings.
// Utilisés par le pied de page et par le bouton WhatsApp de la commande.
export const socialPlatforms = [
  ['instagram','Instagram',['instagram.com','www.instagram.com']],
  ['facebook','Facebook',['facebook.com','www.facebook.com','m.facebook.com']],
  ['tiktok','TikTok',['tiktok.com','www.tiktok.com','vm.tiktok.com']],
];
// Valeurs affichées tant que /api/site-settings n'a pas répondu (ou en cas d'erreur).
const defaults = {email:'contact@hafs.com', phone:'+224620747534', whatsapp:'+224620747534', location:'Conakry, Guinée', socials:{}};
const phonePattern=/^\+[1-9][0-9]{6,14}$/;

function cleanSocial(value, hosts){
  if(typeof value!=='string'||value.length>500)return '';
  try{const u=new URL(value);return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.port&&!u.username&&!u.password&&u.pathname!=='/'?u.href:'';}catch{return '';}
}
// Nettoie la réponse du serveur : une valeur invalide est remplacée par la valeur par défaut.
function normalize(raw){
  const email=typeof raw?.email==='string'?raw.email.trim():defaults.email;
  const phone=typeof raw?.phone==='string'?raw.phone.replace(/\s+/g,''):defaults.phone;
  // WhatsApp vide ou absent : on reprend le numéro par défaut, pour que la commande reste possible.
  const whatsapp=typeof raw?.whatsapp==='string'?raw.whatsapp.replace(/\s+/g,''):'';
  return {
    email: email===''||/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)?email:defaults.email,
    phone: phone===''||phonePattern.test(phone)?phone:defaults.phone,
    whatsapp: phonePattern.test(whatsapp)?whatsapp:defaults.whatsapp,
    location: typeof raw?.location==='string'?raw.location.trim().slice(0,180):defaults.location,
    socials: Object.fromEntries(socialPlatforms.map(([key,,hosts])=>[key,cleanSocial(raw?.socials?.[key],hosts)])),
  };
}
// +224620747534 → +224 620 74 75 34
export const formatPhone=phone=>phone.replace(/^(\+224)(\d{3})(\d{2})(\d{2})(\d{2})$/,'$1 $2 $3 $4 $5');

export function useSiteSettings(){
  const [settings,setSettings]=useState(defaults);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/site-settings',{headers:{Accept:'application/json'},signal:controller.signal})
      .then(r=>r.ok?r.json():null)
      .then(data=>{if(data&&!controller.signal.aborted)setSettings(normalize(data));})
      .catch(()=>{});
    return ()=>controller.abort();
  },[]);
  return settings;
}
