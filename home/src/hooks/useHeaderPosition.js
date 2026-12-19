import { useEffect, useState } from 'react';

// Fait disparaître le menu quand on descend, et le fait réapparaître quand on remonte.
// Renvoie 'top' (en haut de page), 'hidden' (caché) ou 'raised' (réaffiché pendant la remontée).
export function useHeaderPosition() {
  const [position, setPosition] = useState('top');

  useEffect(() => {
    let frame = null;
    let current = 'top';
    let anchor = 0; // position de défilement où le dernier changement a eu lieu

    const update = () => {
      frame = null;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, maxScroll));
      let next = current;
      if (y <= 8) {
        next = 'top';
        anchor = y;
      } else if (current === 'top') {
        if (y >= 20) { next = 'hidden'; anchor = y; }
      } else if (current === 'hidden') {
        anchor = Math.max(y, anchor);
        if (anchor - y >= 14) { next = 'raised'; anchor = y; }
      } else {
        anchor = Math.min(y, anchor);
        if (y - anchor >= 20) { next = 'hidden'; anchor = y; }
      }
      if (next !== current) {
        current = next;
        setPosition(next);
      }
    };
    // requestAnimationFrame : au plus un calcul par image affichée.
    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  return position;
}
