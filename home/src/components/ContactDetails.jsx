import { ContactIcon } from './Icons.jsx';
import { formatPhone } from '../lib/siteSettings.js';

// Liste e-mail / téléphone / ville. Chaque ligne n'apparaît que si la valeur existe.
export default function ContactDetails({ settings, icons = false }) {
  return (
    <ul className={icons ? 'contact-details contact-with-icons' : 'contact-details'}>
      {settings.email && (
        <li>
          <a href={'mailto:' + settings.email}>
            {icons && <ContactIcon name="email" />}
            <span>{settings.email}</span>
          </a>
        </li>
      )}
      {settings.phone && (
        <li>
          <a href={'tel:' + settings.phone}>
            {icons && <ContactIcon name="phone" />}
            <span>{formatPhone(settings.phone)}</span>
          </a>
        </li>
      )}
      {settings.location && (
        <li>
          {icons && <ContactIcon name="location" />}
          <span>{settings.location}</span>
        </li>
      )}
    </ul>
  );
}
