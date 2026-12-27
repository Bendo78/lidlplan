# LidlPlan

Planificateur de repas et de courses pour Lidl France. Neuf questions (foyer, budget, régime, goûts, équipement…), puis l'app compose la semaine (petits-déjeuners en option, midis et soirs) et la liste de courses rayon par rayon, avec le total en paquets entiers.

## Lancer

Il faut une connexion Internet : React, Tailwind, Babel, les icônes et la police sont chargés depuis des CDN.

En ligne : https://bendo78.github.io/lidlplan/

En local : ouvre `index.html` dans un navigateur.

## Modifier

- `LidlPlan.jsx` : la seule source à modifier. Les produits et les recettes sont en haut du fichier, avec leur format commenté.
- `build.js` : `node build.js` régénère `index.html` et `recettes.js`.
- `img/` : une photo par recette, nommée `<id de la recette>.jpg`.

## Importer des recettes

Le bouton « Importer de nouvelles recettes » interroge [TheMealDB](https://www.themealdb.com) en direct. Chaque ingrédient est relié à un produit Lidl (rayon, prix, allergènes) ; une recette avec un ingrédient inconnu ou exclu est écartée. Si l'API ne répond pas ou ne donne pas assez de recettes, l'app complète avec les siennes. Portions, temps et prix de ces recettes sont estimés, et leurs étapes restent en anglais.

- `API_KEYS`, en haut de `LidlPlan.jsx` : clé Spoonacular (macros exactes). Le site est public, donc toute clé écrite là est visible de tous.
- `API_SERVEUR` : adresse de ton propre serveur, pour cacher une clé ou lire des sites bloqués par le navigateur. Le format attendu est décrit dans la partie 3 du fichier.
- `LEXIQUE` (partie 3) : correspondance entre ingrédients anglais et produits Lidl. Plus il est complet, plus l'import trouve de recettes.

## Construire la grande base de recettes

Il faut Node.js 18 ou plus. Rien à installer :

```
node fetch_recipes.js
```

Le script lit TheMealDB, DummyJSON et [based.cooking](https://based.cooking) (domaine public), sans clé, et écrit :

- `recipes_lidl_db.json` : les recettes, au format décrit en haut du projet (nom, repas, régimes, macros, prix, ingrédients par rayon, étapes, allergènes).
- `recipes_lidl_extra.json` : ce que l'app demande en plus (paquets, liens vers les sources, appareils).

Il garde les réponses dans `.cache_recettes/`, donc un second lancement prend quelques secondes. `--frais` retélécharge tout, `--off` associe les ingrédients aux produits Lidl d'Open Food Facts. Les clés facultatives sont décrites dans `.env.example`.

- `lidl_dictionnaire.js` : ingrédients anglais, produits et prix ajoutés pour cette base. **Ces prix sont estimés.** Une recette dont un ingrédient est inconnu est écartée ; le script liste les ingrédients à ajouter.
- `traductions_fr.json` : titres français. `null` écarte la recette.
- `etapes_fr.json` : étapes en français, résumées et reformulées. Elles ne répètent pas les quantités, que l'app affiche par personne. Une nouvelle recette absente de ce fichier passe par DeepL si `DEEPL_API_KEY` est renseignée, sinon ses étapes restent en anglais.
- Le tag « Végétarien » veut dire sans viande ni poisson. Le régime « Végétarien » est plus strict : il exclut aussi les fromages à présure animale, comme dans l'app.

### La base dans l'app

Après un nouveau `node fetch_recipes.js`, lance :

```
node build.js
```

`LidlPlan.jsx` importe les deux fichiers JSON et ajoute leurs recettes et leurs produits aux siens, à la fin de la partie 1. Cela marche tel quel avec Vite, Next ou Create React App. Pour la page `index.html`, `build.js` écrit la base dans `recettes.js`, un fichier généré, à mettre en ligne avec `index.html`.

Les photos de la base se chargent depuis les sites d'origine. Les temps sont estimés à partir des étapes ; une recette qui demande plusieurs heures de repos l'indique sur sa fiche et n'a jamais le tag « rapide ».

## D'où viennent les chiffres

Chaque produit porte la source et la date de son prix (`src`, `date`) et la source de ses valeurs nutritionnelles (`nut`).

- Prix : [prix nationaux Lidl au 22/11/2026](https://www.lidl.fr/static/assets/18122026_700produits-2633547.pdf), [baisses de prix Lidl](https://www.lidl.fr/static/assets/CAMPAGNE_BAISSE_DE_PRIX-1950923.pdf), relevés [Open Prices](https://prices.openfoodfacts.org) (ODbL) et catalogues archivés.
- Nutrition : [Ciqual 2025 de l'Anses](https://ciqual.anses.fr) et étiquettes [Open Food Facts](https://fr.openfoodfacts.org) (ODbL).
- Une partie des prix et des valeurs nutritionnelles est estimée, dont tous les produits ajoutés pour la grande base. Ils sont marqués `estime` dans les données.

Les prix ont pu changer depuis. En cas d'allergie, lis toujours l'emballage.

Projet indépendant, sans lien avec Lidl. Photos : Unsplash, DummyJSON, [based.cooking](https://based.cooking) et [TheMealDB](https://www.themealdb.com), qui a aussi inspiré 25 des recettes (champ `mealdb`).
