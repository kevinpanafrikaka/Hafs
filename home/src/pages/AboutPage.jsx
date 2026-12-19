import { useEffect, useRef } from 'react';
import { STORE_URL } from '../lib/links.js';

// Section « De la découverte à la création ».
// Quand elle devient visible, on ajoute data-traced="true" : le CSS anime alors les motifs.
function StorySection() {
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        list.dataset.traced = 'true';
        observer.disconnect();
      }
    }, { threshold: 0.28 });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="histoire" className="story-section section-wrap" aria-labelledby="story-title">
      <header className="story-heading">
        <h2 id="story-title">De la découverte <em>à la création</em></h2>
      </header>
      <ol className="story-thread" role="list" ref={listRef}>
        <li className="story-chapter story-chapter-origin">
          <svg className="story-motif" viewBox="0 0 210 146" fill="none" aria-hidden="true" focusable="false">
            <path d="M-8 140C26 139 47 120 69 89S128 23 216 12M-8 148C37 146 59 132 84 98S141 38 216 28M-8 157C46 156 78 143 102 110S157 57 216 49M55 153C96 145 117 132 135 111S175 77 216 70M105 153C135 142 156 126 171 113S197 95 216 91" />
          </svg>
          <h3>Les débuts</h3>
          <p>Pendant plusieurs années, Hafsa fait découvrir et vend les parfums d’autres marques. Peu à peu, elle a envie de créer une marque qui lui ressemble.</p>
        </li>
        <li className="story-chapter story-chapter-turn">
          <svg className="story-motif" viewBox="0 0 210 146" fill="none" aria-hidden="true" focusable="false">
            <path d="M118 64h49m-24-24v49M126 47l34 34m0-34l-34 34" />
            <circle cx="143" cy="64" r="37" />
            <circle cx="143" cy="64" r="53" />
            <circle cx="143" cy="64" r="70" />
          </svg>
          <h3>Le déclic</h3>
          <p>Lors d’un voyage au Moyen-Orient, elle découvre le oud. La profondeur de cette senteur lui fait entrevoir une autre façon de penser le parfum. C’est à ce moment que HAFS commence à prendre forme.</p>
        </li>
      </ol>
    </section>
  );
}

// Page À propos : histoire de Hafsa et vision de la marque.
export default function AboutPage() {
  return (
    <div className="about-page">
      <section className="about-hero" aria-labelledby="about-title">
        <picture className="about-hero-picture" aria-hidden="true">
          <source media="(max-width: 760px)" srcSet="/assets/hafs-notre-histoire-mobile.webp" />
          <img src="/assets/hafs-notre-histoire.webp" alt="" width="1672" height="941" fetchPriority="high" />
        </picture>
        <div className="section-wrap about-hero-content">
          <h1 id="about-title">Une même création, <em>des histoires différentes.</em></h1>
          <p className="about-lead">
            <span>Un parfum peut rappeler un visage,</span>{' '}
            <span>faire revenir un instant oublié</span>{' '}
            <span>ou devenir un souvenir à lui seul.</span>
          </p>
        </div>
      </section>

      <StorySection />

      <section id="fondatrice" className="founder-section" aria-labelledby="founder-title">
        <div className="section-wrap founder-editorial">
          <figure className="founder-photo">
            <img src="/assets/hafsa-portrait.webp" alt="Hafsa, fondatrice de HAFS" width="864" height="1080" loading="lazy" decoding="async" />
          </figure>
          <div className="founder-col">
            <div className="founder-portrait">
              <h2 id="founder-title">Hafsa, <em>fondatrice de HAFS</em></h2>
              <p>Hafsa aime partir d’une idée, l’explorer et prendre le temps de lui donner forme. Avec HAFS, elle voulait créer quelque chose qui porte une part de son histoire, tout en laissant à chacun la place d’y retrouver un peu de la sienne.</p>
            </div>
            <figure className="founder-note">
              <blockquote>
                <p>« J’aime imaginer, explorer, essayer et donner forme à des idées qui me ressemblent. »</p>
              </blockquote>
              <figcaption>Hafsa</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section id="vision" className="about-vision" aria-labelledby="vision-title">
        <div className="section-wrap">
          <div className="vision-intro">
            <h2 id="vision-title">Le parfum est <em>notre premier chapitre.</em></h2>
            <p>HAFS commence par la parfumerie. Nous voulons construire un univers où chacun peut reconnaître quelque chose de soi, à travers une senteur, une émotion ou un souvenir.</p>
          </div>
          <ul className="vision-principles" role="list" aria-label="Les convictions de HAFS">
            <li>
              <h3>Le caractère</h3>
              <p>Une senteur peut être douce ou profonde, familière ou inattendue. Ce qui compte, c’est qu’elle ait sa propre personnalité.</p>
            </li>
            <li>
              <h3>La liberté</h3>
              <p>Il n’y a pas une seule façon de porter un parfum. Chacun le choisit et se l’approprie à sa manière.</p>
            </li>
            <li>
              <h3>La mémoire</h3>
              <p>Un parfum peut s’attacher à un moment de vie et nous le rappeler, longtemps après.</p>
            </li>
          </ul>
        </div>
      </section>

      <section id="decouvrir" className="section-wrap about-shop" aria-labelledby="about-shop-title">
        <div className="about-shop-panel">
          <div>
            <h2 id="about-shop-title">Quel parfum <em>vous ressemble ?</em></h2>
            <p>Retrouvez la collection HAFS et explorez les senteurs à votre rythme.</p>
          </div>
          <a className="button glass-action" href={STORE_URL}>Découvrir notre boutique</a>
        </div>
      </section>
    </div>
  );
}
