import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, normalizeSettings } from '../lib/siteSettings.js';

// Charge les coordonnées depuis /api/site-settings ; garde les valeurs par défaut en cas d'échec.
export function useSiteSettings() {
  const [settings, setSettings] = useState(() => normalizeSettings(DEFAULT_SETTINGS));

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/site-settings', { headers: { Accept: 'application/json' }, signal: controller.signal })
      .then((response) =>
        response.ok && response.headers.get('content-type')?.includes('application/json') ? response.json() : null)
      .then((data) => {
        if (data && !controller.signal.aborted) setSettings(normalizeSettings(data));
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return settings;
}
