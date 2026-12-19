import React,{useEffect,useState} from 'react';
import './footer.css';

const vitrine = 'https://home.hafsa.workers.dev';
export const contactUrl = vitrine + '/contact/';
// Mêmes liens que le pied de page de la vitrine (Accueil, Notre histoire, Boutique, Contact).
const footerLinks = [['Accueil', vitrine + '/'], ['Notre histoire', vitrine + '/a-propos/'], ['Contact', contactUrl]];
// Réseaux acceptés, avec les seuls domaines autorisés (mêmes règles que l'admin et la vitrine).
const socialPlatforms = [
  ['instagram','Instagram',['instagram.com','www.instagram.com']],
  ['facebook','Facebook',['facebook.com','www.facebook.com','m.facebook.com']],
  ['tiktok','TikTok',['tiktok.com','www.tiktok.com','vm.tiktok.com']],
];
// Valeurs affichées tant que /api/site-settings n'a pas répondu (ou en cas d'erreur).
const defaults = {email:'contact@hafs.com', phone:'+224620747534', location:'Conakry, Guinée', socials:{}};

function cleanSocial(value, hosts){
  if(typeof value!=='string'||value.length>500)return '';
  try{const u=new URL(value);return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.port&&!u.username&&!u.password&&u.pathname!=='/'?u.href:'';}catch{return '';}
}
// Nettoie la réponse du serveur : une valeur invalide est remplacée par la valeur par défaut.
function normalize(raw){
  const email=typeof raw?.email==='string'?raw.email.trim():defaults.email;
  const phone=typeof raw?.phone==='string'?raw.phone.replace(/\s+/g,''):defaults.phone;
  return {
    email: email===''||/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)?email:defaults.email,
    phone: phone===''||/^\+[1-9][0-9]{6,14}$/.test(phone)?phone:defaults.phone,
    location: typeof raw?.location==='string'?raw.location.trim().slice(0,180):defaults.location,
    socials: Object.fromEntries(socialPlatforms.map(([key,,hosts])=>[key,cleanSocial(raw?.socials?.[key],hosts)])),
  };
}
// +224620747534 → +224 620 74 75 34
const formatPhone=phone=>phone.replace(/^(\+224)(\d{3})(\d{2})(\d{2})(\d{2})$/,'$1 $2 $3 $4 $5');

// Coordonnées réglées dans l'admin (Réglages du site → Publier), les mêmes que sur la vitrine.
function useSiteSettings(){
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

function SocialIcon({ platform }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {platform === 'instagram' && <g fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><circle cx="12" cy="12" r="3.7" /><circle cx="17.2" cy="6.9" r=".8" fill="currentColor" stroke="none" /></g>}
    {platform === 'facebook' && <path fill="currentColor" d="M14.3 21v-8.1h2.75l.4-3.15H14.3v-2c0-.9.27-1.55 1.6-1.55h1.68V3.36a21 21 0 0 0-2.45-.12c-2.48 0-4.17 1.52-4.17 4.28v2.23H8.2v3.15h2.76V21z" />}
    {platform === 'tiktok' && <path fill="currentColor" d="M15.1 3h-3v12.08a2.53 2.53 0 1 1-2.52-2.53c.29 0 .58.05.85.15V9.65a5.55 5.55 0 1 0 4.67 5.5V9.14a7.3 7.3 0 0 0 4.16 1.3V7.47A4.18 4.18 0 0 1 15.1 3z" />}
  </svg>;
}

function ContactIcon({ name }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name === 'email' && <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>}
    {name === 'phone' && <path d="M8 3H5a2 2 0 0 0-2 2 16 16 0 0 0 16 16 2 2 0 0 0 2-2v-3l-5-2-1.6 2a12 12 0 0 1-6.4-6.4L10 8 8 3Z" />}
    {name === 'location' && <><path d="M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>}
  </svg>;
}
export default function ShopFooter({catalogueHref="#catalogue"}){
 const settings=useSiteSettings();
 const links=[footerLinks[0],footerLinks[1],['Boutique',catalogueHref],footerLinks[2]];
 return <footer className="shop-footer">
  <div className="shell footer-layout">
   <div className="footer-main">
    <div className="footer-brand">
     <img src="/assets/hafs.svg" alt="HAFS" width="402" height="198" loading="lazy" decoding="async"/>
     <p>HAFS, une maison où chaque création a son propre caractère.</p>
    </div>
    <nav aria-label="Navigation de pied de page">
     <p className="footer-label">Explorer</p>
     <ul>
      {links.map(([label,href])=><li key={label}><a href={href}>{label}</a></li>)}
     </ul>
    </nav>
    <div className="footer-contact">
     <p className="footer-label">Contact</p>
     <ul className="footer-details">
      {settings.email&&<li><a href={'mailto:'+settings.email}><ContactIcon name="email"/><span>{settings.email}</span></a></li>}
      {settings.phone&&<li><a href={'tel:'+settings.phone}><ContactIcon name="phone"/><span>{formatPhone(settings.phone)}</span></a></li>}
      {settings.location&&<li className="footer-location"><ContactIcon name="location"/><span>{settings.location}</span></li>}
     </ul>
    </div>
   </div>
   <div className="footer-bottom">
    <small>© {new Date().getFullYear()} HAFS</small>
    <ul className="footer-socials" aria-label="Réseaux sociaux">
     {socialPlatforms.map(([key,label])=><li key={key}>{settings.socials[key]
      ?<a aria-label={label} href={settings.socials[key]}><SocialIcon platform={key}/></a>
      // Pas encore d'adresse dans l'admin : l'icône est affichée mais n'est pas cliquable.
      :<span role="img" aria-label={label+' : lien à venir'}><SocialIcon platform={key}/></span>}</li>)}
    </ul>
   </div>
  </div>
 </footer>;
}
