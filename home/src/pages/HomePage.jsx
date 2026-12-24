import Button from '../components/Button.jsx';
import PerfumeGrid from '../components/PerfumeGrid.jsx';
import RotatingWord from '../components/RotatingWord.jsx';
import { useCatalogue } from '../hooks/useCatalogue.js';
import { useReveal } from '../hooks/useReveal.js';
import { STORE_URL } from '../lib/links.js';

// Mots qui défilent dans le titre (à choisir avec Hafsa).
const HERO_WORDS = ['caractère', 'histoire', 'secret'];

// Page d'accueil : grande image, présentation de la marque, aperçu de la collection.
export default function HomePage() {
  const { state, products } = useCatalogue();
  // On relance la détection quand les flacons du catalogue sont arrivés.
  useReveal([products.length]);

  return (
    <>
      <div className="masthead">
        <picture className="masthead-picture" aria-hidden="true">
          <source media="(max-width: 760px)" srcSet="/assets/hafs-mouillettes-mobile.webp" />
          <img src="/assets/hafs-mouillettes.webp" alt="" width="1536" height="1024" fetchPriority="high" />
        </picture>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-content">
            <div>
              <h1 id="hero-title" tabIndex={-1} className="hero-enter">
                {/* Phrase lue par les lecteurs d'écran ; à l'écran, le mot change. */}
                <span className="sr-only">Chaque parfum a son caractère.</span>
                <span aria-hidden="true">Chaque parfum a son </span>
                <RotatingWord words={HERO_WORDS} />
                <span aria-hidden="true">.</span>
                <br /><em>Trouvez le vôtre.</em>
              </h1>
              <p className="hero-lead hero-enter">
                Sur la peau, chaque parfum HAFS prend vie et se mêle, au fil des heures, à votre propre histoire.
              </p>
              <div className="hero-actions hero-enter">
                {/* Un seul bouton principal, puis un lien secondaire plus discret. */}
                <Button href={STORE_URL} className="hero-primary" showArrow={false}>Découvrir la collection</Button>
                <a className="hero-secondary" href="/a-propos/">Notre histoire</a>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bande crème pleine largeur : transition douce entre le hero et la collection noire. */}
      <div className="universe-band">
        <section className="section-wrap universe-section" id="univers" aria-labelledby="universe-title">
          <h2 id="universe-title">Imaginé par Hafsa, <em>porté par vous.</em></h2>
          <div className="universe-editorial">
            <p className="universe-lead">
              Des créations pensées avec soin, pour révéler sur votre peau une nuance qui n’appartient qu’à vous.
            </p>
            {/* Lien secondaire discret (même style que « Notre histoire » dans le hero). */}
            <a className="universe-link" href="/a-propos/">L’histoire de Hafsa</a>
          </div>
        </section>
      </div>

      <section className="collection-teaser" id="collection" aria-labelledby="collection-title">
        <div className="section-wrap collection-announcement">
          <h2 id="collection-title">Découvrir la boutique HAFS <em>et ses produits.</em></h2>
          <p>
            Chaque création a ses notes et son histoire : choisissez celle qui vous ressemble.
          </p>
          {products.length > 0 && <PerfumeGrid products={products} linkTo={STORE_URL} />}
          {state === 'ready' && !products.length && <p className="collection-status">Catalogue en préparation.</p>}
          {state === 'unavailable' && (
            <p className="collection-status">Le catalogue est momentanément indisponible.</p>
          )}
          <Button href={STORE_URL} className="hero-primary collection-link" showArrow={false}>
            Voir la boutique
          </Button>
        </div>
      </section>
    </>
  );
}
