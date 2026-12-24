import { useRotation } from '../hooks/useRotation.js';

// Mot qui change dans un titre, sur le bloc vert penché à filet doré de l'accueil.
// À placer en fin de ligne : ainsi, un mot plus long ou plus court ne déplace rien.
const INTERVAL = 3400; // un seul mot à lire : plus court que sur l'accueil (4200)

export default function HeroWord({ words }) {
  const { index, phase } = useRotation(words.length, INTERVAL);
  return <span className={`hero-word ${phase}`}>{words[index]}</span>;
}
