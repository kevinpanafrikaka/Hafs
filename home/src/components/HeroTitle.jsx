import { useEffect, useState } from 'react';

// Titre de l'accueil : deux morceaux changent ensemble.
// 1. le mot sur fond vert (caractère, histoire, secret) ;
// 2. la phrase en italique dessous, sans fond, qui arrive lettre par lettre.
// Un seul minuteur pilote les deux : ils ne peuvent donc pas se décaler, et la
// phrase s'accorde toujours avec le mot (son histoire → écrivez LA vôtre).
const INTERVAL = 4200; // assez long pour lire le mot puis la phrase
const EXIT = 350; // durée de la sortie, identique à la transition CSS

export default function HeroTitle({ pairs }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState(''); // '' (en place), 'out' (sort) ou 'in' (va entrer)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let timer;
    const loop = setInterval(() => {
      setPhase('out');
      timer = setTimeout(() => {
        setIndex((i) => (i + 1) % pairs.length);
        setPhase('in');
        // Laisse le navigateur placer le texte en bas avant de le faire remonter.
        requestAnimationFrame(() => requestAnimationFrame(() => setPhase('')));
      }, EXIT);
    }, INTERVAL);
    return () => {
      clearInterval(loop);
      clearTimeout(timer);
    };
  }, [pairs.length]);

  const [word, phrase] = pairs[index];
  let rank = 0; // numéro de la lettre : plus il est grand, plus elle arrive tard

  return (
    <h1 id="hero-title" tabIndex={-1} className="hero-enter">
      {/* Phrase fixe pour les lecteurs d'écran ; la version animée leur est cachée. */}
      <span className="sr-only">Chaque parfum a son {pairs[0][0]}. {pairs[0][1]}</span>
      <span aria-hidden="true">
        {/* Coupure fixe : sinon le titre passe de 2 à 3 lignes selon le mot, et la page saute. */}
        Chaque parfum
        <br />
        a son <span className={`hero-word ${phase}`}>{word}</span>.
        <br />
        <em className={`hero-phrase ${phase}`}>
          {phrase.split(' ').map((part, p) => (
            <span key={p}>
              {p > 0 && ' '}
              {/* Chaque mot reste d'un seul tenant : pas de coupure entre deux lettres. */}
              <span className="hero-phrase-word">
                {[...part].map((letter, l) => (
                  <span key={l} className="hero-letter" style={{ '--i': rank++ }}>{letter}</span>
                ))}
              </span>
            </span>
          ))}
        </em>
      </span>
    </h1>
  );
}
