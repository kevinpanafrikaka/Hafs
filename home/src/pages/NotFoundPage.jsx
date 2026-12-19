import Button from '../components/Button.jsx';
import PageIntro from '../components/PageIntro.jsx';

// Affichée pour toute adresse inconnue.
export default function NotFoundPage() {
  return (
    <PageIntro label="Page introuvable" title={<>Revenons à <em>l’essentiel.</em></>}>
      <Button href="/">Revenir à l’accueil</Button>
    </PageIntro>
  );
}
