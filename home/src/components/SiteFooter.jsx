import Brand from './Brand.jsx';
import ContactDetails from './ContactDetails.jsx';
import { SocialIcon } from './Icons.jsx';
import { SOCIAL_PLATFORMS } from '../lib/siteSettings.js';
import { FOOTER_LINKS } from '../lib/links.js';

// Pied de page commun à toutes les pages de la vitrine : toujours sur fond noir.
export default function SiteFooter({ settings }) {
  return (
    <footer className="site-footer site-footer-dark">
      <div className="section-wrap footer-layout">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand />
            <p>HAFS, une maison où chaque création a son propre caractère.</p>
          </div>
          <nav aria-label="Navigation de pied de page">
            <p className="eyebrow">Explorer</p>
            <ul>
              {FOOTER_LINKS.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}
            </ul>
          </nav>
          <div className="footer-contact">
            <p className="eyebrow">Contact</p>
            <ContactDetails settings={settings} icons />
          </div>
        </div>
        <div className="footer-bottom">
          <small>© {new Date().getFullYear()} HAFS</small>
          <ul className="footer-socials" aria-label="Réseaux sociaux">
            {SOCIAL_PLATFORMS.map(({ key, label }) => (
              <li key={key}>
                {settings.socials[key] ? (
                  <a aria-label={label} href={settings.socials[key]}><SocialIcon platform={key} /></a>
                ) : (
                  // Pas encore d'adresse : l'icône est affichée mais n'est pas cliquable.
                  <span role="img" aria-label={label + ' : lien à venir'}><SocialIcon platform={key} /></span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
