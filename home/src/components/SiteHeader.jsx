import Brand from './Brand.jsx';
import { MAIN_LINKS } from '../lib/links.js';
import { useHeaderPosition } from '../hooks/useHeaderPosition.js';

// Menu commun à toutes les pages de la vitrine.
// Les 3 liens sont toujours visibles, sur ordinateur comme sur téléphone.
// active : adresse de la page en cours (pour la souligner dans le menu).
// overlaysHero : true si le menu est posé par-dessus la grande image du haut de page.
export default function SiteHeader({ active, overlaysHero }) {
  const position = useHeaderPosition();

  return (
    <>
      {/* Sans grande image, on réserve la hauteur du menu pour ne pas cacher le contenu. */}
      {!overlaysHero && <div className="header-space" aria-hidden="true" />}
      <header
        className={overlaysHero ? 'site-header overlay-header' : 'site-header'}
        data-position={position}
      >
        <div className="section-wrap header-layout">
          <Brand />
          <nav aria-label="Navigation principale">
            {MAIN_LINKS.map(([label, href]) => (
              <a key={href} href={href} aria-current={href === active ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}
