import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/site.css';

// Point d'entrée : React affiche <App /> dans la balise <div id="root"> de index.html.
createRoot(document.getElementById('root')).render(<App />);
