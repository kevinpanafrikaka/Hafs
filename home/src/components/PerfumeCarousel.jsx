import PerfumeGrid from './PerfumeGrid.jsx';
import { useOrbit } from '../hooks/useOrbit.js';

function ControlIcon({ d }) {
  return (
    <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 18 18" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

// Tous les produits tournent en ronde : chacun passe devant à son tour.
export default function PerfumeCarousel({ products, linkTo }) {
  const { stageRef, playing, toggle, go, handlers } = useOrbit(products.length);

  return (
    <div className="perfume-carousel">
      <PerfumeGrid products={products} linkTo={linkTo} ref={stageRef} {...handlers} />
      {products.length > 1 && (
        <div className="carousel-controls">
          <button type="button" onClick={() => go(-1)} aria-label="Produit précédent">
            <ControlIcon d="M11 4 6 9l5 5" />
          </button>
          <button type="button" onClick={toggle}
            aria-label={playing ? 'Arrêter le défilement automatique' : 'Lancer le défilement automatique'}>
            <ControlIcon d={playing ? 'M6.5 4.5v9M11.5 4.5v9' : 'M6 4l7.5 5L6 14z'} />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Produit suivant">
            <ControlIcon d="m7 4 5 5-5 5" />
          </button>
        </div>
      )}
    </div>
  );
}
