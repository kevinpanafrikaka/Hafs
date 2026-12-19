import { ArrowIcon } from './Icons.jsx';

// Lien affiché comme un bouton. showArrow ajoute une petite flèche après le texte.
export default function Button({ href, children, className = '', showArrow = true }) {
  return (
    <a className={`button ${className}`} href={href}>
      {children}
      {showArrow && <ArrowIcon />}
    </a>
  );
}
