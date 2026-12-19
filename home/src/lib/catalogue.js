// Ne garde que les parfums publiés et bien formés, sans doublon.
export function normalizeCatalogue(data) {
  if (!Array.isArray(data?.products)) return [];
  const seen = new Set();
  return data.products.flatMap((product) => {
    const valid = product?.status === 'published'
      && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug ?? '')
      && typeof product.name === 'string' && product.name.trim()
      && typeof product.image === 'string'
      && /^\/(?:media|assets)\/[a-z0-9/_-]+\.(?:webp|avif|png|jpe?g)$/i.test(product.image)
      && !seen.has(product.slug);
    if (!valid) return [];
    seen.add(product.slug);
    return [{
      slug: product.slug,
      name: product.name.trim(),
      image: product.image,
      notes: typeof product.notes === 'string' ? product.notes.trim() : '',
    }];
  });
}
