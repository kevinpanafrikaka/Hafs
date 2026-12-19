import { useEffect, useRef, useState } from 'react';
import Brand from './Brand.jsx';
import { MAIN_LINKS, STORE_URL } from '../lib/links.js';
import { useHeaderPosition } from '../hooks/useHeaderPosition.js';

// Menu commun à toutes les pages de la vitrine.
// active : adresse de la page en cours (pour la souligner dans le menu).
// overlaysHero : true si le menu est posé par-dessus la grande image du haut de page.
export default function SiteHeader({ active, overlaysHero }) {
  const [menuOpen, setMenuOpen] = useState(false); // menu mobile ouvert ou fermé
  const position = useHeaderPosition();
  const headerRef = useRef(null);
  const toggleRef = useRef(null);

  // Quand le menu mobile est ouvert, on le referme si :
  // l'écran devient large, on clique en dehors, ou on appuie sur Échap.
  useEffect(() => {
    if (!menuOpen) return;
    const desktop = matchMedia('(min-width: 761px)');
    const onResize = (event) => { if (event.matches) setMenuOpen(false); };
    const onPointerDown = (event) => {
      if (!headerRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      if (headerRef.current?.contains(document.activeElement)) toggleRef.current?.focus();
    };
    desktop.addEventListener('change', onResize);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      desktop.removeEventListener('change', onResize);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      {/* Sans grande image, on réserve la hauteur du menu pour ne pas cacher le contenu. */}
      {!overlaysHero && <div className="header-space" aria-hidden="true" />}
      <header
        ref={headerRef}
        className={overlaysHero ? 'site-header overlay-header' : 'site-header'}
        data-position={position}
        data-menu-open={menuOpen}
      >
        <div className="section-wrap header-layout">
          <Brand />
          <button
            type="button"
            className="menu-toggle"
            ref={toggleRef}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="menu-toggle-label" aria-hidden="true">{menuOpen ? 'Fermer' : 'Menu'}</span>
            {menuOpen && <span className="menu-close-glyph" aria-hidden="true" />}
          </button>
          <nav id="primary-navigation" data-open={menuOpen} aria-label="Navigation principale">
            {MAIN_LINKS.map(([label, href]) => (
              <a key={href} href={href} aria-current={href === active ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}
            {/* La boutique est un site séparé : lien mis en avant, à droite du menu. */}
            <a className="nav-shop" href={STORE_URL} onClick={() => setMenuOpen(false)}>Boutique</a>
          </nav>
        </div>
      </header>
    </>
  );
}
