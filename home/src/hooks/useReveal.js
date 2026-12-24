import { useEffect } from 'react';

// Apparition au défilement : les blocs de la page arrivent en fondu, avec un
// léger glissement vers le haut, au moment où ils entrent dans l'écran.
//
// Principe :
// 1. on repère les éléments à animer et on leur ajoute la classe « rv » (cachés) ;
// 2. IntersectionObserver, un outil du navigateur, nous prévient quand un
//    élément devient visible : on lui ajoute alors la classe « on » ;
// 3. le CSS (site.css, « Apparition au défilement ») fait la transition.
//
// Sécurités :
// - rien n'est caché si le visiteur a demandé moins d'animations (réglage du
//   téléphone ou de l'ordinateur) ;
// - rien n'est caché si le JavaScript ne tourne pas, puisque c'est lui qui
//   ajoute la classe « rv » ;
// - ce qui est déjà visible au chargement n'est pas caché (pas de clignotement).
const TARGETS = [
  'main section:not(.hero) h2',
  'main section:not(.hero) h3',
  'main section:not(.hero) p',
  'main section:not(.hero) li',
  'main section:not(.hero) a.button',
  'main section:not(.hero) .universe-link',
  'footer.site-footer > *',
].join(',');

export function useReveal(deps = []) {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          // Les flacons de l'accueil se révèlent ensemble : ceux qui attendent derrière
          // sont ainsi déjà nets quand la ronde les amène devant.
          const group = entry.target.classList.contains('perfume-card')
            ? entry.target.parentElement.children
            : [entry.target];
          for (const el of group) {
            el.classList.add('on');
            observer.unobserve(el); // une seule fois : on n'anime pas en remontant
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    );

    const limit = window.innerHeight * 0.9;
    const staggers = new Map(); // décalage « en cascade » pour les éléments d'un même groupe
    for (const el of document.querySelectorAll(TARGETS)) {
      if (el.classList.contains('rv')) {
        // Déjà préparé lors d'un passage précédent (avant l'arrivée du catalogue).
        // Son ancien observateur a été arrêté : s'il est encore caché, on le
        // surveille à nouveau, sinon il resterait invisible pour toujours.
        if (!el.classList.contains('on')) observer.observe(el);
        continue;
      }
      if (el.parentElement?.closest('.rv')) continue; // le parent s'anime déjà
      if (el.getBoundingClientRect().top < limit) continue; // déjà à l'écran
      const rank = staggers.get(el.parentElement) || 0;
      staggers.set(el.parentElement, rank + 1);
      // Les flacons arrivent l'un après l'autre avec un écart plus marqué (effet « brume »).
      const isPerfume = el.classList.contains('perfume-card');
      el.style.transitionDelay = isPerfume ? `${Math.min(rank, 5) * 0.14}s` : `${Math.min(rank, 4) * 0.09}s`;
      el.classList.add('rv');
      observer.observe(el);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
