import { defineConfig } from 'vite';

// Configuration de la vitrine HAFS.
// `npm run build` compile src/ et copie public/ dans dist/, le dossier publié par le Worker.
export default defineConfig({
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: {
    target: 'es2022',
    // Mêmes noms de fichiers que l'ancienne version compilée : hafs-home-<empreinte>.js/.css
    rollupOptions: {
      output: {
        entryFileNames: 'assets/hafs-home-[hash].js',
        assetFileNames: 'assets/hafs-home-[hash][extname]',
      },
    },
  },
});
