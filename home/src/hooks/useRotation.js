import { useEffect, useState } from 'react';

// Minuteur des mots qui changent dans les titres.
// Il donne le numéro du mot à afficher (index) et l'étape de l'animation (phase) :
// '' (en place), 'out' (le mot sort) ou 'in' (le nouveau mot va entrer).
// Le CSS (.hero-word dans site.css) fait le mouvement à partir de cette classe.
const EXIT = 350; // durée de la sortie, identique à la transition CSS

export function useRotation(count, interval) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('');

  useEffect(() => {
    // Le visiteur a demandé moins d'animations : on garde le premier mot.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let timer;
    const loop = setInterval(() => {
      setPhase('out');
      timer = setTimeout(() => {
        setIndex((i) => (i + 1) % count);
        setPhase('in');
        // Laisse le navigateur placer le texte en bas avant de le faire remonter.
        requestAnimationFrame(() => requestAnimationFrame(() => setPhase('')));
      }, EXIT);
    }, interval);
    return () => {
      clearInterval(loop);
      clearTimeout(timer);
    };
  }, [count, interval]);

  return { index, phase };
}
