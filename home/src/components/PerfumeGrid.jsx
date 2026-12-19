// Grille des parfums (image, nom, description).
export default function PerfumeGrid({ products }) {
  return (
    <ul className="perfume-grid" aria-label="Parfums HAFS">
      {products.map((product) => (
        <li key={product.slug} className="perfume-card" id={'parfum-' + product.slug}>
          <img src={product.image} alt="" width="480" height="480" loading="lazy" decoding="async" />
          <div>
            <h3>{product.name}</h3>
            {product.notes && <p>{product.notes}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
