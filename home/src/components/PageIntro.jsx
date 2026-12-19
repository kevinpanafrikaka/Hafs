// En-tête simple (petit label + grand titre) pour les pages sans grande image.
export default function PageIntro({ label, title, children }) {
  return (
    <header className="intro section-wrap">
      <p className="eyebrow">{label}</p>
      <h1>{title}</h1>
      {children}
    </header>
  );
}
