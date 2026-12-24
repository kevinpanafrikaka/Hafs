import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const SECONDS_PER_CARD = 3; // vitesse de la ronde
const REST = 4000; // arrêt après un geste du visiteur
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fait tourner les cartes sur un cercle vu de face.
// - Mobile : une carte devant, deux sur les côtés, les autres cachées derrière.
// - Ordinateur (à partir de 5 produits) : trois cartes devant, deux derrière.
//
// Une seule valeur commande tout : `position`. Si elle vaut 2, le produit n° 2 est
// devant ; à 2,5, on est à mi-chemin entre les produits 2 et 3. À chaque image,
// `place` en déduit la place, la taille et l'ombre de chaque carte.
export function useOrbit(count) {
  const stageRef = useRef(null);
  const position = useRef(0);
  const target = useRef(null); // produit à amener devant (flèche, clavier, fin de glissement)
  const drag = useRef(null);
  const dragged = useRef(false);
  const held = useRef(false); // souris ou clavier sur le carrousel
  const restUntil = useRef(0);
  const size = useRef({ radius: 0, slots: 1, step: 1, trio: false });
  const [playing, setPlaying] = useState(() => !calm());

  const place = useCallback(() => {
    const { radius, slots, trio } = size.current;
    [...stageRef.current.children].forEach((card, index) => {
      // Écart avec la carte de devant, par le chemin le plus court (la liste boucle).
      let gap = (index - position.current) % count;
      if (gap > count / 2) gap -= count;
      if (gap < -count / 2) gap += count;
      const away = Math.abs(gap);
      // Part du demi-tour parcourue : 0 = devant, 1 = tout au fond.
      let turn = away / (slots / 2);
      // Trio : l'angle grandit moins vite près du centre. Les deux voisines restent
      // donc presque de face (34°), et les deux suivantes passent sur le côté (94°).
      if (trio) turn = 0.355 * turn + 0.645 * turn * turn;
      const angle = Math.sign(gap) * turn * Math.PI;
      const depth = (1 - Math.cos(angle)) / 2; // 0 = devant, 1 = tout au fond
      // Les cartes lointaines sont retirées : leur photo ne se télécharge pas encore.
      card.style.display = away > slots / 2 + 1 ? 'none' : '';
      card.style.visibility = away > slots / 2 ? 'hidden' : '';
      card.style.translate = `${(-Math.sin(angle) * radius).toFixed(2)}px`;
      card.style.scale = (1 - depth * 0.28).toFixed(4);
      card.style.zIndex = Math.round((1 - depth) * 100);
      card.style.setProperty('--shade', (depth * 0.9).toFixed(3));
    });
  }, [count]);

  // Taille du cercle : dépend de la largeur de l'écran et du nombre de produits.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const measure = () => {
      const card = stage.firstElementChild.offsetWidth;
      const wide = stage.clientWidth >= 1000;
      const room = (stage.clientWidth - card * 0.86) / 2; // rayon maximal sans déborder
      const trio = wide && count >= 5;
      const slots = trio ? 6 : Math.min(count, 4); // places sur le cercle
      // Rayon pour que les cartes de devant se touchent sans laisser de trou.
      const touching = trio ? card * 1.8 : (card * 0.48) / Math.sin(Math.PI / Math.max(slots, 2));
      const radius = Math.min(room, touching);
      // Distance à parcourir avec le doigt ou la souris pour changer de produit.
      const step = trio ? card : radius * ((2 * Math.PI) / slots);
      size.current = { radius, slots, step, trio };
      place();
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    return () => resize.disconnect();
  }, [count, place]);

  // Boucle d'animation : ne tourne que si le carrousel est à l'écran.
  useEffect(() => {
    if (count < 2) return undefined;
    let frame = 0;
    let last = 0;
    const tick = (now) => {
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      const before = position.current;
      if (target.current !== null) {
        const left = target.current - position.current;
        position.current += left * (1 - Math.exp(-7 * elapsed)); // ralentit en arrivant
        if (Math.abs(left) < 0.002 || calm()) {
          position.current = target.current;
          target.current = null;
        }
      } else if (playing && !drag.current && !held.current && now > restUntil.current) {
        // En trio, la ronde ralentit quand trois flacons sont bien en place, puis
        // accélère pour passer au suivant (toujours un produit toutes les 3 s).
        const slow = size.current.trio ? 0.9 : 0;
        const pace = (1 - slow * Math.cos(2 * Math.PI * position.current)) / Math.sqrt(1 - slow ** 2);
        position.current += (elapsed / SECONDS_PER_CARD) * pace;
      }
      if (position.current !== before) place();
      frame = requestAnimationFrame(tick);
    };
    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.2 });
    view.observe(stageRef.current);
    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
    };
  }, [count, playing, place]);

  const rest = () => { restUntil.current = performance.now() + REST; };
  const release = () => {
    if (!drag.current) return;
    // Au lâcher, la carte la plus proche (dans le sens du geste) vient se placer devant.
    const { from, speed } = drag.current;
    const moved = position.current - from;
    target.current = Math.round(position.current + (Math.abs(moved) > 0.12 ? Math.sign(speed || moved) * 0.35 : 0));
    drag.current = null;
    rest();
  };

  return {
    stageRef, playing,
    toggle: () => setPlaying((value) => !value),
    go: (direction) => {
      rest();
      target.current = Math.round(target.current ?? position.current) + direction;
    },
    handlers: {
      onPointerEnter: (event) => { if (event.pointerType === 'mouse') held.current = true; },
      onPointerLeave: () => { held.current = false; },
      onPointerDown: (event) => {
        if (event.button !== 0 || count < 2) return;
        dragged.current = false;
        target.current = null;
        drag.current = { x: event.clientX, from: position.current, speed: 0 };
      },
      onPointerMove: (event) => {
        if (!drag.current) return;
        const dx = event.clientX - drag.current.x;
        if (!dragged.current) {
          if (Math.abs(dx) < 6) return; // simple clic, pas un glissement
          dragged.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        const next = drag.current.from + dx / size.current.step;
        drag.current.speed = next - position.current || drag.current.speed;
        position.current = next;
        place();
      },
      onPointerUp: release,
      onPointerCancel: release,
      // Un glissement ne doit pas ouvrir la boutique.
      onClickCapture: (event) => {
        if (!dragged.current) return;
        event.preventDefault();
        event.stopPropagation();
        dragged.current = false;
      },
      onDragStart: (event) => event.preventDefault(),
      // Au clavier, le produit sélectionné vient devant et la ronde s'arrête.
      onFocus: (event) => {
        if (!event.target.matches(':focus-visible')) return;
        held.current = true;
        const index = [...stageRef.current.children].indexOf(event.target.closest('li'));
        const now = Math.round(position.current);
        let gap = (index - now) % count;
        if (gap > count / 2) gap -= count;
        if (gap < -count / 2) gap += count;
        target.current = now + gap;
      },
      onBlur: () => { held.current = false; },
    },
  };
}
