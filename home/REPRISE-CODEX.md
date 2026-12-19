# Vitrine HAFS (Worker Cloudflare `home`)

Depuis le 19/12/2026, ce dossier contient **les sources React** de la vitrine.
Elles ont été reconstruites à partir de l'ancienne version compilée. Le résultat a été vérifié :
même HTML et mêmes captures d'écran, au pixel près, sur 7 adresses, sur ordinateur et sur mobile.

## Organisation

```
home/
├── index.html            page HTML de départ (React remplit <div id="root">)
├── src/
│   ├── main.jsx          point d'entrée : affiche <App />
│   ├── App.jsx           choisit la page selon l'adresse + menu + pied de page
│   ├── components/       morceaux réutilisés sur plusieurs pages
│   │   ├── SiteHeader.jsx   le menu (identique sur toutes les pages)
│   │   ├── SiteFooter.jsx   le pied de page (identique sur toutes les pages)
│   │   └── ...              Button, Brand (logo), icônes, grille des parfums
│   ├── pages/            une page = un fichier (Accueil, À propos, Contact, FAQ...)
│   ├── hooks/            chargement du catalogue, des coordonnées, menu qui se cache
│   ├── lib/              liens, coordonnées par défaut, nettoyage des données
│   └── styles/site.css   toute la mise en forme
├── public/               images, polices, _headers : copiés tels quels dans dist/
├── dist/                 RÉSULTAT COMPILÉ, publié par le Worker (ne pas modifier à la main)
├── worker.js             le Worker : /api/catalogue, /media/..., /boutique → boutique
└── wrangler.jsonc        configuration Cloudflare
```

## Travailler sur la vitrine

```bash
cd home
npm install        # une seule fois
npm run dev        # aperçu sur http://127.0.0.1:5173 (le catalogue ne s'affiche pas en local)
npm run build      # recompile dist/ et manifest.json
```

**Important :** Cloudflare publie le dossier `dist/` tel qu'il est sur GitHub, sans recompiler.
Après chaque modification dans `src/`, lance `npm run build` et commite aussi `dist/` et `manifest.json`.

La boutique (`store/`) est un site séparé : la vitrine y renvoie seulement par des liens
(`STORE_URL` dans `src/lib/links.js`).
