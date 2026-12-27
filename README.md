# LidlPlan

Planificateur de repas et de courses pour Lidl France. Neuf questions (foyer, budget, régime, goûts, équipement…), puis l'app compose la semaine (petits-déjeuners en option, midis et soirs) et la liste de courses rayon par rayon, avec le total en paquets entiers.

## Lancer

Il faut une connexion Internet : React, Tailwind, Babel, les icônes et la police sont chargés depuis des CDN.

En ligne : https://bendo78.github.io/lidlplan/

En local : ouvre `index.html` dans un navigateur.

## Modifier

- `LidlPlan.jsx` : la seule source à modifier. Les produits et les recettes sont en haut du fichier, avec leur format commenté.
- `build.js` : `node build.js` régénère `index.html`.
- `img/` : une photo par recette, nommée `<id de la recette>.jpg`.

## Importer des recettes

Le bouton « Importer de nouvelles recettes » interroge [TheMealDB](https://www.themealdb.com) en direct. Chaque ingrédient est relié à un produit Lidl (rayon, prix, allergènes) ; une recette avec un ingrédient inconnu ou exclu est écartée. Si l'API ne répond pas ou ne donne pas assez de recettes, l'app complète avec les siennes. Portions, temps et prix de ces recettes sont estimés, et leurs étapes restent en anglais.

- `API_KEYS`, en haut de `LidlPlan.jsx` : clé Spoonacular (macros exactes). Le site est public, donc toute clé écrite là est visible de tous.
- `API_SERVEUR` : adresse de ton propre serveur, pour cacher une clé ou lire des sites bloqués par le navigateur. Le format attendu est décrit dans la partie 3 du fichier.
- `LEXIQUE` (partie 3) : correspondance entre ingrédients anglais et produits Lidl. Plus il est complet, plus l'import trouve de recettes.

## D'où viennent les chiffres

Chaque produit porte la source et la date de son prix (`src`, `date`) et la source de ses valeurs nutritionnelles (`nut`).

- Prix : [prix nationaux Lidl au 22/11/2026](https://www.lidl.fr/static/assets/18122026_700produits-2633547.pdf), [baisses de prix Lidl](https://www.lidl.fr/static/assets/CAMPAGNE_BAISSE_DE_PRIX-1950923.pdf), relevés [Open Prices](https://prices.openfoodfacts.org) (ODbL) et catalogues archivés.
- Nutrition : [Ciqual 2025 de l'Anses](https://ciqual.anses.fr) et étiquettes [Open Food Facts](https://fr.openfoodfacts.org) (ODbL).
- 35 prix sur 138 et 12 fiches nutritionnelles sont estimés, surtout pour les produits des recettes importées, et marqués `estime` dans les données.

Les prix ont pu changer depuis. En cas d'allergie, lis toujours l'emballage.

Projet indépendant, sans lien avec Lidl. Photos : Unsplash et [TheMealDB](https://www.themealdb.com), qui a aussi inspiré 25 des recettes (champ `mealdb`).
