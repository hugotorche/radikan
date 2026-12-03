# Radikan

Application mobile pour lire des kanji par leurs pièces. Cette version montre la liste des 17 kanji d'étude et la fiche de chacun : grand caractère, sens en français, lectures on et kun, nombre de traits, décomposition, radical (nom japonais, numéro Kangxi, sens) marqué en rouge.

Pas encore d'index des radicaux, de navigation entre kanji liés, ni de quiz.

## Lancer

```bash
npm install
npm run dev
```

Ouvrir [http://127.0.0.1:47231](http://127.0.0.1:47231). Le serveur écoute sur toutes les interfaces, port 47231.

## GitHub Pages

`.github/workflows/pages.yml` publie chaque push sur `main` : export statique avec `NEXT_PUBLIC_BASE_PATH=/radikan`, puis GitHub Pages. L'adresse prévue est [https://hugotorche.github.io/radikan/](https://hugotorche.github.io/radikan/), une fois le dépôt public `hugotorche/radikan` créé et Pages réglé sur GitHub Actions.

En local, cette variable n'est pas définie : les adresses restent à la racine.

`npm test` vérifie que les 17 fiches et leurs pièces se correspondent. `npm run lint` lance ESLint.

## Données

Tout est dans `src/data/radikan.json`.

- `radicals` : le radical (部首), ses formes (`亻`, `刂`…), le numéro Kangxi, le nom japonais, le sens.
- `components` : les autres pièces, qui ne sont pas encore des fiches.
- `kanji` : dans l'ordre d'étude. `structure` décrit la décomposition (`lr` gauche-droite, `tb` haut-bas, `lb` shinnyō). `"radical": true` sur la pièce qui est le radical. `"containsRadical": true` quand le radical est soudé dedans (乙 dans 乞). `structure: null` si le caractère ne se découpe pas.

Champs déjà prévus, ignorés par l'écran pour l'instant : `similar` (kanji qui se ressemblent), `compounds` (mots), `grade`, `jlpt`.
