import HeroWord from '../components/HeroWord.jsx';
import { STORE_URL } from '../lib/links.js';
import { useReveal } from '../hooks/useReveal.js';

// Mots du titre : tous féminins pluriels, pour s'accorder avec « différentes »
// (à valider avec Hafsa).
const HERO_WORDS = ['histoires', 'émotions', 'rencontres'];

// Section « De la découverte à la création » : une frise chronologique.
// Chaque étape a un numéro (01, 02…) ; pour en ajouter une, ajouter un <li>.
function StorySection() {
  return (
    <div className="story-band">
      <section id="histoire" className="story-section section-wrap" aria-labelledby="story-title">
        <header className="story-heading">
          <h2 id="story-title">De la découverte <em>à la création</em></h2>
        </header>
        <ol className="story-thread" role="list">
          <li className="story-chapter">
            <span className="story-step" aria-hidden="true">01</span>
            <h3>Les débuts</h3>
            <p>Pendant plusieurs années, Hafsa fait découvrir et vend les parfums d’autres marques. Peu à peu, elle a envie de créer une marque qui lui ressemble.</p>
          </li>
          <li className="story-chapter">
            <span className="story-step" aria-hidden="true">02</span>
            <h3>Le déclic</h3>
            <p>Lors d’un voyage au Moyen-Orient, elle découvre le oud. La profondeur de cette senteur lui fait entrevoir une autre façon de penser le parfum. C’est à ce moment que HAFS commence à prendre forme.</p>
          </li>
        </ol>
      </section>
    </div>
  );
}

// Page À propos : histoire de Hafsa et vision de la marque.
export default function AboutPage() {
  useReveal([]); // apparition au défilement, comme sur l'accueil
  return (
    <div className="about-page">
      <section className="about-hero" aria-labelledby="about-title">
        <picture className="about-hero-picture" aria-hidden="true">
          <source media="(max-width: 760px)" srcSet="/assets/hafs-notre-histoire-mobile.webp" />
          <img src="/assets/hafs-notre-histoire.webp" alt="" width="1672" height="941" fetchPriority="high" />
        </picture>
        <div className="section-wrap about-hero-content">
          <h1 id="about-title" className="hero-enter">
            {/* Phrase fixe pour les lecteurs d'écran ; la version animée leur est cachée. */}
            <span className="sr-only">Une même création, des {HERO_WORDS[0]} différentes.</span>
            <span aria-hidden="true">
              Une même création,
              <br />
              des <HeroWord words={HERO_WORDS} />
              <em>différentes.</em>
            </span>
          </h1>
          <p className="about-lead hero-enter hero-enter-late">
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

      <section id="decouvrir" className="about-shop" aria-labelledby="about-shop-title">
        <picture className="about-shop-picture" aria-hidden="true">
          <source media="(max-width: 760px)" srcSet="/assets/hafs-appel-boutique-mobile.webp" />
          <img src="/assets/hafs-appel-boutique.webp" alt="" width="1672" height="941" loading="lazy" decoding="async" />
        </picture>
        <div className="about-shop-panel">
          <h2 id="about-shop-title">Quelle création <em>vous ressemble ?</em></h2>
          <p>Retrouvez la boutique HAFS et explorez les senteurs à votre rythme.</p>
          <a className="button about-shop-button" href={STORE_URL}>Voir la boutique</a>
        </div>
      </section>
    </div>
  );
}
