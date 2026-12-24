import { useEffect, useState } from 'react';

const LOGO = /^\/(?:media\/[a-f0-9]{64}|assets\/partenaire-[a-z0-9-]+)\.(?:png|jpg|webp)$/;

// Ne garde que les partenaires bien formés ; un lien qui n'est pas en https est ignoré.
function normalizePartners(data) {
  if (!Array.isArray(data?.partners)) return [];
  return data.partners.flatMap((partner) => {
    if (typeof partner?.name !== 'string' || !partner.name.trim() || !LOGO.test(partner.logo ?? '')) return [];
    return [{
      id: String(partner.id),
      name: partner.name.trim(),
      note: typeof partner.note === 'string' ? partner.note.trim() : '',
      url: /^https:\/\//.test(partner.url ?? '') ? partner.url : '',
      logo: partner.logo,
    }];
  });
}

// Charge les partenaires réglés dans l'admin. En cas d'échec, la liste reste vide
// et la section n'apparaît pas : les visiteurs ne voient jamais d'erreur.
export function usePartners() {
  const [partners, setPartners] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/partners', { headers: { Accept: 'application/json' }, signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!controller.signal.aborted) setPartners(normalizePartners(data));
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return partners;
}
