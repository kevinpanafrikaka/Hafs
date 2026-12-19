import Brand from './Brand.jsx';
import ContactDetails from './ContactDetails.jsx';
import { SocialIcon } from './Icons.jsx';
import { SOCIAL_PLATFORMS } from '../lib/siteSettings.js';
import { STORE_URL } from '../lib/links.js';

// Pied de page commun à toutes les pages de la vitrine.
// dark : fond noir (true) ou blanc (false).
export default function SiteFooter({ settings, dark }) {
  return (
    <footer className={dark ? 'site-footer site-footer-dark' : 'site-footer'}>
      <div className="section-wrap footer-layout">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand />
            <p>Marque de parfums créée où chaque odeur a son propre caractère.</p>
          </div>
          <nav aria-label="Navigation de pied de page">
            <p className="eyebrow">Explorer</p>
            <ul>
              <li><a href="/a-propos/">À propos</a></li>
              <li><a href={STORE_URL}>Boutique</a></li>
              <li><a href="/contact/">Contact</a></li>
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
