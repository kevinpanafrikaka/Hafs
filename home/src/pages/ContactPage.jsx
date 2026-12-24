import HeroWord from '../components/HeroWord.jsx';
import { ContactIcon, ChannelArrowIcon } from '../components/Icons.jsx';
import { STORE_URL } from '../lib/links.js';
import { formatPhone } from '../lib/siteSettings.js';
import { useReveal } from '../hooks/useReveal.js';

// Mots du titre « Parlons … » (à valider avec Hafsa).
const HERO_WORDS = ['parfum', 'cadeau', 'envies'];

// Page Contact : trois cartes cliquables, « Appeler », « WhatsApp » et « Écrire ».
export default function ContactPage({ settings }) {
  useReveal([settings]); // apparition au défilement, comme sur l'accueil
  return (
    <>
      <section className="contact-hero" aria-labelledby="contact-hero-title">
        <picture className="contact-hero-picture" aria-hidden="true">
          <source media="(max-width: 760px)" srcSet="/assets/hafs-contact-mobile.webp" />
          <img src="/assets/hafs-contact.webp" alt="" width="1672" height="941" fetchPriority="high" />
        </picture>
        <div className="section-wrap contact-hero-content">
          <h1 id="contact-hero-title" className="hero-enter">
            {/* Phrase fixe pour les lecteurs d'écran ; la version animée leur est cachée. */}
            <span className="sr-only">Parlons {HERO_WORDS[0]}.</span>
            <span aria-hidden="true">Parlons <HeroWord words={HERO_WORDS} />.</span>
          </h1>
          <p className="hero-enter hero-enter-late">Une question sur nos créations ou besoin d’aide pour choisir ? Écrivez-nous ou appelez-nous.</p>
        </div>
      </section>

      <div className="contact-band">
        <section className="section-wrap contact-channels" aria-labelledby="contact-title">
          <div className="contact-channels-intro">
            <h2 id="contact-title">Échangeons <em>directement.</em></h2>
            <p>Pour parler de vos goûts, d’un cadeau ou d’un parfum qui vous intrigue, choisissez le moyen de nous joindre qui vous convient.</p>
          </div>
          <div className="contact-channels-details">
            <ul className="contact-channels-list">
              {settings.phone && (
                <li>
                  <a className="contact-channel" href={'tel:' + settings.phone}>
                    <span className="contact-channel-icon"><ContactIcon name="phone" /></span>
                    <span className="contact-channel-text">
                      <span>Appeler HAFS</span>
                      <span>{formatPhone(settings.phone)}</span>
                    </span>
                    <ChannelArrowIcon />
                  </a>
                </li>
              )}
              {settings.whatsapp && (
                <li>
                  <a className="contact-channel" href={'https://wa.me/' + settings.whatsapp.slice(1)} target="_blank" rel="noopener noreferrer">
                    <span className="contact-channel-icon"><ContactIcon name="whatsapp" /></span>
                    <span className="contact-channel-text">
                      <span>WhatsApp</span>
                      <span>{formatPhone(settings.whatsapp)}</span>
                    </span>
                    <ChannelArrowIcon />
                  </a>
                </li>
              )}
              {settings.email && (
                <li>
                  <a className="contact-channel" href={'mailto:' + settings.email}>
                    <span className="contact-channel-icon"><ContactIcon name="email" /></span>
                    <span className="contact-channel-text">
                      <span>Écrire à HAFS</span>
                      <span>{settings.email}</span>
                    </span>
                    <ChannelArrowIcon />
                  </a>
                </li>
              )}
            </ul>
            <p className="contact-shop-link">
              Vous savez déjà ce qui vous plaît ? <a href={STORE_URL}>Voir la boutique</a>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
