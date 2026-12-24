// Grille des parfums. Avec `linkTo`, chaque carte devient un lien (carte compacte :
// nom sur une ligne + icône œil animée au survol). Sans `linkTo`, la carte affiche
// aussi la description (utilisé par l'ancienne page Boutique).
function EyeIcon() {
  return (
    <span className="x-eye" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <g className="lid">
          <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
          <circle className="pupil" cx="12" cy="12" r="3" />
        </g>
      </svg>
    </span>
  );
}

// Le reste (`ref`, gestes…) est posé tel quel sur la liste.
export default function PerfumeGrid({ products, linkTo, ...listProps }) {
  return (
    <ul {...listProps} className={linkTo ? 'perfume-grid perfume-grid-linked' : 'perfume-grid'} aria-label="Produits HAFS">
      {products.map((product) => (
        <li key={product.slug} className="perfume-card" id={'parfum-' + product.slug}>
          <img src={product.image} alt="" width="480" height="480" loading="lazy" decoding="async" />
          <div>
            <h3>{product.name}</h3>
            {!linkTo && product.notes && <p>{product.notes}</p>}
            {linkTo && <EyeIcon />}
          </div>
          {linkTo && (
            <a className="card-link" href={linkTo} aria-label={`Voir ${product.name} dans la boutique`} />
          )}
        </li>
      ))}
    </ul>
  );
}
