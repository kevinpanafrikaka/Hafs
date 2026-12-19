// Coordonnées de HAFS affichées dans le pied de page et la page Contact.
// Valeurs par défaut, utilisées tant que /api/site-settings ne renvoie rien de valide.
export const DEFAULT_SETTINGS = {
  email: 'contact@hafs.com',
  phone: '+224629536227',
  whatsapp: '+224620747534',
  location: 'Conakry, Guinée',
  socials: {},
};

// Réseaux sociaux acceptés, avec les seuls domaines autorisés pour chacun.
export const SOCIAL_PLATFORMS = [
  { key: 'instagram', label: 'Instagram', hosts: ['instagram.com', 'www.instagram.com'] },
  { key: 'facebook', label: 'Facebook', hosts: ['facebook.com', 'www.facebook.com', 'm.facebook.com'] },
  { key: 'tiktok', label: 'TikTok', hosts: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com'] },
];

// Vérifie un lien de réseau social : https, bon domaine, pas de mot de passe, pas la page d'accueil.
function cleanSocialUrl(value, hosts) {
  if (typeof value !== 'string' || value.length > 500) return '';
  try {
    const url = new URL(value);
    const valid = url.protocol === 'https:' && hosts.includes(url.hostname)
      && !url.port && !url.username && !url.password && url.pathname !== '/';
    return valid ? url.href : '';
  } catch {
    return '';
  }
}

// Nettoie les réglages reçus du serveur : toute valeur invalide est remplacée par la valeur par défaut.
export function normalizeSettings(raw = {}) {
  if (!raw || typeof raw !== 'object') raw = {};
  const email = typeof raw.email === 'string' ? raw.email.trim() : DEFAULT_SETTINGS.email;
  const phone = typeof raw.phone === 'string' ? raw.phone.replace(/\s+/g, '') : DEFAULT_SETTINGS.phone;
  const whatsapp = typeof raw.whatsapp === 'string' ? raw.whatsapp.replace(/\s+/g, '') : DEFAULT_SETTINGS.whatsapp;
  return {
    email: email === '' || /^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) ? email : DEFAULT_SETTINGS.email,
    phone: phone === '' || /^\+[1-9][0-9]{6,14}$/.test(phone) ? phone : DEFAULT_SETTINGS.phone,
    whatsapp: whatsapp === '' || /^\+[1-9][0-9]{6,14}$/.test(whatsapp) ? whatsapp : DEFAULT_SETTINGS.whatsapp,
    location: typeof raw.location === 'string' ? raw.location.trim().slice(0, 180) : DEFAULT_SETTINGS.location,
    socials: Object.fromEntries(
      SOCIAL_PLATFORMS.map(({ key, hosts }) => [key, cleanSocialUrl(raw.socials?.[key], hosts)]),
    ),
  };
}

// +224629536227 → +224 629 53 62 27
export const formatPhone = (phone) =>
  phone.replace(/^(\+224)(\d{3})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');
