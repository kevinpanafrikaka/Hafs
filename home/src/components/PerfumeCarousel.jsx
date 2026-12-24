import CarouselControls from './CarouselControls.jsx';
import PerfumeGrid from './PerfumeGrid.jsx';
import { useOrbit } from '../hooks/useOrbit.js';

// Tous les produits tournent en ronde : chacun passe devant à son tour.
export default function PerfumeCarousel({ products, linkTo }) {
  const { stageRef, playing, toggle, go, handlers } = useOrbit(products.length);

  return (
    <div className="perfume-carousel">
      <PerfumeGrid products={products} linkTo={linkTo} ref={stageRef} {...handlers} />
      {products.length > 1 && <CarouselControls item="Produit" playing={playing} toggle={toggle} go={go} />}
    </div>
  );
}
