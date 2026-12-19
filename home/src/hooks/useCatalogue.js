import { useEffect, useState } from 'react';
import { normalizeCatalogue } from '../lib/catalogue.js';

// Charge les parfums depuis /api/catalogue (le Worker les demande à la boutique).
// state : 'loading' pendant le chargement, 'ready' si tout va bien, 'unavailable' en cas d'erreur.
export function useCatalogue() {
  const [catalogue, setCatalogue] = useState({ state: 'loading', products: [] });

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch('/api/catalogue', {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!response.ok) {
          if (response.status === 404) return { state: 'ready', products: [] };
          throw new Error('Catalogue indisponible');
        }
        if (!response.headers.get('content-type')?.includes('application/json')) {
          return { state: 'ready', products: [] };
        }
        const data = await response.json();
        if (!Array.isArray(data?.products)) throw new Error('Catalogue invalide');
        return { state: 'ready', products: normalizeCatalogue(data) };
      } catch {
        return { state: 'unavailable', products: [] };
      }
    })().then((result) => {
      if (!controller.signal.aborted) setCatalogue(result);
    });
    return () => controller.abort();
  }, []);

  return catalogue;
}
