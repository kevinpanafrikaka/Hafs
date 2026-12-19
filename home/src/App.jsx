import { useEffect } from 'react';
import SiteHeader from './components/SiteHeader.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import FaqPage from './pages/FaqPage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { useSiteSettings } from './hooks/useSiteSettings.js';

// --- Choix de la page selon l'adresse ---------------------------------------
// Pas de bibliothèque de routage : le site n'a que quelques pages, et chaque lien
// recharge la page. On lit donc l'adresse une seule fois, au chargement.

// « /a-propos » et « /a-propos/ » deviennent tous deux « /a-propos/ ».
const path = window.location.pathname.replace(/\/+$/, '') + '/';
const isShop = path === '/boutique/' || path.startsWith('/parfums/');
const activePath = isShop ? '/boutique/' : path; // lien à mettre en avant dans le menu

const TITLES = {
  '/': 'L’univers HAFS',
  '/a-propos/': 'À propos',
  '/boutique/': 'Boutique',
  '/contact/': 'Contact',
  '/faq/': 'Questions fréquentes',
};
document.title = `HAFS | ${TITLES[activePath] || 'Page introuvable'}`;

// Pages dont le haut est une grande image : le menu se pose par-dessus.
const PAGES_WITH_HERO = ['/', '/a-propos/', '/boutique/', '/contact/'];
// Pages dont le pied de page est noir (sur l'accueil, il est blanc).
const PAGES_WITH_DARK_FOOTER = ['/a-propos/', '/boutique/', '/contact/'];

function renderPage(settings) {
  if (path === '/') return <HomePage />;
  if (path === '/a-propos/') return <AboutPage />;
  if (path === '/contact/') return <ContactPage settings={settings} />;
  if (path === '/faq/') return <FaqPage />;
  if (isShop) return <ShopPage retired={path !== '/boutique/'} />;
  return <NotFoundPage />;
}

export default function App() {
  const settings = useSiteSettings();

  // Si l'adresse contient une ancre (#collection…), on fait défiler jusqu'à elle.
  useEffect(() => {
    if (window.location.hash) {
      requestAnimationFrame(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView());
    }
  }, []);

  return (
    <>
      <a className="skip" href={path === '/' ? '#hero-title' : '#contenu'}>Aller au contenu</a>
      <SiteHeader active={activePath} overlaysHero={PAGES_WITH_HERO.includes(path)} />
      <main id="contenu" tabIndex={-1}>{renderPage(settings)}</main>
      <SiteFooter settings={settings} dark={PAGES_WITH_DARK_FOOTER.includes(path)} />
    </>
  );
}
