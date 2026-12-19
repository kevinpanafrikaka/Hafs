import React from 'react';
import './footer.css';

const vitrine = 'https://home.hafsa.workers.dev';
export const contactUrl = vitrine + '/contact/';
const socialPlatforms = [['instagram','Instagram'],['facebook','Facebook'],['tiktok','TikTok']];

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
 return <footer className="shop-footer">
  <div className="shell footer-layout">
   <div className="footer-main">
    <div className="footer-brand">
     <img src="/assets/hafs.svg" alt="HAFS" width="402" height="198" loading="lazy" decoding="async"/>
     <p>Marque de parfums créée où chaque odeur a son propre caractère.</p>
    </div>
    <nav aria-label="Navigation de pied de page">
     <p className="footer-label">Explorer</p>
     <ul>
      <li><a href={vitrine+'/a-propos/'}>À propos</a></li>
      <li><a href={catalogueHref}>Boutique</a></li>
      <li><a href={contactUrl}>Contact</a></li>
     </ul>
    </nav>
    <div className="footer-contact">
     <p className="footer-label">Contact</p>
     <ul className="footer-details">
      <li><a href="mailto:contact@hafs.com"><ContactIcon name="email"/><span>contact@hafs.com</span></a></li>
      <li><a href="tel:+224629536227"><ContactIcon name="phone"/><span>+224 629 53 62 27</span></a></li>
      <li className="footer-location"><ContactIcon name="location"/><span>Conakry, Guinée</span></li>
     </ul>
    </div>
   </div>
   <div className="footer-bottom">
    <small>© {new Date().getFullYear()} HAFS</small>
    <ul className="footer-socials" aria-label="Réseaux sociaux">
     {socialPlatforms.map(([key,label])=><li key={key}><span role="img" aria-label={label+' : lien à venir'}><SocialIcon platform={key}/></span></li>)}
    </ul>
   </div>
  </div>
 </footer>;
}
