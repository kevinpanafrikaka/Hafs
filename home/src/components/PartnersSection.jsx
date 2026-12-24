import { useEffect, useState } from 'react';
import CarouselControls from './CarouselControls.jsx';
import { ArrowIcon } from './Icons.jsx';
import { useOrbit } from '../hooks/useOrbit.js';

const WIDE = '(min-width: 761px)';

// Carte d'un partenaire, inspirée des cartes produits : logo dans un carré clair,
// nom sur la bande verte. Avec un site internet, toute la carte devient un lien.
function PartnerCard({ partner }) {
  return (
    <>
      <div className="partner-logo">
        <img src={partner.logo} alt="" width="450" height="450" loading="lazy" decoding="async" />
      </div>
      <div className="partner-bar">
        <h3>{partner.name}</h3>
        {partner.url && <span className="partner-arrow"><ArrowIcon /></span>}
      </div>
      {partner.url && (
        <a className="partner-link" href={partner.url} target="_blank" rel="noopener"
          aria-label={`Découvrir ${partner.name} (nouvel onglet)`} />
      )}
    </>
  );
}

function PartnerList({ partners, ...listProps }) {
  return (
    <ul {...listProps} aria-label="Partenaires HAFS">
      {partners.map((partner) => (
        <li key={partner.id} className="partner-card"><PartnerCard partner={partner} /></li>
      ))}
    </ul>
  );
}

// Même ronde que les produits (useOrbit.js).
function PartnerCarousel({ partners }) {
  const { stageRef, playing, toggle, go, handlers } = useOrbit(partners.length);
  return (
    <div className="partner-carousel">
      <PartnerList partners={partners} className="partner-orbit" ref={stageRef} {...handlers} />
      <CarouselControls item="Partenaire" playing={playing} toggle={toggle} go={go} />
    </div>
  );
}

// Bande crème avant le pied de page. La présentation dépend du nombre de partenaires :
// un seul = carte à côté du titre ; 2 à 4 = rangée sur grand écran ; sinon = ronde.
export default function PartnersSection({ partners }) {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const media = window.matchMedia(WIDE);
    const update = () => setWide(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  if (partners.length === 1) {
    return (
      <section className="partners" aria-labelledby="partners-title">
        <div className="section-wrap partners-one">
          <div>
            <h2 id="partners-title">Notre <em>partenaire.</em></h2>
            {partners[0].note && <p>{partners[0].note}</p>}
          </div>
          <div className="partner-card"><PartnerCard partner={partners[0]} /></div>
        </div>
      </section>
    );
  }

  return (
    <section className="partners" aria-labelledby="partners-title">
      <div className="section-wrap">
        <h2 id="partners-title">Nos <em>partenaires.</em></h2>
        <p>Ils accompagnent la maison HAFS.</p>
        {wide && partners.length <= 4
          ? <PartnerList partners={partners} className="partner-row" />
          : <PartnerCarousel key={partners.length} partners={partners} />}
      </div>
    </section>
  );
}
