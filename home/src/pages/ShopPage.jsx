import Button from '../components/Button.jsx';
import PageIntro from '../components/PageIntro.jsx';
import PerfumeGrid from '../components/PerfumeGrid.jsx';
import { useCatalogue } from '../hooks/useCatalogue.js';

// Ancienne page Boutique de la vitrine.
// En production, le Worker redirige /boutique vers la vraie boutique (site séparé),
// donc cette page ne s'affiche que pour les anciennes adresses /parfums/... (retired = true).
export default function ShopPage({ retired }) {
  const { state, products } = useCatalogue();

  return (
    <>
      {retired ? (
        <PageIntro label="Boutique" title={<>La collection <em>se prépare.</em></>} />
      ) : (
        <section className="shop-hero" aria-labelledby="shop-title">
          <picture className="shop-hero-picture" aria-hidden="true">
            <source media="(max-width: 760px)" srcSet="/assets/hafs-mouillettes-mobile.webp" />
            <img src="/assets/hafs-mouillettes.webp" alt="" width="1536" height="1024" fetchPriority="high" />
          </picture>
          <div className="section-wrap shop-hero-content">
            <h1 id="shop-title">La collection <em>HAFS</em></h1>
            <p>Explorez les notes de chaque parfum et trouvez celles qui vous attirent.</p>
          </div>
        </section>
      )}

      <section className="section-wrap status-section">
        {products.length > 0 && !retired ? (
          <PerfumeGrid products={products} />
        ) : (retired || state !== 'loading') && (
          <div className="status-card">
            <p className="eyebrow">{retired ? 'Fiche indisponible' : 'Catalogue'}</p>
            <h2>
              {retired
                ? 'Cette fiche n’est plus disponible.'
                : state === 'unavailable'
                  ? 'Le catalogue est momentanément indisponible.'
                  : 'Aucun parfum n’est encore présenté.'}
            </h2>
            <p>En attendant la présentation de la collection, vous pouvez découvrir l’univers de la marque.</p>
            <div className="actions">
              <Button href="/a-propos/">Découvrir HAFS</Button>
            </div>
          </div>
        )}
      </section>

      {!retired && (
        <section className="section-wrap status-section" id="nouveaux" aria-labelledby="new-title">
          <div className="status-card">
            <h2 id="new-title">Nouveautés</h2>
            <p>Les nouvelles créations HAFS seront présentées ici dès leur lancement.</p>
          </div>
        </section>
      )}
    </>
  );
}
