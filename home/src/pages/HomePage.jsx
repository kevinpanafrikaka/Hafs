import Button from '../components/Button.jsx';
import PerfumeGrid from '../components/PerfumeGrid.jsx';
import { useCatalogue } from '../hooks/useCatalogue.js';
import { STORE_URL } from '../lib/links.js';

// Page d'accueil : grande image, présentation de la marque, aperçu de la collection.
export default function HomePage() {
  const { state, products } = useCatalogue();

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
              <h1 id="hero-title" tabIndex={-1}>
                Chaque parfum a son caractère.<br /><em>Trouvez le vôtre.</em>
              </h1>
              <p className="hero-lead">
                Sur la peau, chaque parfum HAFS prend vie et se mêle, au fil des heures, à votre propre histoire.
              </p>
              <div className="hero-actions">
                {/* Un seul bouton principal, puis un lien secondaire plus discret. */}
                <Button href={STORE_URL} className="hero-primary" showArrow={false}>Découvrir la collection</Button>
                <a className="hero-secondary" href="/a-propos/">Notre histoire</a>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="section-wrap universe-section" id="univers" aria-labelledby="universe-title">
        <h2 id="universe-title">Le caractère <em>a ses nuances.</em></h2>
        <div className="universe-editorial">
          <p className="universe-lead">
            Un parfum ne se porte jamais tout à fait de la même façon. Hafsa a imaginé HAFS pour créer des fragrances qui ont du caractère et laissent de la place au vôtre.
          </p>
          <Button href="/a-propos/" className="glass-action universe-link" showArrow={false}>À propos de HAFS</Button>
        </div>
      </section>

      <section className="collection-teaser" id="collection" aria-labelledby="collection-title">
        <div className="section-wrap collection-announcement">
          <h2 id="collection-title">La collection HAFS se découvre <em>note après note.</em></h2>
          <p>
            Pour trouver la fragrance qui vous ressemble, découvrez le caractère de chaque parfum, ses notes olfactives et les formats proposés.
          </p>
          {products.length > 0 && <PerfumeGrid products={products} />}
          {state === 'ready' && !products.length && <p className="collection-status">Catalogue en préparation.</p>}
          {state === 'unavailable' && (
            <p className="collection-status">Le catalogue est momentanément indisponible.</p>
          )}
          <Button href={STORE_URL} className="glass-action collection-link" showArrow={false}>
            Découvrir notre boutique
          </Button>
        </div>
      </section>
    </>
  );
}
