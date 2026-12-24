import { useEffect, useState } from 'react';

// Mot qui change dans le titre de l'accueil.
// Toutes les 2,6 s : le mot sort vers le haut (classe « out »), on change le
// texte, puis le nouveau mot arrive par le bas (classe « in » retirée).
// Les lecteurs d'écran lisent une phrase fixe (voir HomePage) : ce mot leur est caché.
const INTERVAL = 2600;
const EXIT = 350; // durée de la sortie, identique à la transition CSS

export default function RotatingWord({ words }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let timer;
    const loop = setInterval(() => {
      setPhase('out');
      timer = setTimeout(() => {
        setIndex((i) => (i + 1) % words.length);
        setPhase('in');
        // Laisse le navigateur placer le mot en bas avant de le faire remonter.
        requestAnimationFrame(() => requestAnimationFrame(() => setPhase('')));
      }, EXIT);
    }, INTERVAL);
    return () => {
      clearInterval(loop);
      clearTimeout(timer);
    };
  }, [words.length]);

  return (
    <span className={`hero-word ${phase}`} aria-hidden="true">
      {words[index]}
    </span>
  );
}
