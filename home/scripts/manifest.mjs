// Régénère manifest.json : liste de chaque fichier de dist/ avec son empreinte MD5 et sa taille.
// Lancé automatiquement par `npm run build`.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const files = (dir) => readdirSync(dir).flatMap((name) => {
  const full = join(dir, name);
  return statSync(full).isDirectory() ? files(full) : [full];
});

const manifest = {};
for (const file of files(dist).sort()) {
  const path = '/' + relative(dist, file);
  if (path === '/_headers') continue; // fichier de configuration, pas un fichier publié
  const content = readFileSync(file);
  manifest[path] = { hash: createHash('md5').update(content).digest('hex'), size: content.length };
}
writeFileSync(new URL('../manifest.json', import.meta.url), JSON.stringify(manifest));
console.log(`manifest.json : ${Object.keys(manifest).length} fichiers`);
