import PageIntro from '../components/PageIntro.jsx';
import { useReveal } from '../hooks/useReveal.js';

// Page Questions fréquentes (/faq/). Elle n'est pas encore dans le menu.
export default function FaqPage() {
  useReveal([]); // apparition au défilement, comme sur l'accueil
  return (
    <>
      <PageIntro label="Informations" title={<>Questions <em>fréquentes.</em></>} />
      <section className="section-wrap faq">
        <details>
          <summary>Où voir la collection ?</summary>
          <p>Le catalogue sera disponible dans la boutique lorsqu’il sera prêt.</p>
        </details>
        <details>
          <summary>Comment poser une question à HAFS ?</summary>
          <p>Les coordonnées sont disponibles sur la <a href="/contact/">page Contact et assistance</a>.</p>
        </details>
      </section>
    </>
  );
}
