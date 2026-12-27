import React, { useEffect, useMemo, useRef, useState } from "react";
import { Ban, BadgeCheck, Beef, CalendarDays, Carrot, Check, ChevronLeft, ChevronRight, Clock, Coffee, CookingPot, Copy, Croissant, Download, Dumbbell, Fish, Flame, Globe, Heart, Info, Leaf, LoaderCircle, Microwave, Milk, MilkOff, Minus, Package, Plus, RefreshCw, RotateCcw, Salad, Search, ShoppingBasket, SlidersHorizontal, Snowflake, Store, Trash2, TriangleAlert, User, Users, Utensils, WheatOff, Wind, Zap } from "lucide-react";
import base from "./recipes_lidl_db.json";
import extra from "./recipes_lidl_extra.json";

/* ════════════════════════════════════════════════════════════════════════════
   0. CLÉS D'API — à remplir si tu veux brancher d'autres sources de recettes
   ────────────────────────────────────────────────────────────────────────────
   ATTENTION : ce fichier est public une fois le site en ligne. Toute clé écrite
   ici est lisible par n'importe qui. "1" est la clé de test ouverte à tous de
   TheMealDB. Une clé Spoonacular ou Edamam ne doit servir ici qu'en local ; en
   ligne, garde-la sur un serveur et mets son adresse dans API_SERVEUR.
   Vérifie aussi leurs conditions : Spoonacular limite la conservation des recettes.
   ════════════════════════════════════════════════════════════════════════════ */
const API_KEYS = {
  themealdb: "1",
  spoonacular: "", // <- ta clé Spoonacular : calories et macros exactes par portion
  // edamam: { id: "", cle: "" }, // <- Edamam : ajoute aussi un bloc dans FOURNISSEURS (partie 3)
};
// Adresse d'un serveur Node.js ou Python à toi, pour les sites que le navigateur ne peut
// pas lire directement (Marmiton, Lidl Cuisine : blocage CORS) ou pour cacher une clé.
const API_SERVEUR = ""; // exemple : "https://mon-serveur.fr/recettes"

/* ════════════════════════════════════════════════════════════════════════════
   1. DONNÉES — tout ce que tu peux remplacer par ta propre base est ici.
   ────────────────────────────────────────────────────────────────────────────
   PRODUIT  id      identifiant unique, utilisé par les recettes
            rayon   une clé de RAYONS
            u       unité de mesure : "g", "ml" ou "u" (à la pièce)
            poids   poids en grammes d'une pièce (obligatoire si u = "u")
            piece   nom de la pièce ("tranche", "gousse"…), "pièce" par défaut
            pack    contenu du paquet vendu, dans l'unité u
            cond    conditionnement affiché ; prix = prix du paquet en euros
            src     origine du prix : une clé de SOURCES_PRIX ("estime" = pas
                    de prix trouvé, l'app l'affiche clairement)
            date    date du relevé ("2026-11-22" ou "2026-11")
            kcal p g l   énergie, protéines, glucides, lipides pour 100 g
            nut     origine de ces valeurs : "ciqual:code", "etiquette:code-barres"
                    (Open Food Facts) ou "estime"
            tags    servent aux régimes et aux exclusions : à remplir avec soin
            basique true = produit de placard (huile, épices…), non compté
                    dans le total tant que la personne ne l'ajoute pas
   RECETTE  repas   "matin" = petit-déjeuner ; absent = midi ou soir
            photo   identifiant Unsplash (ou URL https complète)
            mealdb  numéro du plat sur TheMealDB (facultatif), affiche le crédit
            tags    clés d'AMBIANCES
            equip   liste de besoins ; chaque besoin liste des appareils
                    interchangeables. [["airfryer","four"],["plaque"]] veut dire
                    « air fryer OU four, ET une plaque »
            ing     [id produit, quantité pour UNE personne]
            af      variante Air fryer (facultatif)
   Fruits et légumes vendus au kilo : prix calculé sur le poids moyen indiqué.
   La grande base (recipes_lidl_db.json, faite par fetch_recipes.js) s'ajoute à
   ces données à la fin de cette partie.
   Clés d'API et serveur d'import : voir la partie « 3. IMPORT DE RECETTES ».
   Quand Ciqual donne « < 0,5 », la valeur retenue est la moitié du seuil.
   ════════════════════════════════════════════════════════════════════════════ */

const RAYONS = [
  { id: "viande", nom: "Viandes & Poissons", icone: Beef },
  { id: "legumes", nom: "Fruits & Légumes", icone: Carrot },
  { id: "frais", nom: "Frais & Crémerie", icone: Milk },
  { id: "boulangerie", nom: "Boulangerie", icone: Croissant },
  { id: "epicerie", nom: "Épicerie", icone: Package },
  { id: "surgeles", nom: "Surgelés", icone: Snowflake },
];

const SOURCES_PRIX = {
  lidl: { nom: "Prix nationaux officiels Lidl", url: "https://www.lidl.fr/static/assets/18122026_700produits-2633547.pdf" },
  lidl2025: { nom: "Baisses de prix officielles Lidl, octobre 2025", url: "https://www.lidl.fr/static/assets/CAMPAGNE_BAISSE_DE_PRIX-1950923.pdf" },
  releve: { nom: "Relevés de clients en magasin, Open Prices", url: "https://prices.openfoodfacts.org" },
  catalogue: { nom: "Catalogues Lidl archivés, PromoCatalogues", url: "https://www.promocatalogues.fr/offres/lait-de-coco" },
  estime: { nom: "Estimés, aucun prix trouvé" },
};

const PRODUITS = [
  // ── Fruits & Légumes ────────────────────────────────────────────────────────
  { id: "banane", nom: "Bananes", rayon: "legumes", u: "u", poids: 120, pack: 5, cond: "main de 5, env. 900 g", prix: 2.15, src: "releve", date: "2026-12-03", kcal: 88, p: 1.1, g: 19.7, l: 0.3, nut: "ciqual:13005", tags: ["banane"] },
  { id: "pomme", nom: "Pommes", rayon: "legumes", u: "u", poids: 150, pack: 6, cond: "6 pièces, env. 1 kg", prix: 1.99, src: "releve", date: "2026-08", kcal: 54, p: 0.3, g: 11.6, l: 0.3, nut: "ciqual:13039", tags: ["pomme"] },
  { id: "citron", nom: "Citrons", rayon: "legumes", u: "u", poids: 60, pack: 4, cond: "filet 500 g", prix: 0.99, src: "releve", date: "2026-11-29", kcal: 24, p: 0.3, g: 1.6, l: 0.3, nut: "ciqual:13009", tags: [] },
  { id: "tomate_cerise", nom: "Tomates cerises", rayon: "legumes", u: "g", pack: 250, cond: "barquette 250 g", prix: 0.99, src: "releve", date: "2026-05-20", kcal: 32, p: 1.3, g: 5.6, l: 0.3, nut: "ciqual:20172", tags: ["tomate"] },
  { id: "courgette", nom: "Courgettes", rayon: "legumes", u: "g", pack: 250, cond: "pièce, env. 250 g", prix: 0.47, src: "releve", date: "2026-11-29", kcal: 17, p: 1.2, g: 1.8, l: 0.3, nut: "ciqual:20020", tags: ["courgette"] },
  { id: "carotte", nom: "Carottes", rayon: "legumes", u: "g", pack: 1000, cond: "sachet 1 kg", prix: 1.25, src: "releve", date: "2026-10-25", kcal: 30, p: 0.8, g: 5.2, l: 0.3, nut: "ciqual:20009", tags: ["carotte"] },
  { id: "oignon", nom: "Oignons jaunes", rayon: "legumes", u: "u", poids: 100, pack: 14, cond: "filet 1,5 kg", prix: 1.7, src: "releve", date: "2025-10-17", kcal: 36, p: 1.2, g: 6.4, l: 0.3, nut: "ciqual:20239", tags: ["oignon"] },
  { id: "ail", nom: "Ail", rayon: "legumes", u: "u", poids: 4, piece: "gousse", pack: 45, cond: "filet 250 g", prix: 1.99, src: "releve", date: "2025-12-13", kcal: 109, p: 5.3, g: 18.6, l: 0.3, nut: "ciqual:11000", tags: [] },
  { id: "pdt", nom: "Pommes de terre", rayon: "legumes", u: "g", pack: 1500, cond: "filet 1,5 kg", prix: 0.99, src: "releve", date: "2026-01-30", kcal: 80, p: 2, g: 16.2, l: 0.1, nut: "ciqual:4008", tags: [] },
  { id: "patate_douce", nom: "Patates douces", marque: "Côté Marché", rayon: "legumes", u: "g", pack: 1000, cond: "filet 1 kg", prix: 2.15, src: "releve", date: "2026-08", kcal: 81, p: 1.6, g: 17.1, l: 0.1, nut: "ciqual:4101", tags: ["patate_douce"] },
  { id: "salade", nom: "Salade iceberg", rayon: "legumes", u: "g", pack: 400, cond: "pièce, env. 400 g", prix: 0.99, src: "releve", date: "2026-03", kcal: 17, p: 1, g: 2.5, l: 0.1, nut: "ciqual:20200", tags: [] },
  { id: "champignon", nom: "Champignons de Paris", rayon: "legumes", u: "g", pack: 200, cond: "barquette 200 g", prix: 0.95, src: "releve", date: "2025-11", kcal: 21, p: 2.1, g: 1.8, l: 0.4, nut: "ciqual:20056", tags: ["champignon"] },
  { id: "avocat", nom: "Avocats", rayon: "legumes", u: "u", poids: 140, pack: 1, cond: "pièce", prix: 0.76, src: "releve", date: "2026-12-03", kcal: 203, p: 1.6, g: 0, l: 20.6, nut: "ciqual:13004", tags: ["avocat"] },
  { id: "aubergine", nom: "Aubergines", rayon: "legumes", u: "g", pack: 300, cond: "pièce, env. 300 g", prix: 0.75, src: "releve", date: "2026-11", kcal: 23, p: 1, g: 2.7, l: 0.2, nut: "ciqual:20053", tags: ["aubergine"] },
  { id: "brocoli", nom: "Brocoli", rayon: "legumes", u: "g", pack: 400, cond: "pièce 400 g", prix: 0.99, src: "releve", date: "2025-10-17", kcal: 32, p: 2.9, g: 2.2, l: 0.4, nut: "ciqual:20057", tags: ["brocoli"] },
  { id: "chou", nom: "Chou rouge", rayon: "legumes", u: "g", pack: 800, cond: "pièce, env. 800 g", prix: 1.99, src: "releve", date: "2026-01", kcal: 26, p: 1.1, g: 4.3, l: 0.3, nut: "ciqual:20014", tags: ["chou"] },
  { id: "poivron", nom: "Poivrons", rayon: "legumes", u: "g", pack: 200, cond: "pièce, env. 200 g", prix: 0.6, src: "releve", date: "2026-08-10", kcal: 34, p: 1.1, g: 6, l: 0.3, nut: "ciqual:20087", tags: ["poivron"] },
  { id: "coriandre", nom: "Coriandre fraîche", rayon: "legumes", u: "g", pack: 25, cond: "bouquet 25 g", prix: 0.89, src: "estime", kcal: 22, p: 2.1, g: 0.9, l: 0.5, nut: "ciqual:11094", tags: ["coriandre"] },

  // ── Viandes & Poissons ──────────────────────────────────────────────────────
  { id: "poulet", nom: "Filets de poulet", marque: "L'étal du volailler", rayon: "viande", u: "g", pack: 1000, cond: "barquette 1 kg", prix: 9.59, src: "releve", date: "2026-11", kcal: 107, p: 23, g: 0.5, l: 1.6, nut: "etiquette:20284305", tags: ["viande"] },
  { id: "laniere_poulet", nom: "Émincés de poulet", marque: "L'étal du volailler", rayon: "viande", u: "g", pack: 500, cond: "barquette 500 g", prix: 5.79, src: "lidl", date: "2026-11-22", kcal: 110, p: 23.4, g: 0, l: 1.5, nut: "ciqual:36017", tags: ["viande"] },
  { id: "dinde", nom: "Filet de dinde", marque: "L'étal du volailler", rayon: "viande", u: "g", pack: 1000, cond: "barquette 1 kg", prix: 9.99, src: "lidl", date: "2026-11-22", kcal: 108, p: 23.7, g: 0, l: 1.5, nut: "ciqual:36304", tags: ["viande"] },
  { id: "steak5", nom: "Steaks hachés 5 %", marque: "L'étal du boucher", rayon: "viande", u: "u", poids: 125, pack: 2, cond: "lot de 2 steaks de 125 g", prix: 4.49, src: "releve", date: "2026-11", kcal: 130, p: 21.9, g: 0.3, l: 4.6, nut: "ciqual:6250", tags: ["viande", "boeuf"] },
  { id: "boeuf", nom: "Bœuf haché 5 %", marque: "L'étal du boucher", rayon: "viande", u: "g", pack: 300, cond: "barquette 300 g", prix: 4.88, src: "releve", date: "2025-11", kcal: 122, p: 20, g: 0.5, l: 4.7, nut: "etiquette:4056489513902", tags: ["viande", "boeuf"] },
  { id: "jambon", nom: "Jambon supérieur", marque: "Saint Alby", rayon: "viande", u: "u", poids: 35, piece: "tranche", pack: 4, cond: "4 tranches, 140 g", prix: 1.79, src: "lidl", date: "2026-11-22", kcal: 106, p: 20, g: 0.8, l: 2.7, nut: "etiquette:4056489613350", tags: ["viande", "porc"] },
  { id: "lardons", nom: "Lardons nature", marque: "Saint Alby", rayon: "viande", u: "g", pack: 200, cond: "lot de 2 sachets de 100 g", prix: 1.69, src: "lidl", date: "2026-11-22", kcal: 252, p: 17, g: 1, l: 20, nut: "etiquette:4056489513278", tags: ["viande", "porc"] },
  { id: "poisson_pane", nom: "Panés de colin", rayon: "viande", u: "u", poids: 100, pack: 2, cond: "lot de 2 panés de 100 g", prix: 1.99, src: "releve", date: "2025-12", kcal: 209, p: 12, g: 19, l: 8.8, nut: "etiquette:20427634", tags: ["poisson", "gluten", "fruits_de_mer"] },
  { id: "thon", nom: "Thon au naturel", marque: "Nixe", rayon: "viande", u: "g", pack: 110, cond: "boîte 150 g (env. 110 g égouttés)", prix: 1.45, src: "releve", date: "2026-02-04", kcal: 119, p: 27.8, g: 0, l: 0.9, nut: "etiquette:4056489254683", tags: ["poisson", "thon"] },
  { id: "crevettes", nom: "Crevettes", marque: "Ocean Sea", rayon: "viande", u: "g", pack: 200, cond: "barquette 200 g", prix: 3.92, src: "lidl", date: "2026-11-22", kcal: 93, p: 18.3, g: 2.6, l: 1, nut: "ciqual:10086", tags: ["fruits_de_mer"] },

  // ── Frais & Crémerie ────────────────────────────────────────────────────────
  { id: "oeuf", nom: "Œufs bio", rayon: "frais", u: "u", poids: 55, pack: 10, cond: "boîte de 10", prix: 3.41, src: "releve", date: "2026-11", kcal: 140, p: 12.7, g: 0.5, l: 9.8, nut: "etiquette:20057237", tags: ["oeuf"] },
  { id: "yaourt_grec", nom: "Yaourt à la grecque", marque: "Envia", rayon: "frais", u: "g", pack: 600, cond: "lot de 4 pots de 150 g", prix: 1.29, src: "releve", date: "2026-06", kcal: 99, p: 2.9, g: 3.7, l: 8.1, nut: "etiquette:20665241", tags: ["lait"] },
  { id: "skyr", nom: "Skyr nature", marque: "Milbona", rayon: "frais", u: "g", pack: 450, cond: "pot 450 g", prix: 1.89, src: "releve", date: "2026-08", kcal: 62, p: 11, g: 4, l: 0.2, nut: "etiquette:4056489491217", tags: ["lait"] },
  { id: "fromage_blanc", nom: "Fromage blanc 0 %", rayon: "frais", u: "g", pack: 1000, cond: "pot 1 kg", prix: 1.79, src: "releve", date: "2026-03", kcal: 48, p: 6.8, g: 4.6, l: 0.5, nut: "etiquette:20266394", tags: ["lait"] },
  { id: "lait", nom: "Lait demi-écrémé", marque: "Envia", rayon: "frais", u: "ml", pack: 1000, cond: "brique 1 L", prix: 0.79, src: "releve", date: "2026-11", kcal: 46, p: 3.3, g: 4.8, l: 1.5, nut: "etiquette:4056489954743", tags: ["lait"] },
  { id: "beurre", nom: "Beurre doux", marque: "Envia", rayon: "frais", u: "g", pack: 250, cond: "plaquette 250 g", prix: 2.35, src: "lidl", date: "2026-11-22", kcal: 744, p: 0.7, g: 0.9, l: 82, nut: "etiquette:20139315", tags: ["lait"] },
  { id: "creme", nom: "Crème légère", marque: "Envia", rayon: "frais", u: "g", pack: 600, cond: "lot de 3 briques de 20 cl", prix: 1.76, src: "lidl", date: "2026-11-22", kcal: 189, p: 2.7, g: 4.3, l: 17.6, nut: "ciqual:19430", tags: ["lait"] },
  { id: "emmental", nom: "Emmental râpé", marque: "Chêne d'Argent", rayon: "frais", u: "g", pack: 200, cond: "sachet 200 g", prix: 1.42, src: "lidl", date: "2026-11-22", kcal: 369, p: 27, g: 0.5, l: 29, nut: "etiquette:20534530", tags: ["lait"] },
  { id: "comte", nom: "Comté", marque: "Chêne d'Argent", rayon: "frais", u: "g", pack: 250, cond: "portion 250 g", prix: 3.42, src: "releve", date: "2025-08", kcal: 423, p: 27, g: 0, l: 35, nut: "etiquette:4335619019331", tags: ["lait", "presure"] },
  { id: "feta", nom: "Feta", marque: "Milbona", rayon: "frais", u: "g", pack: 200, cond: "bloc 200 g", prix: 2.46, src: "releve", date: "2024-09", kcal: 290, p: 16.2, g: 0.2, l: 24.6, nut: "etiquette:20664459", tags: ["lait", "feta"] },
  { id: "parmesan", nom: "Grana Padano râpé", marque: "Milbona", rayon: "frais", u: "g", pack: 150, cond: "sachet 150 g", prix: 2.19, src: "releve", date: "2026-02", kcal: 400, p: 33, g: 0, l: 28, nut: "etiquette:4056489043157", tags: ["lait", "presure"] },
  { id: "mozzarella", nom: "Mozzarella", marque: "Milbona", rayon: "frais", u: "g", pack: 125, cond: "boule 125 g", prix: 0.75, src: "lidl", date: "2026-11-22", kcal: 248, p: 17.5, g: 1.5, l: 19, nut: "etiquette:4056489124498", tags: ["lait"] },

  // ── Boulangerie ─────────────────────────────────────────────────────────────
  { id: "wrap", nom: "Tortillas de blé (wraps)", marque: "Tastino", rayon: "boulangerie", u: "u", poids: 62, pack: 12, cond: "paquet 740 g, env. 12", prix: 2.69, src: "releve", date: "2025-07-17", kcal: 310, p: 9.9, g: 52, l: 6.5, nut: "etiquette:4056489918202", tags: ["gluten"] },
  { id: "pain_burger", nom: "Pains burger", marque: "Maître Jean-Pierre", rayon: "boulangerie", u: "u", poids: 55, pack: 6, cond: "paquet de 6", prix: 0.86, src: "lidl", date: "2026-11-22", kcal: 281, p: 10, g: 47, l: 5, nut: "etiquette:4335619322721", tags: ["gluten", "lait"] },
  { id: "pain_mie", nom: "Pain de mie", marque: "Maître Jean-Pierre", rayon: "boulangerie", u: "u", poids: 25, piece: "tranche", pack: 20, cond: "paquet 500 g", prix: 0.89, src: "lidl", date: "2026-11-22", kcal: 279, p: 7.7, g: 50.4, l: 4.4, nut: "ciqual:7200", tags: ["gluten", "lait", "oeuf"] },
  { id: "baguette", nom: "Baguette", rayon: "boulangerie", u: "g", pack: 250, cond: "pièce 250 g", prix: 0.28, src: "lidl2025", date: "2025-10", kcal: 287, p: 9.1, g: 58.3, l: 1.4, nut: "ciqual:7001", tags: ["gluten"] },

  // ── Épicerie ────────────────────────────────────────────────────────────────
  { id: "pates", nom: "Pâtes (fusilli)", marque: "Combino", rayon: "epicerie", u: "g", pack: 500, cond: "paquet 500 g", prix: 0.63, src: "lidl", date: "2026-11-22", kcal: 350, p: 12.5, g: 70.5, l: 1.2, nut: "etiquette:4056489105718", tags: ["gluten"] },
  { id: "spaghetti", nom: "Spaghetti", marque: "Combino", rayon: "epicerie", u: "g", pack: 1000, cond: "paquet 1 kg", prix: 0.99, src: "lidl", date: "2026-11-22", kcal: 359, p: 12, g: 72, l: 1.9, nut: "etiquette:4013159604599", tags: ["gluten"] },
  { id: "riz", nom: "Riz basmati", marque: "Golden Sun", rayon: "epicerie", u: "g", pack: 1000, cond: "paquet 1 kg", prix: 1.95, src: "lidl", date: "2026-11-22", kcal: 350, p: 7.4, g: 78, l: 0.6, nut: "etiquette:20420031", tags: [] },
  { id: "nouilles", nom: "Nouilles asiatiques", marque: "Vitasia", rayon: "epicerie", u: "g", pack: 250, cond: "paquet 250 g", prix: 1.19, src: "releve", date: "2025-04", kcal: 364, p: 11.8, g: 75.5, l: 1, nut: "etiquette:20103699", tags: ["gluten", "oeuf"] },
  { id: "lentilles", nom: "Lentilles cuites", marque: "Freshona", rayon: "epicerie", u: "g", pack: 265, cond: "boîte 530 g (265 g égouttés)", prix: 1.07, src: "releve", date: "2025-02", kcal: 73, p: 6.3, g: 12.7, l: 0.5, nut: "etiquette:20622381", tags: ["lentilles"] },
  { id: "pois_chiches", nom: "Pois chiches", marque: "Freshona", rayon: "epicerie", u: "g", pack: 240, cond: "boîte 425 ml (240 g égouttés)", prix: 0.59, src: "lidl", date: "2026-11-22", kcal: 124, p: 6.3, g: 15.8, l: 2.5, nut: "etiquette:20166083", tags: ["pois_chiches"] },
  { id: "haricots", nom: "Haricots rouges", marque: "Freshona", rayon: "epicerie", u: "g", pack: 255, cond: "boîte (255 g égouttés)", prix: 0.81, src: "releve", date: "2025-12", kcal: 97, p: 8.4, g: 15, l: 1, nut: "etiquette:20166090", tags: ["haricots"] },
  { id: "mais", nom: "Maïs doux bio", marque: "Freshona", rayon: "epicerie", u: "g", pack: 285, cond: "boîte (285 g égouttés)", prix: 1.09, src: "lidl", date: "2026-11-22", kcal: 77, p: 2.4, g: 12.6, l: 1.2, nut: "etiquette:20856090", tags: [] },
  { id: "pulpe", nom: "Pulpe de tomate", rayon: "epicerie", u: "g", pack: 400, cond: "boîte 400 g", prix: 0.65, src: "estime", kcal: 23, p: 1.2, g: 3.6, l: 0.3, nut: "ciqual:20169", tags: ["tomate"] },
  { id: "coco", nom: "Lait de coco bio", marque: "Freshona", rayon: "epicerie", u: "ml", pack: 425, cond: "boîte 425 ml", prix: 1.99, src: "catalogue", date: "2026-08-27", kcal: 199, p: 1.9, g: 4.3, l: 19.2, nut: "ciqual:18041", tags: ["coco"] },
  { id: "chapelure", nom: "Chapelure", marque: "Navarre", rayon: "epicerie", u: "g", pack: 400, cond: "paquet 400 g", prix: 0.85, src: "lidl", date: "2026-11-22", kcal: 365, p: 10.3, g: 74.3, l: 1.6, nut: "ciqual:7500", tags: ["gluten"] },
  { id: "tartare", nom: "Sauce tartare", rayon: "epicerie", u: "g", pack: 250, cond: "flacon 250 ml", prix: 1.65, src: "estime", kcal: 500, p: 0.9, g: 5.1, l: 52.7, nut: "ciqual:11051", tags: ["oeuf"] },
  { id: "sauce_yaourt", nom: "Sauce yaourt", rayon: "epicerie", u: "g", pack: 250, cond: "flacon 250 ml", prix: 1.65, src: "estime", kcal: 220, p: 1.5, g: 8, l: 20, nut: "estime", tags: ["lait", "oeuf"] },
  // Basiques de placard
  { id: "huile", nom: "Huile d'olive", marque: "Primadonna", rayon: "epicerie", u: "u", poids: 9, piece: "c. à soupe", pack: 101, cond: "bouteille 1 L", prix: 6.43, src: "lidl", date: "2026-11-22", kcal: 899, p: 0.3, g: 0, l: 99.9, nut: "ciqual:17270", tags: [], basique: true },
  { id: "soja", nom: "Sauce soja", marque: "Kania", rayon: "epicerie", u: "u", poids: 11, piece: "c. à soupe", pack: 8, cond: "flacon 90 ml", prix: 0.99, src: "releve", date: "2026-03", kcal: 70, p: 8.1, g: 8, l: 0, nut: "etiquette:20521493", tags: ["gluten"], basique: true },
  { id: "moutarde", nom: "Moutarde de Dijon", rayon: "epicerie", u: "u", poids: 5, piece: "c. à café", pack: 88, cond: "pot 440 g", prix: 0.9, src: "releve", date: "2025-08", kcal: 159, p: 7.2, g: 3.2, l: 11.5, nut: "etiquette:30196544", tags: [], basique: true },
  { id: "mayo", nom: "Mayonnaise", marque: "Kania", rayon: "epicerie", u: "u", poids: 15, piece: "c. à soupe", pack: 28, cond: "flacon 425 g", prix: 1.8, src: "releve", date: "2026-08", kcal: 659, p: 1.2, g: 1.6, l: 72, nut: "etiquette:4335619393783", tags: ["oeuf"], basique: true },
  { id: "paprika", nom: "Paprika", marque: "Kania", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 25, cond: "flacon 50 g", prix: 0.59, src: "releve", date: "2024-01", kcal: 318, p: 14.1, g: 18.8, l: 12.9, nut: "ciqual:11049", tags: [], basique: true },
  { id: "curry", nom: "Curry", marque: "Kania", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 15, cond: "flacon 30 g", prix: 0.89, src: "estime", kcal: 301, p: 14.5, g: 2.6, l: 14, nut: "ciqual:11005", tags: [], basique: true },
  { id: "ail_poudre", nom: "Ail semoule", marque: "Kania", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 32, cond: "flacon 65 g", prix: 0.89, src: "lidl", date: "2026-11-22", kcal: 346, p: 16.6, g: 63.7, l: 0.7, nut: "etiquette:4056489758105", tags: [], basique: true },
  { id: "herbes", nom: "Herbes de Provence", marque: "Kania", rayon: "epicerie", u: "u", poids: 1, piece: "c. à café", pack: 20, cond: "flacon 20 g", prix: 0.45, src: "releve", date: "2025-12", kcal: 288, p: 8.1, g: 22.1, l: 8.9, nut: "etiquette:4056489167952", tags: [], basique: true },
  { id: "piment", nom: "Piment moulu", rayon: "epicerie", u: "u", poids: 1, piece: "c. à café", pack: 35, cond: "flacon 35 g", prix: 0.89, src: "estime", kcal: 376, p: 12, g: 29.4, l: 17.3, nut: "ciqual:11088", tags: ["piment"], basique: true },

  // ── Surgelés & Accompagnements ──────────────────────────────────────────────
  { id: "colin", nom: "Filets de colin", marque: "Ocean Sea", rayon: "surgeles", u: "g", pack: 1000, cond: "sachet 1 kg", prix: 5.55, src: "lidl", date: "2026-11-22", kcal: 73, p: 16.3, g: 0.5, l: 0.6, nut: "ciqual:26006", tags: ["poisson"] },
  { id: "saumon", nom: "Pavés de saumon", marque: "Ocean Sea", rayon: "surgeles", u: "g", pack: 500, cond: "sachet de 4 pavés de 125 g", prix: 10.29, src: "lidl", date: "2026-11-22", kcal: 193, p: 20.5, g: 0, l: 12.4, nut: "ciqual:26036", tags: ["poisson", "saumon"] },
  { id: "frites", nom: "Frites au four", marque: "Harvest Basket", rayon: "surgeles", u: "g", pack: 1000, cond: "sachet 1 kg", prix: 1.85, src: "lidl", date: "2026-11-22", kcal: 142, p: 2.4, g: 21, l: 4.7, nut: "ciqual:4044", tags: [] },
  { id: "frites_pd", nom: "Frites de patate douce", marque: "Harvest Basket", rayon: "surgeles", u: "g", pack: 1200, cond: "sachet 1,2 kg", prix: 5.7, src: "catalogue", date: "2026-08-13", kcal: 160, p: 1.7, g: 22, l: 7, nut: "estime", tags: ["patate_douce"] },
  { id: "legumes_vapeur", nom: "Brocolis vapeur", marque: "Freshona", rayon: "surgeles", u: "g", pack: 750, cond: "sachet 750 g", prix: 1.79, src: "releve", date: "2026-03", kcal: 26, p: 2.5, g: 2.1, l: 0.3, nut: "etiquette:40899879", tags: ["brocoli", "chou"] },

  // ── Petit-déjeuner ──────────────────────────────────────────────────────────
  { id: "avoine", nom: "Flocons d'avoine", rayon: "epicerie", u: "g", marque: "Crownfield", pack: 500, cond: "paquet 500 g", prix: 0.79, src: "lidl", date: "2026-11-22", kcal: 369, p: 11.4, g: 57.7, l: 7.8, nut: "ciqual:32140", tags: ["gluten"] },
  { id: "pain_complet", nom: "Pain complet tranché", rayon: "boulangerie", u: "u", marque: "Maître Jean-Pierre", poids: 37, piece: "tranche", pack: 20, cond: "paquet 750 g, env. 20 tranches", prix: 1.6, src: "releve", date: "2026-05-07", kcal: 257, p: 8, g: 41.8, l: 4.1, nut: "ciqual:7111", tags: ["gluten", "lait", "oeuf"] },
  { id: "confiture", nom: "Confiture d'abricots allégée en sucres", rayon: "epicerie", u: "g", marque: "Maribel", pack: 420, cond: "pot 420 g", prix: 1.84, src: "releve", date: "2026-01-30", kcal: 167, p: 0.4, g: 40.5, l: 0.1, nut: "ciqual:30996", tags: [] },
  { id: "miel", nom: "Miel liquide", rayon: "epicerie", u: "u", marque: "Maribel", poids: 8, piece: "c. à café", pack: 62, cond: "flacon 500 g", prix: 3.39, src: "releve", date: "2024-01-20", kcal: 331, p: 0.7, g: 82.1, l: 0, nut: "ciqual:31008", tags: [], basique: true },
  { id: "cannelle", nom: "Cannelle moulue", rayon: "epicerie", u: "u", marque: "Kania", poids: 2, piece: "c. à café", pack: 20, cond: "flacon 40 g", prix: 0.89, src: "estime", kcal: 243, p: 4, g: 27.5, l: 1.2, nut: "ciqual:11025", tags: [], basique: true },

  // ── Produits utilisés surtout par les recettes importées ────────────────────
  { id: "tomate", nom: "Tomates rondes", rayon: "legumes", u: "g", pack: 1000, cond: "1 kg", prix: 1.89, src: "releve", date: "2026-03-19", kcal: 18, p: 0.5, g: 3.4, l: 0.3, nut: "ciqual:20276", tags: ["tomate"] },
  { id: "oignon_nouveau", nom: "Oignons nouveaux", rayon: "legumes", u: "g", pack: 125, cond: "botte, env. 125 g", prix: 0.99, src: "estime", kcal: 28, p: 1.1, g: 3.6, l: 0.3, nut: "ciqual:20323", tags: ["oignon"] },
  { id: "poireau", nom: "Poireaux", rayon: "legumes", u: "g", pack: 1000, cond: "botte 1 kg", prix: 1.99, src: "releve", date: "2026-11-11", kcal: 30, p: 1.5, g: 4.6, l: 0.3, nut: "ciqual:20039", tags: [] },
  { id: "concombre", nom: "Concombre", rayon: "legumes", u: "g", pack: 350, cond: "pièce, env. 350 g", prix: 0.99, src: "estime", kcal: 17, p: 0.7, g: 2.9, l: 0.1, nut: "ciqual:20019", tags: [] },
  { id: "celeri", nom: "Céleri branche", rayon: "legumes", u: "g", pack: 500, cond: "pied, env. 500 g", prix: 2.49, src: "releve", date: "2025-10-17", kcal: 15, p: 0.6, g: 2.4, l: 0.3, nut: "ciqual:20023", tags: [] },
  { id: "chou_blanc", nom: "Chou blanc", rayon: "legumes", u: "g", pack: 1000, cond: "pièce, env. 1 kg", prix: 1.99, src: "releve", date: "2026-01-30", kcal: 35, p: 1.4, g: 4.6, l: 0.6, nut: "ciqual:20116", tags: ["chou"] },
  { id: "gingembre", nom: "Gingembre frais", rayon: "legumes", u: "g", pack: 100, cond: "morceau, env. 100 g", prix: 0.6, src: "estime", kcal: 33, p: 1.1, g: 3.4, l: 1.1, nut: "ciqual:11074", tags: [] },
  { id: "citron_vert", nom: "Citrons verts", rayon: "legumes", u: "u", poids: 60, pack: 4, cond: "filet de 4", prix: 1.29, src: "estime", kcal: 39, p: 1.1, g: 3.1, l: 0.2, nut: "ciqual:13067", tags: [] },
  { id: "orange", nom: "Oranges", rayon: "legumes", u: "u", poids: 200, pack: 10, cond: "filet 2 kg", prix: 3.45, src: "releve", date: "2024-12-03", kcal: 42, p: 0.8, g: 8, l: 0.3, nut: "ciqual:13034", tags: [] },
  { id: "persil", nom: "Persil frais", rayon: "legumes", u: "g", pack: 25, cond: "bouquet 25 g", prix: 0.89, src: "estime", kcal: 43, p: 3, g: 4.1, l: 0.6, nut: "ciqual:11014", tags: [] },
  { id: "ciboulette", nom: "Ciboulette fraîche", rayon: "legumes", u: "g", pack: 25, cond: "bouquet 25 g", prix: 0.89, src: "estime", kcal: 30, p: 3, g: 2, l: 0.6, nut: "estime", tags: [] },
  { id: "menthe", nom: "Menthe fraîche", rayon: "legumes", u: "g", pack: 25, cond: "bouquet 25 g", prix: 0.89, src: "estime", kcal: 45, p: 3, g: 4, l: 0.7, nut: "estime", tags: [] },
  { id: "cuisse", nom: "Hauts de cuisse de poulet", rayon: "viande", u: "g", pack: 1000, cond: "barquette 1 kg", prix: 4.59, src: "releve", date: "2025-08-23", kcal: 192, p: 17.3, g: 0, l: 13.5, nut: "ciqual:36002", tags: ["viande"] },
  { id: "chipolata", nom: "Chipolatas", rayon: "viande", u: "u", marque: "L'étal du boucher", poids: 55, pack: 6, cond: "barquette 330 g, env. 6", prix: 2.31, src: "lidl", date: "2026-11-22", kcal: 253, p: 15.8, g: 1, l: 20.6, nut: "ciqual:30115", tags: ["viande", "porc"] },
  { id: "porc", nom: "Sauté de porc", rayon: "viande", u: "g", marque: "L'étal du boucher", pack: 600, cond: "barquette 600 g", prix: 5.39, src: "lidl", date: "2026-11-22", kcal: 178, p: 18.9, g: 0.4, l: 11.2, nut: "ciqual:28001", tags: ["viande", "porc"] },
  { id: "porc_hache", nom: "Haché au porc", rayon: "viande", u: "g", marque: "L'étal du boucher", pack: 220, cond: "barquette 220 g", prix: 1.99, src: "lidl", date: "2026-11-22", kcal: 258, p: 16.9, g: 0, l: 21.2, nut: "ciqual:30051", tags: ["viande", "porc"] },
  { id: "chorizo", nom: "Chorizo", rayon: "viande", u: "g", marque: "Saint Alby", pack: 250, cond: "pièce 250 g", prix: 1.79, src: "releve", date: "2025-01-31", kcal: 425, p: 23.5, g: 1.2, l: 36.1, nut: "ciqual:30315", tags: ["viande", "porc"] },
  { id: "boeuf_mijoter", nom: "Bœuf à mijoter", rayon: "viande", u: "g", pack: 600, cond: "barquette 600 g", prix: 8.99, src: "estime", kcal: 164, p: 24, g: 0, l: 7.5, nut: "ciqual:6231", tags: ["viande", "boeuf"] },
  { id: "creme_entiere", nom: "Crème entière liquide", rayon: "frais", u: "ml", marque: "Envia", pack: 600, cond: "lot de 3 briques de 20 cl", prix: 2.6, src: "lidl", date: "2026-11-22", kcal: 293, p: 2.2, g: 3.7, l: 30, nut: "ciqual:19417", tags: ["lait"] },
  { id: "creme_fraiche", nom: "Crème fraîche entière", rayon: "frais", u: "g", marque: "Yoplait", pack: 190, cond: "pot 190 g", prix: 0.89, src: "releve", date: "2025-02-03", kcal: 285, p: 2.3, g: 1.4, l: 29.9, nut: "ciqual:19410", tags: ["lait"] },
  { id: "fromage_frais", nom: "Fromage frais à tartiner", rayon: "frais", u: "g", pack: 200, cond: "barquette 200 g", prix: 1.29, src: "estime", kcal: 225, p: 6.3, g: 3.5, l: 20.5, nut: "estime", tags: ["lait"] },
  { id: "mascarpone", nom: "Mascarpone", rayon: "frais", u: "g", marque: "Milbona", pack: 250, cond: "pot 250 g", prix: 1.69, src: "releve", date: "2026-02-24", kcal: 369, p: 6, g: 3.1, l: 37, nut: "ciqual:19584", tags: ["lait"] },
  { id: "cheddar", nom: "Cheddar", rayon: "frais", u: "g", marque: "Milbona", pack: 200, cond: "bloc 200 g", prix: 2.59, src: "lidl", date: "2026-11-22", kcal: 399, p: 24.7, g: 1.2, l: 32.6, nut: "ciqual:12726", tags: ["lait", "presure"] },
  { id: "feuilletee", nom: "Pâte feuilletée", rayon: "frais", u: "g", marque: "Toque du Chef", pack: 230, cond: "rouleau 230 g", prix: 0.52, src: "lidl", date: "2026-11-22", kcal: 385, p: 6.3, g: 41, l: 21.4, nut: "ciqual:23420", tags: ["gluten", "lait"] },
  { id: "farine", nom: "Farine de blé", rayon: "epicerie", u: "g", marque: "Navarre", pack: 1000, cond: "paquet 1 kg", prix: 0.85, src: "releve", date: "2026-07-11", kcal: 350, p: 9.9, g: 73.7, l: 1, nut: "ciqual:9436", tags: ["gluten"] },
  { id: "maizena", nom: "Fécule de maïs", rayon: "epicerie", u: "g", marque: "Maizena", pack: 400, cond: "boîte 400 g", prix: 1.38, src: "releve", date: "2024-12-03", kcal: 365, p: 0.3, g: 90.4, l: 0.1, nut: "ciqual:9510", tags: [] },
  { id: "concentre", nom: "Double concentré de tomates", rayon: "epicerie", u: "g", marque: "Baresa", pack: 440, cond: "boîte 425 ml", prix: 0.9, src: "lidl", date: "2026-11-22", kcal: 100, p: 3.8, g: 19.3, l: 0.5, nut: "ciqual:20268", tags: ["tomate"] },
  { id: "couscous", nom: "Couscous grains fins", rayon: "epicerie", u: "g", marque: "Golden Sun", pack: 1000, cond: "paquet 1 kg", prix: 2.15, src: "lidl", date: "2026-11-22", kcal: 350, p: 13, g: 69.8, l: 1.3, nut: "ciqual:9610", tags: ["gluten"] },
  { id: "haricots_verts", nom: "Haricots verts très fins", rayon: "epicerie", u: "g", marque: "Freshona", pack: 220, cond: "boîte 440 g (env. 220 g égouttés)", prix: 1.01, src: "releve", date: "2026-09-18", kcal: 29, p: 2, g: 3, l: 0.2, nut: "ciqual:20030", tags: [] },
  { id: "haricots_blancs", nom: "Haricots blancs", rayon: "epicerie", u: "g", pack: 250, cond: "boîte (env. 250 g égouttés)", prix: 0.79, src: "estime", kcal: 86, p: 5.9, g: 10.9, l: 0.5, nut: "ciqual:20511", tags: ["haricots"] },
  { id: "olives", nom: "Olives noires", rayon: "epicerie", u: "g", marque: "Baresa", pack: 170, cond: "bocal 370 ml (env. 170 g égouttés)", prix: 1, src: "lidl", date: "2026-11-22", kcal: 173, p: 1.4, g: 0.1, l: 17.2, nut: "ciqual:13032", tags: [] },
  { id: "raisins", nom: "Raisins secs", rayon: "epicerie", u: "g", pack: 250, cond: "sachet 250 g", prix: 1.99, src: "estime", kcal: 322, p: 3, g: 73.2, l: 0.9, nut: "ciqual:13046", tags: [] },
  { id: "amandes", nom: "Amandes décortiquées", rayon: "epicerie", u: "g", marque: "Alesto", pack: 200, cond: "sachet 200 g", prix: 2.79, src: "releve", date: "2026-01-30", kcal: 615, p: 22.6, g: 9.5, l: 51.3, nut: "ciqual:15000", tags: ["coque"] },
  { id: "noix", nom: "Cerneaux de noix", rayon: "epicerie", u: "g", pack: 125, cond: "sachet 125 g", prix: 2.29, src: "estime", kcal: 709, p: 15.7, g: 6.9, l: 67.3, nut: "ciqual:15005", tags: ["coque"] },
  { id: "cajou", nom: "Noix de cajou", rayon: "epicerie", u: "g", marque: "Alesto", pack: 150, cond: "sachet 150 g", prix: 1.75, src: "lidl", date: "2026-11-22", kcal: 630, p: 20.5, g: 23.5, l: 49, nut: "ciqual:15055", tags: ["coque"] },
  { id: "cacahuetes", nom: "Cacahuètes", rayon: "epicerie", u: "g", pack: 500, cond: "sachet 500 g", prix: 1.38, src: "lidl", date: "2026-11-22", kcal: 620, p: 25, g: 14, l: 51, nut: "estime", tags: ["arachide"] },
  { id: "beurre_cacahuete", nom: "Beurre de cacahuètes", rayon: "epicerie", u: "g", marque: "McEnnedy", pack: 454, cond: "pot 454 g", prix: 2.69, src: "releve", date: "2025-11-22", kcal: 643, p: 25.4, g: 17.3, l: 51.4, nut: "ciqual:15202", tags: ["arachide"] },
  { id: "chocolat", nom: "Chocolat noir dessert", rayon: "epicerie", u: "g", marque: "Fin Carré", pack: 200, cond: "tablette 200 g", prix: 2.09, src: "releve", date: "2026-12-05", kcal: 546, p: 6.4, g: 51.4, l: 33.1, nut: "ciqual:31085", tags: ["lait", "coque"] },
  { id: "ketchup", nom: "Ketchup", rayon: "epicerie", u: "g", marque: "Kania", pack: 560, cond: "flacon 500 ml", prix: 1.55, src: "lidl", date: "2026-11-22", kcal: 108, p: 1.2, g: 23.7, l: 0.2, nut: "ciqual:11008", tags: ["tomate"] },
  // Basiques de placard, suite
  { id: "sucre", nom: "Sucre en poudre", rayon: "epicerie", u: "g", marque: "Navarre", pack: 1000, cond: "paquet 1 kg", prix: 0.77, src: "lidl", date: "2026-11-22", kcal: 399, p: 0, g: 99.7, l: 0, nut: "ciqual:31016", tags: [], basique: true },
  { id: "tournesol", nom: "Huile de tournesol", rayon: "epicerie", u: "u", marque: "Vita d'Or", poids: 9, piece: "c. à soupe", pack: 101, cond: "bouteille 1 L", prix: 1.65, src: "releve", date: "2025-11-22", kcal: 900, p: 0.3, g: 0, l: 100, nut: "ciqual:17440", tags: [], basique: true },
  { id: "vinaigre", nom: "Vinaigre de vin", rayon: "epicerie", u: "u", marque: "Kania", poids: 15, piece: "c. à soupe", pack: 50, cond: "bouteille 75 cl", prix: 0.95, src: "lidl", date: "2026-11-22", kcal: 23, p: 0, g: 1, l: 0.1, nut: "ciqual:11018", tags: [], basique: true },
  { id: "levure", nom: "Levure chimique", rayon: "epicerie", u: "u", poids: 4, piece: "c. à café", pack: 22, cond: "lot de sachets, 90 g", prix: 0.26, src: "releve", date: "2026-04-28", kcal: 108, p: 0.1, g: 26.9, l: 0, nut: "ciqual:11046", tags: [], basique: true },
  { id: "levure_boulanger", nom: "Levure de boulanger", rayon: "epicerie", u: "u", poids: 3, piece: "c. à café", pack: 14, cond: "lot de sachets, env. 42 g", prix: 0.99, src: "estime", kcal: 341, p: 42.7, g: 14.3, l: 6.6, nut: "ciqual:11045", tags: [], basique: true },
  { id: "bouillon", nom: "Bouillon cube de légumes", rayon: "epicerie", u: "u", marque: "Kania", poids: 10, piece: "cube", pack: 12, cond: "boîte 120 g", prix: 0.55, src: "lidl", date: "2026-11-22", kcal: 287, p: 9.7, g: 26, l: 16, nut: "ciqual:11041", tags: ["gluten"], basique: true },
  { id: "bouillon_viande", nom: "Bouillon cube de volaille ou bœuf", rayon: "epicerie", u: "u", marque: "Kania", poids: 10, piece: "cube", pack: 12, cond: "boîte 120 g", prix: 0.55, src: "lidl", date: "2026-11-22", kcal: 193, p: 13, g: 17, l: 8, nut: "ciqual:11174", tags: ["viande", "boeuf", "gluten"], basique: true },
  { id: "nuoc_mam", nom: "Sauce nuoc-mâm", rayon: "epicerie", u: "u", poids: 15, piece: "c. à soupe", pack: 13, cond: "flacon 200 ml", prix: 1.89, src: "estime", kcal: 81, p: 9.3, g: 10.9, l: 0, nut: "ciqual:11194", tags: ["poisson"], basique: true },
  { id: "worcester", nom: "Sauce Worcestershire", rayon: "epicerie", u: "u", poids: 5, piece: "c. à café", pack: 28, cond: "flacon 140 ml", prix: 1.89, src: "estime", kcal: 90, p: 1, g: 20, l: 0, nut: "estime", tags: ["poisson", "gluten"], basique: true },
  { id: "huile_sesame", nom: "Huile de sésame", rayon: "epicerie", u: "u", poids: 9, piece: "c. à soupe", pack: 25, cond: "flacon 250 ml", prix: 2.49, src: "estime", kcal: 900, p: 0, g: 0, l: 100, nut: "ciqual:17400", tags: ["sesame"], basique: true },
  { id: "sesame", nom: "Graines de sésame", rayon: "epicerie", u: "u", poids: 9, piece: "c. à soupe", pack: 14, cond: "sachet 125 g", prix: 1.29, src: "estime", kcal: 606, p: 20.9, g: 12.8, l: 49.7, nut: "ciqual:15010", tags: ["sesame"], basique: true },
  { id: "vanille", nom: "Arôme vanille", rayon: "epicerie", u: "u", poids: 4, piece: "c. à café", pack: 10, cond: "flacon 40 ml", prix: 1.29, src: "estime", kcal: 50, p: 0, g: 12, l: 0, nut: "estime", tags: [], basique: true },
  { id: "cumin", nom: "Cumin moulu", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 18, cond: "flacon 36 g", prix: 0.89, src: "estime", kcal: 427, p: 17.8, g: 33.7, l: 22.3, nut: "ciqual:11042", tags: [], basique: true },
  { id: "curcuma", nom: "Curcuma moulu", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 18, cond: "flacon 36 g", prix: 0.89, src: "estime", kcal: 291, p: 9.7, g: 44.4, l: 3.3, nut: "ciqual:11089", tags: [], basique: true },
  { id: "coriandre_moulue", nom: "Coriandre moulue", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 15, cond: "flacon 30 g", prix: 0.89, src: "estime", kcal: 330, p: 12.4, g: 13, l: 17.8, nut: "estime", tags: ["coriandre"], basique: true },
  { id: "gingembre_moulu", nom: "Gingembre moulu", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 17, cond: "flacon 34 g", prix: 0.89, src: "estime", kcal: 335, p: 9, g: 58.3, l: 4.2, nut: "ciqual:11006", tags: [], basique: true },
  { id: "quatre_epices", nom: "Quatre-épices", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 17, cond: "flacon 34 g", prix: 0.89, src: "estime", kcal: 350, p: 6, g: 40, l: 15, nut: "estime", tags: [], basique: true },
  { id: "muscade", nom: "Noix de muscade", rayon: "epicerie", u: "u", poids: 2, piece: "c. à café", pack: 17, cond: "flacon 34 g", prix: 0.89, src: "estime", kcal: 506, p: 6.9, g: 27.4, l: 36.3, nut: "ciqual:11048", tags: [], basique: true },
  { id: "laurier", nom: "Laurier", rayon: "epicerie", u: "u", poids: 0.2, piece: "feuille", pack: 40, cond: "sachet 8 g", prix: 0.89, src: "estime", kcal: 300, p: 7.6, g: 48, l: 8.4, nut: "estime", tags: [], basique: true },
  { id: "basilic", nom: "Basilic séché", rayon: "epicerie", u: "u", marque: "Kania", poids: 1, piece: "c. à café", pack: 15, cond: "flacon 15 g", prix: 0.45, src: "lidl", date: "2026-11-22", kcal: 250, p: 23, g: 10, l: 4, nut: "estime", tags: [], basique: true },
  { id: "petits_pois", nom: "Petits pois", rayon: "surgeles", u: "g", pack: 1000, cond: "sachet 1 kg", prix: 1.79, src: "estime", kcal: 66, p: 5.2, g: 8, l: 0.3, nut: "ciqual:20124", tags: [] },
  { id: "epinards", nom: "Épinards", rayon: "surgeles", u: "g", pack: 1000, cond: "sachet 1 kg", prix: 1.79, src: "estime", kcal: 20, p: 3.2, g: 0.3, l: 0.1, nut: "ciqual:20027", tags: [] },
  { id: "fruits_rouges", nom: "Fruits rouges", rayon: "surgeles", u: "g", pack: 500, cond: "sachet 500 g", prix: 2.99, src: "estime", kcal: 48, p: 1.2, g: 5.8, l: 0.8, nut: "ciqual:13015", tags: [] },
];

const RECETTES = [
  // ── Petits-déjeuners (repas: "matin") ─────────────────────────────────────
  { id: "bowl-skyr", repas: "matin", nom: "Bowl skyr, banane & flocons d'avoine", photo: "1728078465803-ffe80c87b1e6", temps: 5, tags: ["healthy", "rapide", "proteine"], equip: [],
    ing: [["skyr", 200], ["banane", 1], ["avoine", 40], ["miel", 1]],
    etapes: ["Verse le skyr dans un bol.", "Ajoute la banane en rondelles et les flocons d'avoine.", "Termine par le miel. Attends 5 min si tu préfères les flocons moelleux."] },
  { id: "tartines-brouilles", repas: "matin", nom: "Tartines de pain complet, beurre & œufs brouillés", photo: "1733105666420-729679827ba1", temps: 10, tags: ["rapide", "proteine", "famille"], equip: [["plaque"]],
    ing: [["pain_complet", 2], ["oeuf", 2], ["beurre", 10], ["lait", 20]],
    etapes: ["Fais griller le pain et tartine-le avec la moitié du beurre.", "Bats les œufs avec le lait, sale et poivre.", "Fais fondre le reste du beurre à feu doux et cuis les œufs 3 min en remuant sans arrêt.", "Retire-les encore crémeux et pose-les sur les tartines."] },
  { id: "porridge-pomme", repas: "matin", nom: "Porridge protéiné pomme-cannelle", photo: "1559329607-43c470fd9aac", temps: 10, tags: ["healthy", "rapide", "proteine"], equip: [["plaque"]],
    ing: [["avoine", 50], ["lait", 200], ["skyr", 100], ["pomme", 1], ["cannelle", 0.5], ["miel", 1]],
    etapes: ["Coupe la pomme en petits dés et fais-la dorer 3 min à sec avec la cannelle.", "Dans une casserole, chauffe le lait et les flocons 5 min à feu doux en remuant.", "Hors du feu, incorpore le skyr : il ne doit pas bouillir.", "Ajoute la pomme et le miel."] },
  { id: "pancakes-banane", repas: "matin", nom: "Pancakes express à la banane", photo: "1528207776546-365bb710ee93", temps: 15, tags: ["gourmand", "famille", "rapide"], equip: [["plaque"]],
    ing: [["banane", 1], ["oeuf", 1], ["avoine", 40], ["skyr", 100], ["beurre", 5], ["miel", 1]],
    etapes: ["Écrase la banane, puis mélange-la avec l'œuf et les flocons d'avoine. Laisse reposer 5 min.", "Fais fondre le beurre dans une poêle à feu moyen.", "Verse des petites louches de pâte, cuis 2 min par face.", "Sers avec le skyr et le miel."] },
  { id: "tartine-avocat-mollet", repas: "matin", nom: "Tartine avocat & œuf mollet", photo: "1541519227354-08fa5d50c44d", temps: 12, tags: ["healthy", "rapide"], equip: [["plaque"]],
    ing: [["pain_complet", 2], ["avocat", 0.5], ["oeuf", 1], ["citron", 0.25]],
    etapes: ["Plonge l'œuf 6 min 30 dans l'eau bouillante, puis passe-le sous l'eau froide et écale-le.", "Fais griller le pain.", "Tranche ou écrase l'avocat, arrose-le de citron, sale et poivre.", "Garnis les tartines et ajoute l'œuf coupé en deux."] },
  { id: "pain-perdu", repas: "matin", nom: "Pain perdu à la banane", photo: "1484723091739-30a097e8f929", temps: 12, tags: ["gourmand", "famille", "rapide"], equip: [["plaque"]],
    ing: [["pain_mie", 3], ["oeuf", 1], ["lait", 80], ["banane", 0.5], ["beurre", 5], ["miel", 1]],
    etapes: ["Bats l'œuf avec le lait dans une assiette creuse.", "Trempe les tranches de pain 20 s de chaque côté.", "Dore-les 2 min par face dans le beurre, à feu moyen.", "Ajoute la banane en rondelles et le miel."] },
  { id: "tartines-confiture", repas: "matin", nom: "Tartines beurre-confiture & fromage blanc", photo: "1468577760773-139c2f1c335f", temps: 5, tags: ["rapide", "famille"], equip: [],
    ing: [["baguette", 80], ["beurre", 10], ["confiture", 30], ["fromage_blanc", 150], ["pomme", 1]],
    etapes: ["Coupe la baguette en deux et tartine-la de beurre.", "Étale la confiture.", "Sers avec le fromage blanc et la pomme en quartiers."] },
  { id: "smoothie-banane", repas: "matin", nom: "Smoothie banane, avoine & lait", photo: "1685967836529-b0e8d6938227", temps: 5, tags: ["rapide", "healthy"], equip: [],
    ing: [["banane", 1], ["lait", 200], ["skyr", 60], ["avoine", 35], ["miel", 1]],
    etapes: ["Mets la banane, le lait, le skyr et les flocons dans un mixeur.", "Mixe 1 min jusqu'à obtenir une texture lisse. Sans mixeur, écrase la banane à la fourchette et mélange dans un bol.", "Ajoute le miel et bois-le tout de suite."] },
  { id: "omelette-jambon", repas: "matin", nom: "Omelette jambon & emmental, tartine grillée", photo: "1766146431872-a4472ccd3889", temps: 12, tags: ["proteine", "gourmand", "rapide"], equip: [["plaque"]],
    ing: [["oeuf", 2], ["jambon", 1], ["emmental", 15], ["pain_complet", 1], ["salade", 20], ["beurre", 5]],
    etapes: ["Bats les œufs, poivre. Coupe le jambon en lanières.", "Fais fondre le beurre et verse les œufs. Cuis 3 min à feu moyen.", "Ajoute le jambon et l'emmental, replie l'omelette et laisse fondre 1 min.", "Sers avec le pain grillé et la salade."] },
  { id: "fruits-cannelle", repas: "matin", nom: "Salade pomme-banane à la cannelle", photo: "1619317179722-0b33e6eefe16", temps: 5, tags: ["healthy", "rapide"], equip: [],
    ing: [["pomme", 1], ["banane", 1], ["citron", 0.5], ["cannelle", 0.5], ["miel", 2]],
    etapes: ["Coupe la pomme et la banane en dés.", "Arrose-les de citron pour qu'elles ne noircissent pas.", "Ajoute le miel et la cannelle, mélange et sers frais."] },
  { id: "riz-coco-banane", repas: "matin", nom: "Riz au lait de coco & banane", photo: "1592503469196-3a7880cc2d05", temps: 25, tags: ["gourmand", "monde", "healthy"], equip: [["plaque"]],
    ing: [["riz", 45], ["coco", 100], ["banane", 0.5], ["miel", 1], ["cannelle", 0.25]],
    etapes: ["Rince le riz et mets-le dans une casserole avec le lait de coco et 15 cl d'eau par personne.", "Cuis 20 min à feu doux en remuant de temps en temps.", "Ajoute le miel et la cannelle, puis la banane en rondelles.", "Se garde 2 jours au frigo : tu peux le préparer la veille."] },
  { id: "porridge-coco", repas: "matin", nom: "Porridge coco, banane & cannelle", photo: "1745076099429-aed9e300cbfc", temps: 10, tags: ["healthy", "rapide", "gourmand"], equip: [["plaque"]],
    ing: [["avoine", 50], ["coco", 70], ["banane", 1], ["cannelle", 0.5], ["miel", 1]],
    etapes: ["Chauffe le lait de coco avec 15 cl d'eau par personne.", "Ajoute les flocons et cuis 5 min à feu doux en remuant.", "Coupe la banane en deux et dore-la 2 min par face à la poêle.", "Pose-la sur le porridge avec la cannelle et le miel."] },
  { id: "oeuf-tomate-toast", repas: "matin", nom: "Toasts, œuf au plat & tomates poêlées", photo: "1533089860892-a7c6f0a88666", temps: 10, tags: ["rapide", "famille"], equip: [["plaque"]],
    ing: [["pain_mie", 2], ["oeuf", 2], ["tomate_cerise", 80], ["beurre", 8]],
    etapes: ["Fais griller le pain.", "Coupe les tomates en deux et poêle-les 3 min dans la moitié du beurre.", "Pousse-les sur le côté et cuis les œufs au plat 3 min dans le reste du beurre.", "Pose les œufs sur les toasts et sers avec les tomates."] },
  { id: "brouilles-herbes", repas: "matin", nom: "Œufs brouillés aux herbes & fruit", photo: "1687630433865-f86f07be989a", temps: 10, tags: ["rapide", "proteine", "healthy"], equip: [["plaque"]],
    ing: [["oeuf", 3], ["huile", 0.5], ["herbes", 0.5], ["pomme", 1]],
    etapes: ["Bats les œufs avec les herbes, sale et poivre.", "Chauffe l'huile à feu doux et cuis les œufs 3 min en remuant sans arrêt.", "Retire-les quand ils sont encore crémeux.", "Sers avec la pomme en quartiers."] },

  // ── Les 4 recettes vedettes ───────────────────────────────────────────────
  { id: "wrap-buffalo", nom: "Wrap croustillant au poulet Buffalo", photo: "1626700051175-6818013e1d4f", temps: 25, tags: ["gourmand", "rapide", "proteine"], equip: [["airfryer", "four", "plaque"]],
    ing: [["poulet", 130], ["wrap", 1], ["chapelure", 20], ["yaourt_grec", 40], ["salade", 40], ["beurre", 8], ["paprika", 1], ["piment", 0.5], ["ail_poudre", 0.5]],
    etapes: ["Coupe le poulet en lanières, sale, puis enrobe-les de la moitié du yaourt et de la chapelure.", "Dore-les 10 min à la poêle en les retournant, ou 18 min au four à 210 °C.", "Fais fondre le beurre avec le paprika, le piment et l'ail en poudre : c'est ta sauce Buffalo. Roules-y le poulet.", "Garnis le wrap de salade, du reste de yaourt et du poulet, puis roule-le en le serrant bien."],
    af: "Poulet pané 10 min à 200 °C, en le retournant à mi-cuisson. Une fois roulé, repasse le wrap 2 min pour le rendre croustillant." },
  { id: "burger-poisson", nom: "Burger de poisson pané croustillant & frites", photo: "1521305916504-4a1121188589", temps: 25, tags: ["gourmand", "famille", "rapide"], equip: [["airfryer", "four"]],
    ing: [["poisson_pane", 1], ["pain_burger", 1], ["frites", 180], ["tartare", 20], ["salade", 25], ["citron", 0.25]],
    etapes: ["Préchauffe le four à 210 °C.", "Enfourne les frites pour 22 min. Ajoute le poisson pané après 7 min et retourne le tout une fois.", "Toaste les pains 2 min en fin de cuisson.", "Tartine de sauce tartare, ajoute la salade et le poisson, puis un filet de citron. Sers avec les frites."],
    af: "Frites 15 min à 200 °C en secouant le panier, puis poisson pané 10 min à 190 °C. Remets les frites 1 min pour les réchauffer." },
  { id: "lanieres-yaourt", nom: "Lanières de poulet croustillantes & sauce yaourt", photo: "1562967914-608f82629710", temps: 25, tags: ["proteine", "gourmand", "famille"], equip: [["airfryer", "four", "plaque"]],
    ing: [["laniere_poulet", 150], ["chapelure", 30], ["oeuf", 0.5], ["sauce_yaourt", 30], ["pdt", 250], ["salade", 40], ["paprika", 1], ["huile", 0.5]],
    etapes: ["Coupe les pommes de terre en petits cubes et fais-les cuire 20 min avec l'huile, à la poêle ou au four à 210 °C.", "Mélange la chapelure et le paprika. Passe le poulet dans l'œuf battu, puis dans la chapelure.", "Cuis le poulet 10 min à la poêle, ou 15 min au four, jusqu'à ce qu'il soit bien doré.", "Sers avec la salade et la sauce yaourt à part."],
    af: "Pommes de terre 18 min à 200 °C, puis lanières 10 min à 200 °C sans les superposer. Retourne-les à mi-cuisson." },
  { id: "wraps-oeufs", nom: "Wraps crémeux aux œufs brouillés épicés", photo: "1615870216519-2f9fa575fa5c", temps: 12, tags: ["rapide", "gourmand", "monde"], equip: [["plaque"]],
    ing: [["oeuf", 2], ["wrap", 1], ["creme", 20], ["emmental", 20], ["tomate_cerise", 50], ["piment", 0.5], ["paprika", 0.5]],
    etapes: ["Bats les œufs avec la crème, le piment, le paprika et une pincée de sel.", "Cuis à feu doux en remuant sans arrêt. Retire du feu quand c'est encore crémeux.", "Réchauffe les wraps 30 s de chaque côté dans une poêle sèche.", "Garnis d'œufs, d'emmental et de tomates coupées en deux, puis replie."] },

  // ── Pâtes & nouilles ──────────────────────────────────────────────────────
  { id: "penne-arrabbiata", nom: "Penne à l'arrabbiata", photo: "1621996346565-e3dbc646d9a9", temps: 20, tags: ["rapide", "famille", "monde"], equip: [["plaque"]],
    ing: [["pates", 110], ["pulpe", 200], ["ail", 1], ["oignon", 0.5], ["emmental", 20], ["huile", 1], ["piment", 0.5]],
    etapes: ["Fais revenir l'oignon et l'ail émincés dans l'huile 4 min, ajoute le piment.", "Verse la pulpe de tomate et laisse mijoter 12 min.", "Cuis les pâtes al dente et garde un peu d'eau de cuisson.", "Mélange pâtes et sauce avec un filet d'eau de cuisson, puis parsème d'emmental."] },
  { id: "carbonara", nom: "Spaghetti aux lardons, œuf & parmesan", photo: "1612874742237-6526221588e3", temps: 18, tags: ["gourmand", "rapide", "famille"], equip: [["plaque"]],
    ing: [["spaghetti", 110], ["lardons", 60], ["oeuf", 1], ["parmesan", 20]],
    etapes: ["Fais dorer les lardons à sec 6 min.", "Bats les œufs avec le parmesan râpé et beaucoup de poivre.", "Cuis les spaghetti al dente et garde une petite louche d'eau.", "Hors du feu, mélange pâtes, lardons, œufs et eau de cuisson jusqu'à obtenir une sauce crémeuse."] },
  { id: "bolognaise", nom: "Spaghetti bolognaise", photo: "1614777986387-015c2a89b696", temps: 35, tags: ["famille", "gourmand", "proteine"], equip: [["plaque"]],
    ing: [["spaghetti", 100], ["boeuf", 115], ["pulpe", 200], ["oignon", 0.5], ["carotte", 50], ["ail", 1], ["huile", 0.5], ["herbes", 1]],
    etapes: ["Hache finement l'oignon, la carotte et l'ail. Fais-les suer 5 min dans l'huile.", "Ajoute le bœuf et saisis-le en l'émiettant.", "Verse la pulpe et les herbes, laisse mijoter 20 min à feu doux.", "Sers sur les spaghetti cuits al dente."] },
  { id: "fusilli-thon", nom: "Fusilli au thon & à la tomate", photo: "1608897013039-887f21d8c804", temps: 18, tags: ["rapide", "proteine", "famille"], equip: [["plaque"]],
    ing: [["pates", 100], ["thon", 110], ["pulpe", 150], ["oignon", 0.5], ["huile", 0.5], ["herbes", 1]],
    etapes: ["Fais revenir l'oignon émincé dans l'huile 4 min.", "Ajoute la pulpe et les herbes, laisse réduire 10 min.", "Cuis les pâtes et égoutte le thon.", "Mélange le tout et réchauffe 1 min."] },
  { id: "pates-poulet-champignons", nom: "Pâtes crémeuses poulet & champignons", photo: "1551183053-bf91a1d81141", temps: 25, tags: ["gourmand", "proteine", "famille"], equip: [["plaque"]],
    ing: [["pates", 100], ["poulet", 130], ["champignon", 100], ["creme", 60], ["ail", 1], ["huile", 0.5], ["moutarde", 1]],
    etapes: ["Dore le poulet en morceaux 6 min dans l'huile, puis réserve-le.", "Fais sauter les champignons et l'ail jusqu'à évaporation de l'eau.", "Ajoute la crème et la moutarde, remets le poulet et laisse frémir 3 min.", "Mélange avec les pâtes cuites al dente."] },
  { id: "pates-avocat", nom: "Pâtes à la crème d'avocat & tomates cerises", photo: "1473093295043-cdd812d0e601", temps: 15, tags: ["rapide", "healthy"], equip: [["plaque"]],
    ing: [["pates", 100], ["avocat", 0.5], ["tomate_cerise", 80], ["citron", 0.5], ["ail", 0.5], ["huile", 0.5]],
    etapes: ["Cuis les pâtes et garde un peu d'eau de cuisson.", "Mixe ou écrase l'avocat avec le citron, l'ail et l'huile.", "Détends la crème avec 2 cuillères d'eau de cuisson.", "Enrobe les pâtes et ajoute les tomates coupées en deux."] },
  { id: "pates-brocoli", nom: "Pâtes crémeuses poulet & brocoli", photo: "1608219992759-8d74ed8d76eb", temps: 22, tags: ["proteine", "famille"], equip: [["plaque"]],
    ing: [["pates", 90], ["poulet", 120], ["brocoli", 125], ["creme", 60], ["emmental", 20], ["ail", 1]],
    etapes: ["Cuis les pâtes et ajoute le brocoli en petits bouquets 5 min avant la fin.", "Pendant ce temps, dore le poulet en dés 7 min à la poêle avec l'ail.", "Ajoute la crème et l'emmental, laisse fondre à feu doux.", "Mélange avec les pâtes et le brocoli, puis poivre."] },
  { id: "spaghetti-crevettes", nom: "Spaghetti aux crevettes, ail & piment", photo: "1563379926898-05f4575a45d8", temps: 18, tags: ["rapide", "monde", "proteine"], equip: [["plaque"]],
    ing: [["spaghetti", 100], ["crevettes", 125], ["tomate_cerise", 80], ["ail", 2], ["huile", 1], ["piment", 0.5], ["citron", 0.25]],
    etapes: ["Cuis les spaghetti al dente.", "Fais revenir l'ail et le piment 1 min dans l'huile.", "Ajoute les crevettes et les tomates, saisis 4 min à feu vif.", "Mélange avec les pâtes et termine par un trait de citron."] },
  { id: "nouilles-oeuf", nom: "Bol de nouilles soja, carotte & œuf mollet", photo: "1569718212165-3a8278d5f624", temps: 15, tags: ["rapide", "monde"], equip: [["plaque"]],
    ing: [["nouilles", 85], ["oeuf", 2], ["carotte", 80], ["ail", 1], ["soja", 2], ["huile", 0.5]],
    etapes: ["Cuis les œufs 6 min 30 dans l'eau bouillante, puis passe-les sous l'eau froide.", "Plonge les nouilles 4 min dans l'eau bouillante.", "Fais sauter la carotte en fins bâtonnets et l'ail 4 min, déglace à la sauce soja.", "Assemble les nouilles, la carotte et les œufs coupés en deux."] },
  { id: "saumon-nouilles", nom: "Saumon laqué au soja & nouilles", photo: "1519708227418-c8fd9a32b7a2", temps: 20, tags: ["proteine", "monde", "healthy"], equip: [["plaque"]],
    ing: [["saumon", 125], ["nouilles", 80], ["courgette", 120], ["soja", 2], ["ail", 1], ["citron", 0.25]],
    etapes: ["Décongèle le saumon au frigo depuis la veille, puis fais-le mariner 5 min dans la moitié de la sauce soja et l'ail.", "Cuis-le 4 min côté peau, puis 3 min de l'autre côté.", "Fais sauter la courgette en rubans 3 min, ajoute les nouilles cuites et le reste de soja.", "Pose le saumon dessus avec un quartier de citron."],
    af: "Saumon mariné 9 min à 190 °C, sans le retourner." },

  // ── Riz, currys & plats mijotés ───────────────────────────────────────────
  { id: "curry-pois-chiches", nom: "Curry de pois chiches au lait de coco", photo: "1585937421612-70a008356fbe", temps: 25, tags: ["monde", "healthy", "famille"], equip: [["plaque", "mijoteuse"]],
    ing: [["pois_chiches", 130], ["riz", 75], ["pulpe", 130], ["coco", 80], ["oignon", 0.5], ["ail", 1], ["curry", 1.5]],
    etapes: ["Fais revenir l'oignon, l'ail et le curry 4 min avec un fond d'eau ou d'huile.", "Ajoute la pulpe, le lait de coco et les pois chiches égouttés.", "Laisse mijoter 15 min. À la mijoteuse : tout ensemble, 4 h en position basse.", "Sers avec le riz basmati."] },
  { id: "poulet-curry", nom: "Poulet au curry & riz basmati", photo: "1565557623262-b51c2513a641", temps: 30, tags: ["monde", "gourmand", "proteine", "famille"], equip: [["plaque", "mijoteuse"]],
    ing: [["poulet", 150], ["riz", 75], ["pulpe", 100], ["coco", 80], ["oignon", 0.5], ["ail", 1], ["curry", 2]],
    etapes: ["Coupe le poulet en cubes et saisis-le 5 min avec l'oignon et l'ail.", "Ajoute le curry et mélange 1 min.", "Verse la pulpe et le lait de coco, laisse mijoter 15 min. À la mijoteuse : 4 h en position basse.", "Sers bien chaud avec le riz."] },
  { id: "colin-coco", nom: "Colin sauce curry coco & citron", photo: "1574484284002-952d92456975", temps: 25, tags: ["healthy", "monde", "proteine"], equip: [["plaque"]],
    ing: [["colin", 200], ["riz", 75], ["coco", 80], ["pulpe", 60], ["citron", 0.5], ["curry", 1.5], ["ail", 1]],
    etapes: ["Décongèle le colin au frigo depuis la veille. Fais chauffer le lait de coco, la pulpe, le curry et l'ail 5 min.", "Dépose les pavés de colin dans la sauce, couvre et cuis 10 min à feu doux.", "Pendant ce temps, cuis le riz.", "Ajoute le citron en rondelles et sers."] },
  { id: "riz-saute", nom: "Riz sauté à l'œuf & aux petits légumes", photo: "1603133872878-684f208fb84b", temps: 18, tags: ["rapide", "monde", "famille"], equip: [["plaque"]],
    ing: [["riz", 85], ["oeuf", 2], ["carotte", 80], ["mais", 50], ["oignon", 0.5], ["soja", 1.5], ["huile", 0.5]],
    etapes: ["Cuis le riz, puis étale-le pour qu'il refroidisse un peu.", "Fais sauter l'oignon et la carotte en petits dés 5 min dans l'huile.", "Pousse les légumes sur le côté, brouille les œufs, puis ajoute le riz et le maïs.", "Verse la sauce soja et saisis 2 min à feu vif."] },
  { id: "chili", nom: "Chili con carne express", photo: "1596797038530-2c107229654b", temps: 35, tags: ["monde", "famille", "proteine", "gourmand"], equip: [["plaque", "mijoteuse"]],
    ing: [["boeuf", 115], ["haricots", 125], ["pulpe", 200], ["riz", 60], ["oignon", 0.5], ["ail", 1], ["paprika", 1], ["piment", 0.5]],
    etapes: ["Saisis le bœuf avec l'oignon et l'ail 6 min.", "Ajoute les épices, la pulpe et les haricots rincés.", "Laisse mijoter 20 min à couvert. À la mijoteuse : 5 h en position basse.", "Sers avec le riz."] },
  { id: "riz-mexicain", nom: "Riz rouge au bœuf, maïs & poivron", photo: "1645177628172-a94c1f96e6db", temps: 28, tags: ["monde", "proteine", "famille"], equip: [["plaque"]],
    ing: [["riz", 75], ["boeuf", 115], ["poivron", 100], ["mais", 50], ["pulpe", 100], ["paprika", 1], ["tomate_cerise", 40]],
    etapes: ["Saisis le bœuf 5 min avec le poivron en dés.", "Ajoute le riz cru et le paprika, remue 1 min.", "Verse la pulpe et deux fois le volume du riz en eau. Couvre 14 min à feu doux.", "Ajoute le maïs et sers avec les tomates fraîches."] },
  { id: "biryani", nom: "Riz épicé au poulet, façon biryani", photo: "1589302168068-964664d93dc0", temps: 35, tags: ["monde", "gourmand", "proteine"], equip: [["plaque"]],
    ing: [["riz", 85], ["poulet", 140], ["yaourt_grec", 40], ["oignon", 1], ["ail", 1], ["curry", 2], ["coriandre", 5], ["huile", 1]],
    etapes: ["Mélange le poulet en morceaux avec le yaourt, l'ail et le curry.", "Fais dorer l'oignon émincé 8 min dans l'huile et réserve-en la moitié.", "Ajoute le poulet, puis le riz rincé et 1,5 fois son volume d'eau. Couvre 15 min.", "Laisse reposer 5 min, parsème de coriandre et du reste d'oignon."] },
  { id: "riz-champignons", nom: "Riz crémeux aux champignons & parmesan", photo: "1476124369491-e7addf5db371", temps: 28, tags: ["gourmand"], equip: [["plaque"]],
    ing: [["riz", 85], ["champignon", 125], ["creme", 50], ["parmesan", 25], ["oignon", 0.5], ["beurre", 8]],
    etapes: ["Fais fondre l'oignon dans le beurre, ajoute les champignons émincés et dore-les 6 min.", "Ajoute le riz, puis de l'eau chaude petit à petit pendant 15 min en remuant.", "Hors du feu, incorpore la crème et le parmesan.", "Couvre 2 min et sers aussitôt."] },
  { id: "soupe-thai", nom: "Soupe thaï coco, crevettes & nouilles", photo: "1455619452474-d2be8b1e70cd", temps: 20, tags: ["monde", "rapide", "healthy"], equip: [["plaque"]],
    ing: [["crevettes", 125], ["coco", 130], ["nouilles", 60], ["champignon", 60], ["citron", 0.5], ["curry", 1], ["piment", 0.5], ["coriandre", 5]],
    etapes: ["Porte à frémissement le lait de coco, 25 cl d'eau par personne, le curry et le piment.", "Ajoute les champignons émincés, cuis 5 min.", "Plonge les nouilles et les crevettes, laisse 4 min.", "Termine avec le jus de citron et la coriandre."] },

  // ── Wraps, burgers & sandwichs ────────────────────────────────────────────
  { id: "cheeseburger", nom: "Cheeseburger maison & frites", photo: "1594212699903-ec8a3eca50f5", temps: 25, tags: ["gourmand", "famille"], equip: [["plaque", "grill"], ["four", "airfryer"]],
    ing: [["steak5", 1], ["pain_burger", 1], ["emmental", 20], ["frites", 180], ["salade", 20], ["oignon", 0.25], ["moutarde", 1]],
    etapes: ["Enfourne les frites 20 min à 220 °C.", "Saisis les steaks 3 min par face et pose l'emmental dessus en fin de cuisson.", "Toaste les pains côté mie.", "Monte le burger : moutarde, salade, oignon en rondelles, steak au fromage."],
    af: "Frites 15 min à 200 °C en secouant le panier deux fois." },
  { id: "tacos-pois-chiches", nom: "Tortillas aux pois chiches croustillants & avocat", photo: "1565299585323-38d6b0865b47", temps: 20, tags: ["monde", "healthy", "gourmand"], equip: [["plaque", "four", "airfryer"]],
    ing: [["wrap", 1.5], ["pois_chiches", 130], ["avocat", 0.5], ["tomate_cerise", 60], ["paprika", 1], ["huile", 0.5], ["citron", 0.25]],
    etapes: ["Sèche les pois chiches, enrobe-les d'huile et de paprika.", "Fais-les griller 10 min à la poêle ou 18 min au four à 210 °C.", "Coupe l'avocat et les tomates, arrose de citron.", "Garnis les tortillas tièdes et mange tout de suite, tant que ça croustille."],
    af: "Pois chiches 12 min à 200 °C en secouant le panier à mi-cuisson." },
  { id: "quesadillas", nom: "Quesadillas haricots rouges & emmental", photo: "1618040996337-56904b7850b9", temps: 15, tags: ["rapide", "famille", "monde", "gourmand"], equip: [["plaque", "grill", "airfryer"]],
    ing: [["wrap", 2], ["haricots", 110], ["emmental", 40], ["mais", 40], ["paprika", 0.5]],
    etapes: ["Écrase grossièrement les haricots avec le paprika et un peu de sel.", "Étale sur la moitié de chaque tortilla, ajoute le maïs et l'emmental, puis replie.", "Fais griller 3 min par face à feu moyen.", "Coupe en triangles et sers."],
    af: "Quesadillas pliées 6 min à 190 °C. Pique-les avec un cure-dent pour qu'elles restent fermées." },
  { id: "croque", nom: "Croque-monsieur jambon & emmental", photo: "1528736235302-52922df5c122", temps: 15, tags: ["rapide", "famille", "gourmand"], equip: [["four", "airfryer", "grill", "plaque"]],
    ing: [["pain_mie", 4], ["jambon", 2], ["emmental", 40], ["creme", 20], ["salade", 40], ["moutarde", 1]],
    etapes: ["Mélange la crème, la moutarde et la moitié de l'emmental, puis tartine le pain.", "Ajoute le jambon et le reste d'emmental, referme.", "Fais dorer 10 min au four à 200 °C, ou 3 min par face à la poêle ou au grill.", "Sers avec la salade."],
    af: "7 min à 190 °C, en retournant les croques à mi-cuisson." },
  { id: "toast-avocat", nom: "Toasts avocat & œuf au plat", photo: "1525351484163-7529414344d8", temps: 10, tags: ["rapide", "healthy"], equip: [["plaque"]],
    ing: [["pain_mie", 2], ["avocat", 0.5], ["oeuf", 2], ["citron", 0.25], ["huile", 0.5]],
    etapes: ["Fais griller le pain.", "Écrase l'avocat avec le citron, du sel et du poivre.", "Cuis les œufs au plat 3 min dans l'huile.", "Tartine le pain d'avocat et pose les œufs dessus."] },
  { id: "wraps-chou", nom: "Wraps fraîcheur poulet, chou rouge & carotte", photo: "1541014741259-de529411b96a", temps: 20, tags: ["healthy", "rapide", "proteine"], equip: [["plaque", "grill", "airfryer"]],
    ing: [["wrap", 1], ["poulet", 130], ["chou", 80], ["carotte", 60], ["yaourt_grec", 40], ["citron", 0.25], ["coriandre", 4]],
    etapes: ["Cuis le poulet 12 min, puis émince-le finement.", "Râpe la carotte et taille le chou en fines lamelles.", "Mélange le yaourt, le citron et la coriandre.", "Garnis les wraps, roule-les serrés et coupe-les en tronçons."],
    af: "Filets de poulet entiers 14 min à 180 °C, à émincer ensuite." },

  // ── Bowls, salades & soupes ───────────────────────────────────────────────
  { id: "salade-nicoise", nom: "Salade de thon, œuf dur & tomates", photo: "1604909052743-94e838986d24", temps: 15, tags: ["healthy", "rapide", "proteine"], equip: [["plaque"]],
    ing: [["thon", 110], ["oeuf", 1], ["salade", 80], ["tomate_cerise", 80], ["pdt", 200], ["huile", 1], ["moutarde", 1], ["citron", 0.25]],
    etapes: ["Cuis les pommes de terre en dés 12 min à l'eau salée. Ajoute les œufs 9 min avant la fin.", "Prépare une vinaigrette avec l'huile, la moutarde et le citron.", "Dispose la salade, les tomates, les pommes de terre et le thon.", "Ajoute les œufs en quartiers et assaisonne."] },
  { id: "salade-cesar", nom: "Salade César au poulet grillé", photo: "1546793665-c74683f339c1", temps: 20, tags: ["healthy", "proteine", "rapide"], equip: [["plaque", "grill", "airfryer"]],
    ing: [["poulet", 150], ["salade", 100], ["tomate_cerise", 60], ["baguette", 50], ["parmesan", 15], ["mayo", 1], ["citron", 0.25], ["ail", 0.5]],
    etapes: ["Fais griller le poulet 6 min par face, puis tranche-le.", "Fais dorer la baguette en dés dans la même poêle.", "Mélange la mayonnaise, le citron et l'ail râpé.", "Assemble la salade, les tomates, le poulet, les croûtons et le parmesan."],
    af: "Poulet 14 min à 180 °C. Ajoute les dés de pain les 4 dernières minutes." },
  { id: "buddha-bowl", nom: "Buddha bowl pois chiches, patate douce & avocat", photo: "1512621776951-a57141f2eefd", temps: 30, tags: ["healthy"], equip: [["four", "airfryer"]],
    ing: [["patate_douce", 200], ["pois_chiches", 110], ["avocat", 0.5], ["salade", 50], ["tomate_cerise", 50], ["huile", 1], ["paprika", 0.5], ["citron", 0.25]],
    etapes: ["Coupe la patate douce en dés, ajoute les pois chiches, l'huile et le paprika.", "Fais rôtir 25 min à 200 °C.", "Tranche l'avocat et coupe les tomates.", "Compose le bol sur un lit de salade et arrose de citron."],
    af: "Patate douce et pois chiches 16 min à 190 °C en secouant deux fois." },
  { id: "power-bowl", nom: "Power bowl poulet, maïs & œuf", photo: "1546069901-ba9599a7e63c", temps: 25, tags: ["healthy", "proteine"], equip: [["plaque"]],
    ing: [["poulet", 150], ["riz", 60], ["oeuf", 1], ["mais", 60], ["tomate_cerise", 60], ["salade", 40], ["paprika", 1], ["huile", 0.5]],
    etapes: ["Cuis le riz et fais durcir les œufs 9 min.", "Coupe le poulet en dés, enrobe de paprika et saisis-le 8 min dans l'huile.", "Rince le maïs et coupe les tomates.", "Dispose le tout dans un bol, sans mélanger."],
    af: "Dés de poulet 11 min à 200 °C." },
  { id: "bowl-haricots", nom: "Bowl riz, haricots rouges & avocat", photo: "1623428187969-5da2dcea5ebf", temps: 18, tags: ["healthy", "monde", "rapide"], equip: [["plaque"]],
    ing: [["riz", 70], ["haricots", 125], ["avocat", 0.5], ["tomate_cerise", 60], ["mais", 40], ["citron", 0.5], ["oignon", 0.25]],
    etapes: ["Cuis le riz basmati.", "Rince les haricots et le maïs, puis réchauffe-les 3 min.", "Mélange les tomates, l'oignon émincé et le citron.", "Assemble et ajoute l'avocat en tranches."] },
  { id: "salade-lentilles", nom: "Salade de lentilles, feta & tomates", photo: "1505253716362-afaea1d3d1af", temps: 10, tags: ["healthy", "rapide"], equip: [],
    ing: [["lentilles", 200], ["feta", 50], ["tomate_cerise", 80], ["salade", 50], ["huile", 1], ["moutarde", 1], ["citron", 0.25]],
    etapes: ["Rince et égoutte les lentilles.", "Prépare la vinaigrette avec l'huile, la moutarde et le citron.", "Mélange les lentilles, la salade et les tomates.", "Émiette la feta par-dessus."] },
  { id: "soupe-tomate", nom: "Soupe tomate & lentilles, baguette grillée", photo: "1547592166-23ac45744acd", temps: 25, tags: ["healthy", "famille"], equip: [["plaque", "mijoteuse"]],
    ing: [["pulpe", 200], ["lentilles", 130], ["carotte", 80], ["oignon", 0.5], ["ail", 1], ["baguette", 80], ["paprika", 0.5]],
    etapes: ["Fais suer l'oignon, l'ail et la carotte en rondelles 5 min.", "Ajoute la pulpe, les lentilles, le paprika et 20 cl d'eau par personne.", "Laisse cuire 15 min, puis mixe.", "Sers avec la baguette grillée."] },
  { id: "veloute-courgette", nom: "Velouté de courgette & pois chiches grillés", photo: "1594756202469-9ff9799b2e4e", temps: 25, tags: ["healthy"], equip: [["plaque"]],
    ing: [["courgette", 250], ["pdt", 120], ["pois_chiches", 90], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["curry", 0.5]],
    etapes: ["Fais revenir l'oignon et l'ail 3 min dans la moitié de l'huile.", "Ajoute les courgettes et pommes de terre en dés, couvre d'eau et cuis 15 min.", "Fais griller les pois chiches à la poêle avec le curry et le reste d'huile.", "Mixe la soupe et ajoute les pois chiches par-dessus."],
    af: "Pois chiches au curry 12 min à 200 °C pendant que la soupe cuit." },

  // ── Four, poêle & grill ───────────────────────────────────────────────────
  { id: "frittata", nom: "Omelette gratinée aux pommes de terre", photo: "1510693206972-df098062cb71", temps: 25, tags: ["famille", "gourmand"], equip: [["plaque"]],
    ing: [["oeuf", 2.5], ["pdt", 200], ["oignon", 0.5], ["emmental", 25], ["huile", 0.5], ["herbes", 0.5]],
    etapes: ["Fais dorer les pommes de terre en petits dés et l'oignon 15 min dans l'huile, à couvert.", "Bats les œufs avec les herbes, sale et poivre.", "Verse sur les pommes de terre et cuis 5 min à feu doux.", "Parsème d'emmental et couvre 3 min pour le faire fondre."] },
  { id: "dinde-legumes", nom: "Escalope de dinde grillée & brocolis vapeur", photo: "1598515214211-89d3c73ae83b", temps: 18, tags: ["healthy", "proteine", "rapide"], equip: [["plaque", "grill", "airfryer"]],
    ing: [["dinde", 180], ["legumes_vapeur", 250], ["riz", 60], ["huile", 0.5], ["herbes", 1], ["citron", 0.25]],
    etapes: ["Coupe la dinde en escalopes, enrobe-les d'huile et d'herbes.", "Fais-la griller 4 à 5 min par face.", "Cuis le riz, et les brocolis 8 min à la vapeur ou au micro-ondes.", "Sers avec un trait de citron."],
    af: "Escalopes 10 min à 190 °C, en les retournant une fois." },
  { id: "poulet-citron", nom: "Poulet grillé au citron & carottes rôties", photo: "1532550907401-a500c9a57435", temps: 30, tags: ["healthy", "proteine"], equip: [["four", "airfryer", "grill"]],
    ing: [["poulet", 170], ["carotte", 200], ["pdt", 200], ["citron", 0.5], ["huile", 1], ["herbes", 1]],
    etapes: ["Coupe les carottes et les pommes de terre en bâtonnets, mélange avec la moitié de l'huile et les herbes.", "Fais-les rôtir 25 min à 210 °C ou au grill.", "Badigeonne le poulet d'huile et de citron, ajoute-le pour les 16 dernières minutes.", "Laisse reposer 3 min avant de trancher."],
    af: "Légumes 18 min à 190 °C, poulet 14 min à 180 °C. Cuis les légumes en premier." },
  { id: "poelee-poulet", nom: "Poêlée de poulet, courgette & mozzarella", photo: "1604908176997-125f25cc6f3d", temps: 20, tags: ["proteine", "rapide", "healthy"], equip: [["plaque"]],
    ing: [["poulet", 150], ["courgette", 150], ["tomate_cerise", 80], ["mozzarella", 40], ["pdt", 200], ["huile", 1], ["herbes", 1]],
    etapes: ["Fais sauter les pommes de terre en dés 10 min dans l'huile.", "Ajoute le poulet en cubes et saisis 5 min.", "Ajoute la courgette, les tomates et les herbes, cuis encore 6 min.", "Hors du feu, ajoute la mozzarella en morceaux."] },
  { id: "boulettes", nom: "Boulettes de bœuf, salade & sauce skyr", photo: "1529042410759-befb1204b468", temps: 25, tags: ["proteine", "gourmand", "healthy"], equip: [["airfryer", "four", "plaque"]],
    ing: [["boeuf", 140], ["chapelure", 15], ["oeuf", 0.5], ["skyr", 60], ["salade", 60], ["baguette", 60], ["ail_poudre", 0.5], ["paprika", 0.5]],
    etapes: ["Mélange le bœuf, la chapelure, l'œuf et les épices, puis forme 5 boulettes par personne.", "Fais-les dorer 10 min à la poêle ou 15 min au four à 200 °C.", "Assaisonne le skyr avec du sel, du poivre et un peu d'ail en poudre.", "Sers les boulettes sur la salade avec la sauce et la baguette."],
    af: "Boulettes 10 min à 190 °C, en secouant le panier à mi-cuisson." },
  { id: "saumon-pdt", nom: "Pavé de saumon & écrasé de pommes de terre", photo: "1467003909585-2f8a72700288", temps: 25, tags: ["proteine", "healthy"], equip: [["plaque"]],
    ing: [["saumon", 125], ["pdt", 250], ["tomate_cerise", 60], ["courgette", 80], ["huile", 0.5], ["citron", 0.25]],
    etapes: ["Décongèle le saumon au frigo depuis la veille. Cuis les pommes de terre 18 min à l'eau, puis écrase-les avec l'huile et du sel.", "Cuis le saumon 4 min côté peau, puis 3 min de l'autre côté.", "Coupe la courgette et les tomates en très petits dés, assaisonne de citron.", "Dresse l'écrasé, le saumon et la salsa par-dessus."],
    af: "Saumon 9 min à 190 °C, peau vers le bas." },
  { id: "millefeuille-aubergine", nom: "Millefeuille d'aubergine, courgette & mozzarella", photo: "1572453800999-e8d2d1589b7c", temps: 35, tags: ["healthy", "gourmand"], equip: [["four", "airfryer"]],
    ing: [["aubergine", 150], ["courgette", 120], ["mozzarella", 80], ["pulpe", 130], ["baguette", 80], ["huile", 1], ["herbes", 1]],
    etapes: ["Tranche l'aubergine et la courgette, badigeonne d'huile et précuis 10 min à 210 °C.", "Mélange la pulpe avec les herbes, sale et poivre.", "Superpose légumes, sauce et mozzarella dans un plat.", "Enfourne 15 min à 200 °C et sers avec la baguette."],
    af: "Tranches de légumes 8 min à 200 °C, puis le montage 8 min à 180 °C dans un petit plat adapté." },

  // ── Adaptées de TheMealDB (photo + idée du plat) ──────────────────────────
  // mealdb : numéro du plat, pour le lien vers themealdb.com. Quantités, étapes
  // et ingrédients sont réécrits pour les produits Lidl ci-dessus.
  { id: "curry-haricots", nom: "Curry de haricots rouges & riz", photo: "https://www.themealdb.com/images/media/meals/sywrsu1511463066.jpg", mealdb: 52868, temps: 30, tags: ["monde", "healthy", "famille"], equip: [["plaque"]],
    ing: [["haricots", 125], ["riz", 80], ["pulpe", 200], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["curry", 1.5], ["paprika", 0.5]],
    etapes: ["Fais fondre l'oignon émincé dans l'huile 6 min à feu doux.", "Ajoute l'ail, le curry et le paprika, remue 1 min.", "Verse la pulpe et les haricots égouttés, laisse mijoter 15 min jusqu'à ce que la sauce épaississe.", "Sers avec le riz cuit à part."] },
  { id: "shakshuka", nom: "Shakshuka œufs & feta", photo: "https://www.themealdb.com/images/media/meals/g373701551450225.jpg", mealdb: 52963, temps: 25, tags: ["monde", "healthy", "gourmand"], equip: [["plaque"]],
    ing: [["oeuf", 2], ["pulpe", 200], ["tomate_cerise", 60], ["feta", 40], ["baguette", 80], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["paprika", 1], ["piment", 0.25]],
    etapes: ["Fais revenir l'oignon et l'ail émincés dans l'huile 5 min avec le paprika et le piment.", "Ajoute les tomates cerises coupées en deux et la pulpe, laisse épaissir 10 min.", "Creuse deux puits, casse un œuf dans chacun, couvre et cuis 5 min : le blanc doit être pris.", "Émiette la feta dessus et sers avec la baguette."] },
  { id: "pisto-oeufs", nom: "Pisto espagnol aux légumes & œufs", photo: "https://www.themealdb.com/images/media/meals/0nswfe1763279040.jpg", mealdb: 53160, temps: 40, tags: ["healthy", "monde"], equip: [["plaque"]],
    ing: [["oeuf", 2], ["courgette", 125], ["aubergine", 100], ["poivron", 100], ["pulpe", 150], ["baguette", 80], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["herbes", 1]],
    etapes: ["Fais fondre l'oignon dans l'huile 6 min, ajoute l'ail et le poivron en dés, couvre 5 min.", "Ajoute la courgette et l'aubergine en petits dés avec les herbes, couvre et cuis 10 min.", "Verse la pulpe et laisse mijoter 12 min.", "Casse les œufs sur les légumes, couvre 5 min et sers avec la baguette."] },
  { id: "riz-saute-poulet", nom: "Riz sauté au poulet & poivron", photo: "https://www.themealdb.com/images/media/meals/wuyd2h1765655837.jpg", mealdb: 53367, temps: 25, tags: ["proteine", "monde", "famille"], equip: [["plaque"]],
    ing: [["laniere_poulet", 125], ["riz", 80], ["oeuf", 1], ["poivron", 70], ["carotte", 60], ["oignon", 0.25], ["ail", 1], ["huile", 1], ["soja", 1.5]],
    etapes: ["Cuis le riz, égoutte-le et étale-le pour qu'il refroidisse.", "Saisis le poulet en petits morceaux 6 min dans la moitié de l'huile, puis réserve-le.", "Fais sauter l'oignon, la carotte et le poivron en petits dés 5 min avec l'ail. Pousse-les sur le côté et brouille l'œuf.", "Ajoute le riz, le poulet et la sauce soja, fais sauter 3 min à feu vif."] },
  { id: "tomate-oeuf", nom: "Œufs brouillés à la tomate façon chinoise & riz", photo: "https://www.themealdb.com/images/media/meals/rwvw8q1765660071.jpg", mealdb: 53372, temps: 20, tags: ["rapide", "monde", "healthy"], equip: [["plaque"]],
    ing: [["oeuf", 3], ["tomate_cerise", 125], ["riz", 80], ["ail", 1], ["huile", 1], ["soja", 1]],
    etapes: ["Lance la cuisson du riz.", "Brouille les œufs battus 1 min dans la moitié de l'huile bien chaude, puis réserve-les encore moelleux.", "Dans la même poêle, fais fondre les tomates coupées en deux avec l'ail 5 min, puis ajoute la sauce soja.", "Remets les œufs 30 s et sers sur le riz."] },
  { id: "parmentier-poulet", nom: "Parmentier de poulet à la tomate", photo: "https://www.themealdb.com/images/media/meals/uwvxpv1511557015.jpg", mealdb: 52879, temps: 50, tags: ["famille", "gourmand", "proteine"], equip: [["four"], ["plaque"]],
    ing: [["poulet", 130], ["pdt", 280], ["pulpe", 130], ["carotte", 50], ["emmental", 20], ["creme", 25], ["oignon", 0.5], ["ail", 1], ["huile", 0.5], ["herbes", 1]],
    etapes: ["Cuis les pommes de terre en morceaux 18 min à l'eau salée, puis écrase-les avec la crème.", "Fais revenir l'oignon, la carotte en dés et l'ail 5 min dans l'huile. Ajoute le poulet en petits morceaux et dore-le 5 min.", "Verse la pulpe et les herbes, laisse mijoter 10 min.", "Mets le poulet dans un plat, couvre de purée et d'emmental, puis enfourne 15 min à 210 °C."] },
  { id: "poulet-moutarde", nom: "Poulet crémeux à la moutarde & riz", photo: "https://www.themealdb.com/images/media/meals/4htbtm1783803558.jpg", mealdb: 53530, temps: 25, tags: ["gourmand", "proteine", "famille"], equip: [["plaque"]],
    ing: [["poulet", 150], ["riz", 75], ["creme", 60], ["oignon", 0.5], ["ail", 1], ["moutarde", 2], ["paprika", 0.5], ["huile", 0.5]],
    etapes: ["Lance le riz. Sale le poulet et frotte-le de paprika.", "Dore-le 5 min de chaque côté dans l'huile, puis réserve-le.", "Fais fondre l'oignon et l'ail dans la même poêle, ajoute la moutarde, la crème et 5 cl d'eau.", "Remets le poulet, couvre 5 min à feu doux jusqu'à ce qu'il soit cuit à cœur, puis sers avec le riz."] },
  { id: "gallo-pinto", nom: "Gallo pinto, riz sauté aux haricots & œuf", photo: "https://www.themealdb.com/images/media/meals/ytogg31784397116.jpg", mealdb: 53541, temps: 25, tags: ["monde", "healthy", "famille"], equip: [["plaque"]],
    ing: [["haricots", 125], ["riz", 75], ["oeuf", 1], ["poivron", 70], ["coriandre", 5], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["paprika", 0.5]],
    etapes: ["Cuis le riz et égoutte-le.", "Fais revenir l'oignon et le poivron en petits dés 6 min dans l'huile avec l'ail et le paprika.", "Ajoute les haricots égouttés puis le riz, fais sauter 4 min.", "Pose un œuf au plat dessus et parsème de coriandre."] },
  { id: "patatas-bravas", nom: "Patatas bravas & sauce à l'ail", photo: "https://www.themealdb.com/images/media/meals/bvg8sn1763298713.jpg", mealdb: 53172, temps: 40, tags: ["gourmand", "monde", "famille"], equip: [["airfryer", "four"], ["plaque"]],
    ing: [["pdt", 400], ["pulpe", 150], ["skyr", 100], ["oignon", 0.5], ["ail", 1], ["huile", 1.5], ["paprika", 1], ["piment", 0.5], ["ail_poudre", 0.5]],
    etapes: ["Coupe les pommes de terre en cubes, enrobe-les des deux tiers de l'huile et enfourne 35 min à 210 °C.", "Fais revenir l'oignon et l'ail dans le reste d'huile, ajoute le paprika, le piment et la pulpe. Laisse épaissir 12 min.", "Mélange le skyr et l'ail en poudre, sale.", "Nappe les pommes de terre de sauce tomate et sers la sauce à l'ail à part."],
    af: "Cubes de pommes de terre 20 min à 200 °C, en secouant le panier deux fois." },
  { id: "koshari", nom: "Koshari égyptien riz, lentilles & pois chiches", photo: "https://www.themealdb.com/images/media/meals/4er7mj1598733193.jpg", mealdb: 53027, temps: 35, tags: ["monde", "gourmand", "healthy"], equip: [["plaque"]],
    ing: [["riz", 45], ["pates", 35], ["lentilles", 90], ["pois_chiches", 60], ["pulpe", 150], ["oignon", 1], ["ail", 1], ["huile", 1.5], ["paprika", 0.5], ["piment", 0.25]],
    etapes: ["Émince l'oignon et fais-le dorer 12 min dans l'huile jusqu'à ce qu'il soit bien brun. Réserve-en les deux tiers.", "Ajoute l'ail, les épices et la pulpe au reste d'oignon, laisse mijoter 10 min.", "Cuis le riz et les pâtes séparément. Réchauffe les lentilles et les pois chiches égouttés.", "Superpose riz, pâtes, lentilles et pois chiches, nappe de sauce et termine par l'oignon frit."] },
  { id: "soupe-carotte", nom: "Velouté de carottes épicé & tartines", photo: "https://www.themealdb.com/images/media/meals/jcr46d1614763831.jpg", mealdb: 53047, temps: 30, tags: ["healthy", "famille"], equip: [["plaque"]],
    ing: [["carotte", 300], ["yaourt_grec", 50], ["baguette", 100], ["coriandre", 5], ["citron", 0.25], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["curry", 1]],
    etapes: ["Fais revenir l'oignon et l'ail 4 min dans l'huile avec le curry.", "Ajoute les carottes en rondelles et 35 cl d'eau, sale et cuis 20 min à couvert.", "Mixe avec un filet de citron.", "Sers avec le yaourt, la coriandre et la baguette grillée."] },
  { id: "poivrons-farcis", nom: "Poivrons farcis au riz & haricots rouges", photo: "https://www.themealdb.com/images/media/meals/b66myb1683207208.jpg", mealdb: 53067, temps: 50, tags: ["healthy", "monde", "famille"], equip: [["airfryer", "four"], ["plaque"]],
    ing: [["poivron", 200], ["riz", 55], ["haricots", 100], ["mais", 50], ["pulpe", 80], ["emmental", 25], ["oignon", 0.5], ["huile", 1], ["paprika", 1]],
    etapes: ["Coupe le poivron en deux dans la longueur et précuis-le 12 min au four à 200 °C. Cuis le riz.", "Fais revenir l'oignon dans l'huile 4 min, ajoute le paprika, la pulpe, les haricots et le maïs égouttés, puis cuis 5 min.", "Mélange avec le riz et garnis les demi-poivrons. Sers le reste de farce autour.", "Parsème d'emmental et enfourne 15 min."],
    af: "Demi-poivrons vides 8 min à 180 °C, puis garnis 8 min à 180 °C." },
  { id: "ratatouille", nom: "Ratatouille & riz", photo: "https://www.themealdb.com/images/media/meals/wrpwuu1511786491.jpg", mealdb: 52908, temps: 45, tags: ["healthy", "famille"], equip: [["plaque"]],
    ing: [["aubergine", 150], ["courgette", 125], ["poivron", 100], ["pulpe", 150], ["riz", 80], ["oignon", 0.5], ["ail", 1], ["huile", 1.5], ["herbes", 1]],
    etapes: ["Coupe tous les légumes en dés. Dore l'aubergine et la courgette 8 min dans les deux tiers de l'huile, puis réserve-les.", "Fais fondre l'oignon et le poivron 6 min dans le reste d'huile, ajoute l'ail.", "Remets tous les légumes avec la pulpe et les herbes, couvre et laisse mijoter 20 min.", "Sers avec le riz cuit à part."] },
  { id: "moussaka", nom: "Moussaka express au bœuf", photo: "https://www.themealdb.com/images/media/meals/ctg8jd1585563097.jpg", mealdb: 53006, temps: 55, tags: ["gourmand", "proteine", "monde"], equip: [["four"], ["plaque"]],
    ing: [["boeuf", 115], ["aubergine", 150], ["pdt", 150], ["pulpe", 130], ["yaourt_grec", 75], ["parmesan", 15], ["oeuf", 0.5], ["oignon", 0.5], ["huile", 1], ["herbes", 1]],
    etapes: ["Coupe l'aubergine et les pommes de terre en fines rondelles, badigeonne d'huile et enfourne 20 min à 210 °C.", "Saisis le bœuf avec l'oignon haché, ajoute la pulpe et les herbes, laisse mijoter 12 min.", "Bats le yaourt avec l'œuf et le parmesan, poivre.", "Superpose légumes et viande dans un plat, nappe de yaourt et enfourne 20 min à 190 °C."] },
  { id: "mac-fajitas", nom: "Mac & cheese au poulet façon fajitas", photo: "https://www.themealdb.com/images/media/meals/qrqywr1503066605.jpg", mealdb: 52818, temps: 25, tags: ["gourmand", "famille", "proteine"], equip: [["plaque"]],
    ing: [["pates", 90], ["laniere_poulet", 125], ["poivron", 80], ["creme", 50], ["emmental", 30], ["pulpe", 50], ["oignon", 0.5], ["ail", 1], ["huile", 0.5], ["paprika", 1], ["piment", 0.25]],
    etapes: ["Dore le poulet 6 min dans l'huile avec le paprika et le piment, puis réserve-le.", "Fais revenir l'oignon, le poivron en dés et l'ail 6 min dans la même poêle.", "Cuis les pâtes al dente et garde une petite louche d'eau.", "Ajoute la crème, la pulpe, l'eau de cuisson et l'emmental aux légumes, puis mélange avec les pâtes et le poulet."] },
  { id: "brochettes-poulet", nom: "Brochettes de poulet au paprika & riz", photo: "https://www.themealdb.com/images/media/meals/3um6il1763794322.jpg", mealdb: 53264, temps: 30, tags: ["proteine", "healthy", "monde"], equip: [["airfryer", "four", "grill", "plaque"], ["plaque"]],
    ing: [["poulet", 160], ["riz", 75], ["skyr", 60], ["salade", 50], ["citron", 0.5], ["huile", 1], ["paprika", 1.5], ["ail_poudre", 0.5]],
    etapes: ["Coupe le poulet en cubes et mélange-le avec l'huile, le paprika, l'ail en poudre et la moitié du citron.", "Pique-le sur des brochettes. Lance le riz.", "Cuis les brochettes 12 min à la poêle ou au grill en les tournant, ou 18 min au four à 220 °C.", "Sers avec le riz, la salade et le skyr mélangé au reste de citron."],
    af: "Brochettes 12 min à 200 °C, en les retournant à mi-cuisson. Choisis des piques qui tiennent dans le panier." },
  { id: "falafels", nom: "Falafels maison, salade & sauce skyr", photo: "https://www.themealdb.com/images/media/meals/u5e9qq1763795441.jpg", mealdb: 53266, temps: 30, tags: ["healthy", "monde"], equip: [["airfryer", "four", "plaque"]],
    ing: [["pois_chiches", 160], ["wrap", 1], ["chapelure", 20], ["skyr", 60], ["salade", 60], ["coriandre", 10], ["oeuf", 0.5], ["oignon", 0.25], ["ail", 1], ["huile", 1], ["curry", 0.5]],
    etapes: ["Égoutte et sèche bien les pois chiches, puis mixe-les grossièrement avec la coriandre, l'oignon, l'ail et le curry.", "Ajoute l'œuf battu et la chapelure, sale et forme des boulettes.", "Dore-les 8 min dans l'huile en les tournant, ou 20 min au four à 210 °C, badigeonnées d'huile.", "Sers avec le wrap réchauffé, la salade et le skyr salé."],
    af: "Boulettes badigeonnées d'huile 12 min à 190 °C, en les retournant à mi-cuisson." },
  { id: "poulet-brocoli-potatoes", nom: "Poulet laqué au soja, brocoli rôti & potatoes", photo: "https://www.themealdb.com/images/media/meals/kvbotn1581012881.jpg", mealdb: 52993, temps: 40, tags: ["proteine", "healthy", "famille"], equip: [["airfryer", "four"], ["plaque"]],
    ing: [["poulet", 150], ["pdt", 280], ["brocoli", 130], ["ail", 1], ["huile", 1.5], ["soja", 1.5], ["paprika", 0.5]],
    etapes: ["Coupe les pommes de terre en quartiers, enrobe-les des deux tiers de l'huile et du paprika, puis enfourne 35 min à 210 °C.", "Ajoute le brocoli en bouquets sur la plaque pour les 15 dernières minutes.", "Dore le poulet 6 min de chaque côté à la poêle dans le reste d'huile.", "Ajoute l'ail, la sauce soja et 3 cl d'eau, puis laisse réduire en arrosant le poulet."],
    af: "Quartiers de pommes de terre 20 min à 200 °C, puis brocoli 8 min à 180 °C." },
  { id: "curry-poulet-pdt", nom: "Curry de poulet aux pommes de terre", photo: "https://www.themealdb.com/images/media/meals/9ya6o71780262651.jpg", mealdb: 53453, temps: 40, tags: ["monde", "proteine", "famille"], equip: [["plaque", "mijoteuse"]],
    ing: [["poulet", 140], ["pdt", 280], ["pulpe", 150], ["yaourt_grec", 40], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["curry", 1.5], ["paprika", 0.5], ["piment", 0.25]],
    etapes: ["Fais fondre l'oignon et l'ail 6 min dans l'huile, ajoute les épices et remue 1 min.", "Ajoute le poulet et les pommes de terre en morceaux, puis la pulpe et 10 cl d'eau.", "Couvre et laisse mijoter 25 min, jusqu'à ce que les pommes de terre soient tendres. En mijoteuse, mets tout ensemble 4 h sur fort.", "Hors du feu, ajoute le yaourt et sale."] },
  { id: "riz-crevettes", nom: "Riz sauté aux crevettes façon thaï", photo: "https://www.themealdb.com/images/media/meals/hblwvg1763478203.jpg", mealdb: 53198, temps: 25, tags: ["monde", "rapide", "proteine"], equip: [["plaque"]],
    ing: [["crevettes", 100], ["riz", 80], ["oeuf", 1], ["carotte", 60], ["citron", 0.25], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["soja", 1.5], ["piment", 0.25]],
    etapes: ["Cuis le riz, égoutte-le et étale-le pour qu'il refroidisse.", "Fais sauter l'oignon et la carotte en petits dés 5 min dans l'huile avec l'ail et le piment.", "Ajoute les crevettes 2 min, puis pousse tout sur le côté et brouille l'œuf.", "Ajoute le riz et la sauce soja, fais sauter 3 min et termine par un filet de citron."] },
  { id: "hachis-boeuf", nom: "Hachis de bœuf gratiné aux pommes de terre", photo: "https://www.themealdb.com/images/media/meals/pvfkz61761595976.jpg", mealdb: 53098, temps: 50, tags: ["famille", "gourmand", "proteine"], equip: [["four"], ["plaque"]],
    ing: [["boeuf", 115], ["pdt", 300], ["carotte", 70], ["pulpe", 80], ["lait", 40], ["emmental", 20], ["oignon", 0.5], ["huile", 0.5], ["herbes", 1]],
    etapes: ["Cuis les pommes de terre en morceaux 18 min à l'eau salée, puis écrase-les avec le lait.", "Fais revenir l'oignon et la carotte en petits dés 6 min dans l'huile, ajoute le bœuf et saisis-le en l'émiettant.", "Ajoute la pulpe et les herbes, laisse mijoter 8 min.", "Couvre la viande de purée et d'emmental dans un plat, puis enfourne 15 min à 210 °C."] },
  { id: "gratin-poulet-champignons", nom: "Gratin poulet, champignons & pommes de terre", photo: "https://www.themealdb.com/images/media/meals/uuuspp1511297945.jpg", mealdb: 52846, temps: 55, tags: ["famille", "gourmand", "proteine"], equip: [["four"], ["plaque"]],
    ing: [["poulet", 130], ["pdt", 280], ["champignon", 100], ["mais", 40], ["creme", 60], ["oignon", 0.5], ["huile", 1], ["moutarde", 1]],
    etapes: ["Coupe les pommes de terre en fines rondelles et précuis-les 8 min à l'eau salée.", "Dore le poulet en morceaux 5 min dans la moitié de l'huile, ajoute l'oignon et les champignons, cuis encore 6 min.", "Ajoute la crème, la moutarde et le maïs égoutté, puis verse dans un plat.", "Couvre de rondelles de pommes de terre, badigeonne du reste d'huile et enfourne 25 min à 210 °C."] },
  { id: "chili-lentilles", nom: "Chili fumé aux lentilles & skyr", photo: "https://www.themealdb.com/images/media/meals/uwxqwy1483389553.jpg", mealdb: 52784, temps: 35, tags: ["healthy", "monde"], equip: [["plaque", "mijoteuse"]],
    ing: [["lentilles", 200], ["pulpe", 200], ["carotte", 80], ["skyr", 60], ["baguette", 80], ["coriandre", 5], ["oignon", 0.5], ["ail", 1], ["huile", 1], ["paprika", 1.5], ["piment", 0.5]],
    etapes: ["Fais revenir l'oignon, la carotte en petits dés et l'ail 6 min dans l'huile.", "Ajoute le paprika et le piment, remue 1 min.", "Verse la pulpe, les lentilles égouttées et 10 cl d'eau, laisse mijoter 20 min. En mijoteuse, mets tout ensemble 4 h sur doux.", "Sers avec le skyr, la coriandre et la baguette."] },
  { id: "salade-pates", nom: "Salade de pâtes thon, mozzarella & tomates", photo: "https://www.themealdb.com/images/media/meals/wvqpwt1468339226.jpg", mealdb: 52777, temps: 15, tags: ["rapide", "famille", "healthy"], equip: [["plaque"]],
    ing: [["pates", 85], ["thon", 55], ["mozzarella", 60], ["tomate_cerise", 100], ["citron", 0.25], ["huile", 1], ["herbes", 0.5]],
    etapes: ["Cuis les pâtes al dente, puis rince-les à l'eau froide.", "Coupe les tomates en deux et la mozzarella en dés, égoutte le thon.", "Mélange l'huile, le citron et les herbes, sale et poivre.", "Assemble le tout et sers frais."] },
  { id: "kedgeree", nom: "Kedgeree, riz au curry, colin & œuf", photo: "https://www.themealdb.com/images/media/meals/utxqpt1511639216.jpg", mealdb: 52887, temps: 30, tags: ["proteine", "healthy", "monde"], equip: [["plaque"]],
    ing: [["colin", 140], ["riz", 80], ["oeuf", 1], ["coriandre", 5], ["citron", 0.25], ["oignon", 0.5], ["huile", 1], ["curry", 1.5]],
    etapes: ["Décongèle le colin. Cuis l'œuf 9 min à l'eau bouillante, puis écale-le.", "Fais fondre l'oignon 5 min dans l'huile avec le curry, ajoute le riz et 20 cl d'eau, couvre et cuis 12 min.", "Pose le poisson en morceaux sur le riz pour les 6 dernières minutes, à couvert.", "Émiette-le dans le riz, ajoute l'œuf en quartiers, la coriandre et le citron."] },
];

const AMBIANCES = [
  { id: "healthy", nom: "Healthy", desc: "Légumes et assiettes légères", icone: Salad },
  { id: "rapide", nom: "Rapide & facile", desc: "Prêt en 20 min environ", icone: Zap },
  { id: "proteine", nom: "Riche en protéines", desc: "Viandes, poissons, œufs", icone: Dumbbell },
  { id: "gourmand", nom: "Gourmand", desc: "Burgers, gratinés, sauces", icone: Flame },
  { id: "famille", nom: "En famille", desc: "Des plats qui plaisent à tous", icone: Users },
  { id: "monde", nom: "Saveurs du monde", desc: "Curry, soja, chili", icone: Globe },
];
const TAG_COURT = { healthy: "healthy", rapide: "rapide", proteine: "protéiné", gourmand: "gourmand", famille: "famille", monde: "monde" };

// interdit : une recette est écartée si un seul de ses produits porte un de ces tags
const REGIMES = [
  { id: "aucun", nom: "Aucun", desc: "Je mange de tout", icone: Utensils, interdit: [] },
  { id: "vegetarien", nom: "Végétarien", desc: "Ni viande, ni poisson, ni fromage à présure animale", icone: Leaf, interdit: ["viande", "poisson", "fruits_de_mer", "presure"] },
  { id: "pescetarien", nom: "Pescétarien", desc: "Poisson oui, viande non", icone: Fish, interdit: ["viande"] },
  { id: "gluten", nom: "Sans gluten", desc: "Ni blé, ni avoine, ni sauce soja", icone: WheatOff, interdit: ["gluten"] },
  { id: "lactose", nom: "Sans lactose", desc: "Aucun produit laitier", icone: MilkOff, interdit: ["lait"] },
];
// min, max : cible du midi et du soir ; minMatin, maxMatin : cible du petit-déjeuner
const CALORIES = [
  { id: "libre", nom: "Peu importe", desc: "Je ne compte pas", min: 0, max: 9999, minMatin: 0, maxMatin: 9999 },
  { id: "leger", nom: "Léger", desc: "400 à 600 kcal", min: 400, max: 600, minMatin: 200, maxMatin: 350 },
  { id: "equilibre", nom: "Équilibré", desc: "600 à 800 kcal", min: 600, max: 800, minMatin: 300, maxMatin: 450 },
  { id: "costaud", nom: "Costaud", desc: "Plus de 800 kcal", min: 800, max: 9999, minMatin: 450, maxMatin: 9999 },
];
const PROTEINES = [
  { id: "libre", nom: "Comme ça vient", desc: "Pas d'objectif précis", min: 0, minMatin: 0 },
  { id: "riche", nom: "Riche en protéines", desc: "30 g ou plus par repas", min: 30, minMatin: 15 },
  { id: "extra", nom: "Extra protéines", desc: "40 g ou plus par repas", min: 40, minMatin: 20 },
  { id: "max", nom: "Protéines au max", desc: "50 g ou plus par repas", min: 50, minMatin: 25 },
];
// Chaque exclusion correspond à un tag de produit
const EXCLUSIONS = [
  { cat: "Légumes & herbes", items: [["aubergine", "Aubergine"], ["brocoli", "Brocoli"], ["chou", "Chou"], ["champignon", "Champignons"], ["poivron", "Poivron"], ["coriandre", "Coriandre"], ["courgette", "Courgette"], ["carotte", "Carotte"], ["tomate", "Tomate"], ["oignon", "Oignon"], ["avocat", "Avocat"], ["patate_douce", "Patate douce"]] },
  { cat: "Fruits", items: [["banane", "Banane"], ["pomme", "Pomme"]] },
  { cat: "Viandes & poissons", items: [["poisson", "Poisson"], ["fruits_de_mer", "Fruit de mer"], ["porc", "Porc"], ["boeuf", "Bœuf"], ["thon", "Thon"], ["saumon", "Saumon"]] },
  { cat: "Crémerie & œufs", items: [["lait", "Lait"], ["oeuf", "Œufs"], ["feta", "Feta"]] },
  { cat: "Épicerie", items: [["pois_chiches", "Pois chiches"], ["lentilles", "Lentilles"], ["haricots", "Haricots rouges ou blancs"], ["coco", "Lait de coco"], ["piment", "Piment"], ["arachide", "Arachides"], ["coque", "Fruits à coque"], ["sesame", "Sésame"]] },
];
const EQUIPEMENTS = [
  { id: "four", nom: "Four", icone: Microwave },
  { id: "plaque", nom: "Plaque de cuisson", icone: Flame },
  { id: "airfryer", nom: "Air fryer", icone: Wind },
  { id: "grill", nom: "Grill", icone: Beef },
  { id: "mijoteuse", nom: "Mijoteuse", icone: CookingPot },
];
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const MOMENTS = ["Matin", "Midi", "Soir"];

// Photos : d'abord ce dossier local, puis leur adresse en ligne, puis une illustration SVG.
const DOSSIER_PHOTOS = "img/";
const urlPhoto = (photo) => photo.startsWith("http") ? photo : `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=800&h=560&q=70`;

// ── Grande base : fichiers écrits par « node fetch_recipes.js » ──
// Ingrédients que la base demande en plus (paquets, prix, allergènes)
PRODUITS.push(...extra.produits.filter((p) => !PRODUITS.some((x) => x.id === p.id)));
const TAGS_BASE = { "Rapide": "rapide", "Protéiné": "proteine", "Gourmand": "gourmand", "Healthy": "healthy", "En famille": "famille" };
const NOMS_SOURCES = { themealdb: "TheMealDB", dummyjson: "DummyJSON", basedcooking: "based.cooking", spoonacular: "Spoonacular", edamam: "Edamam" };
// Plats TheMealDB déjà adaptés à la main ci-dessus : { "themealdb-52868": "curry-haricots" }
const DEJA_ADAPTES = Object.fromEntries(RECETTES.filter((r) => r.mealdb).map((r) => [`themealdb-${r.mealdb}`, r.id]));
RECETTES.push(...base.filter((r) => !DEJA_ADAPTES[r.id] && extra.recettes[r.id]).map((r) => ({
  ...extra.recettes[r.id], // ing, equip, tagsTexte, lien, langue des étapes, vo
  id: r.id, source: "api", origine: NOMS_SOURCES[r.source] || r.source, nom: r.nom, nomFr: true, photo: r.image, temps: r.temps_prep_min, etapes: r.etapes,
  tags: [...r.tags.map((t) => TAGS_BASE[t]).filter(Boolean), ...(["Française", "Internationale"].includes(r.cuisine) ? [] : ["monde"])].slice(0, 3),
  ...(r.type_repas === "petit-dejeuner" && { repas: "matin" }),
  // DummyJSON donne ses propres calories ; ailleurs l'app les calcule depuis les ingrédients
  ...(r.source === "dummyjson" && { nut: { kcal: r.calories, p: r.proteines_g, g: r.glucides_g, l: r.lipides_g } }),
})));

/* ═══════════════════════════ FIN DES DONNÉES ═══════════════════════════════ */

/* ════════════════════════════════════════════════════════════════════════════
   2. MOTEUR — filtres, portions, coût en caisse, génération du plan
   ════════════════════════════════════════════════════════════════════════════ */
const P = Object.fromEntries(PRODUITS.map((x) => [x.id, x]));
// Catalogue vivant : les recettes locales, plus celles importées (voir partie 3).
const R = Object.fromEntries(RECETTES.map((x) => [x.id, x]));
let CATALOGUE = RECETTES;
function chargerImportees(liste) {
  for (const r of liste) R[r.id] = r;
  CATALOGUE = [...RECETTES, ...liste];
}

// Un plan = 21 cases, 3 par jour (matin, midi, soir). Une case vaut null si elle est vide.
const NB_CASES = JOURS.length * 3;
const estMatin = (r) => r.repas === "matin";
const nbRepas = (prefs) => JOURS.length * (prefs.petitDej ? 3 : 2);
const nomCreneau = (s) => `${JOURS[Math.floor(s / 3)]} ${MOMENTS[s % 3].toLowerCase()}`;

const PREFS_DEFAUT = { enseigne: "lidl", personnes: 1, budget: 40, petitDej: true, ambiances: ["rapide"], regimes: [], calories: "libre", proteines: "libre", exclusions: [], equipements: ["plaque", "four"] };

// tagsTexte : allergènes repérés dans le texte d'une recette importée
const tagsRecette = (r) => new Set([...r.ing.flatMap(([id]) => P[id].tags), ...(r.tagsTexte || [])]);

// Filtres stricts : régimes, exclusions, équipement. Jamais assouplis.
function estCompatible(r, prefs) {
  const tags = tagsRecette(r);
  const interdits = [...prefs.exclusions, ...REGIMES.filter((x) => prefs.regimes.includes(x.id)).flatMap((x) => x.interdit)];
  return !interdits.some((t) => tags.has(t)) && r.equip.every((besoin) => besoin.some((e) => prefs.equipements.includes(e)));
}

// Une portion : quantités pour une personne, macros et prix au prorata.
// f agrandit ou réduit les ingrédients au poids ; les pièces ne bougent pas.
function portion(r, f) {
  const ing = r.ing.map(([id, q]) => [id, P[id].u === "u" ? q : Math.round((q * f) / 5) * 5]);
  const m = { kcal: 0, p: 0, g: 0, l: 0, prix: 0 };
  for (const [id, q] of ing) {
    const x = P[id], grammes = x.u === "u" ? q * x.poids : q;
    for (const k of ["kcal", "p", "g", "l"]) m[k] += (x[k] * grammes) / 100;
    m.prix += (q / x.pack) * x.prix;
  }
  if (r.nut) for (const k of ["kcal", "p", "g", "l"]) if (r.nut[k] != null) m[k] = r.nut[k] * f; // macros exactes fournies par une API
  return { ing, ...m };
}

// Choisit la taille de portion la plus proche des objectifs calories et protéines.
function adapter(r, prefs) {
  const cal = CALORIES.find((x) => x.id === prefs.calories), prot = PROTEINES.find((x) => x.id === prefs.proteines);
  const [min, max, minP] = estMatin(r) ? [cal.minMatin, cal.maxMatin, prot.minMatin] : [cal.min, cal.max, prot.min];
  let choix = null;
  for (const f of [1, 0.85, 1.2, 1.4]) {
    const v = portion(r, f), kcal = Math.round(v.kcal);
    const ecart = Math.max(0, min - kcal, kcal - max) / 100 + Math.max(0, minP - Math.round(v.p)) / 5;
    if (!choix || ecart < choix.ecart - 1e-9) choix = { ...v, recette: r, ecart };
  }
  return choix;
}

const MIN_CHOIX = 7;
// Recettes proposables, avec un complément de recettes proches de l'objectif s'il y en a trop peu.
function construirePool(prefs, matin = false) {
  const tous = CATALOGUE.filter((r) => estMatin(r) === matin && estCompatible(r, prefs)).map((r) => adapter(r, prefs)).sort((a, b) => a.ecart - b.ecart);
  const exacts = tous.filter((v) => v.ecart === 0);
  return exacts.length >= MIN_CHOIX ? exacts : tous.slice(0, MIN_CHOIX);
}

// Besoins cumulés de la semaine : { idProduit: { q, plats } }
function cumuler(plan, prefs) {
  const besoins = {};
  for (const id of plan) {
    if (!R[id]) continue;
    for (const [pid, q] of adapter(R[id], prefs).ing) {
      const b = (besoins[pid] = besoins[pid] || { q: 0, plats: [] });
      b.q += q * prefs.personnes;
      if (!b.plats.includes(R[id].nom)) b.plats.push(R[id].nom);
    }
  }
  return besoins;
}
const nbPaquets = (pid, q) => Math.max(1, Math.ceil(q / P[pid].pack - 1e-6));

// Liste de courses en paquets entiers, comme en caisse.
function construireListe(plan, prefs, achats) {
  const lignes = Object.entries(cumuler(plan, prefs)).map(([id, b]) => {
    const paquets = nbPaquets(id, b.q);
    return { produit: P[id], q: b.q, plats: b.plats, paquets, prix: paquets * P[id].prix };
  }).sort((a, b) => a.produit.nom.localeCompare(b.produit.nom, "fr"));
  const acheter = lignes.filter((x) => !x.produit.basique || achats[x.produit.id]);
  return { acheter, placard: lignes.filter((x) => x.produit.basique && !achats[x.produit.id]), total: acheter.reduce((s, x) => s + x.prix, 0) };
}

function attrait(v, prefs, favoris) {
  const r = v.recette, communs = r.tags.filter((t) => prefs.ambiances.includes(t)).length;
  return Math.min(communs, 2) * 3 + (r.af && prefs.equipements.includes("airfryer") ? 2 : 0) + (favoris.includes(r.id) ? 2 : 0) - v.ecart * 2;
}

// Recuit simulé : cherche les repas de la semaine qui plaisent, varient, partagent
// leurs ingrédients et dont le ticket (en paquets entiers) tient dans le budget.
// garde : plan existant dont les cases remplies ne doivent pas bouger (facultatif).
function genererPlan(prefs, achats = {}, favoris = [], garde = null) {
  const matins = prefs.petitDej ? construirePool(prefs, true) : [], repas = construirePool(prefs);
  if (!repas.length) return [];
  const gardes = garde ? [...new Set(garde.filter(Boolean))].map((id) => adapter(R[id], prefs)) : [];
  const idx = {}, prods = [];
  const vs = [...matins, ...repas, ...gardes].map((v) => ({
    id: v.recette.id, temps: v.recette.temps, vedette: v.recette.ing[0][0],
    note: attrait(v, prefs, favoris) + Math.random() * 2.5,
    ing: v.ing.filter(([id]) => !P[id].basique || achats[id]).map(([id, q]) => {
      if (!(id in idx)) { idx[id] = prods.length; prods.push(P[id]); }
      return [idx[id], q * prefs.personnes];
    }),
  }));
  const alea = (n) => Math.floor(Math.random() * n);
  const tirer = (s) => s % 3 ? matins.length + alea(repas.length) : alea(matins.length);
  const debutGardes = matins.length + repas.length;
  const libres = [];
  const depart = () => Array.from({ length: NB_CASES }, (_, s) => {
    if (garde && garde[s]) return debutGardes + gardes.findIndex((v) => v.recette.id === garde[s]);
    return s % 3 || matins.length ? tirer(s) : -1;
  });
  for (let s = 0; s < NB_CASES; s++) if (!(garde && garde[s]) && (s % 3 || matins.length)) libres.push(s);
  if (!libres.length) return garde.slice();
  // Un petit-déjeuner peut revenir plus souvent qu'un plat sans lasser
  const REPET = [0, 0, 2.5, 8, 16], REPET_MATIN = [0, 0, 1, 3.5, 8];
  const evaluer = (etat) => {
    const q = new Float64Array(prods.length), n = new Uint8Array(vs.length);
    let note = 0, cout = 0;
    for (let s = 0; s < NB_CASES; s++) {
      const i = etat[s], k = s % 3;
      if (i < 0) continue;
      const v = vs[i];
      n[i]++; note += v.note;
      for (const [j, x] of v.ing) q[j] += x;
      if (k === 0 && v.temps > 15) note -= 0.8;
      if (k === 1 && v.temps > 25) note -= 0.8;
      if (k === 2) { if (i === etat[s - 1]) note -= 10; else if (v.vedette === vs[etat[s - 1]].vedette) note -= 1; }
      if (s > 2 && i === etat[s - 3]) note -= 1.5;
    }
    for (let i = 0; i < n.length; i++) { const c = n[i]; note -= c < 5 ? (i < matins.length ? REPET_MATIN : REPET)[c] : (i < matins.length ? 8 : 16) + (c - 4) * 9; }
    for (let i = 0; i < q.length; i++) if (q[i]) cout += Math.max(1, Math.ceil(q[i] / prods[i].pack - 1e-6)) * prods[i].prix;
    const trop = cout - prefs.budget;
    // Léger freinage dès 95 % du budget : garde de la marge pour « Changer »
    return note - Math.max(0, cout - prefs.budget * 0.95) * 1.5 - (trop > 0.004 ? 5 + trop * 7 : 0);
  };
  let gagnant = null, max = -Infinity;
  for (let essai = 0; essai < 3; essai++) {
    const etat = depart();
    let e = evaluer(etat);
    if (e > max) { max = e; gagnant = etat.slice(); }
    const N = 1000 * libres.length;
    for (let k = 0; k < N; k++) {
      const T = 12 * Math.pow(0.012, k / N), a = libres[alea(libres.length)], avantA = etat[a];
      let b = -1, avantB;
      if (Math.random() < 0.25) {
        b = libres[alea(libres.length)];
        if ((a % 3 === 0) !== (b % 3 === 0)) continue; // on n'échange pas un matin et un repas
        avantB = etat[b]; etat[a] = avantB; etat[b] = avantA;
      } else etat[a] = tirer(a);
      const e2 = evaluer(etat);
      if (e2 >= e || Math.random() < Math.exp((e2 - e) / T)) { e = e2; if (e > max) { max = e; gagnant = etat.slice(); } }
      else { etat[a] = avantA; if (b >= 0) etat[b] = avantB; }
    }
  }
  return gagnant.map((i) => i < 0 ? null : vs[i].id);
}

// Bouton « Changer » : autre recette compatible du même type (un petit-déjeuner ne
// laisse place qu'à un petit-déjeuner), d'abord parmi celles qui tiennent
// dans le budget (ou sous le total actuel s'il est déjà au-dessus). S'il n'y en a
// plus de nouvelle, la moins chère des autres. dejaVus évite de tourner en rond.
function trouverRemplacant(plan, creneau, prefs, achats, favoris, dejaVus) {
  const actuel = plan[creneau], plafond = Math.max(prefs.budget, construireListe(plan, prefs, achats).total) + 0.001;
  const jour = Math.floor(creneau / 3);
  const options = construirePool(prefs, creneau % 3 === 0).filter((v) => v.recette.id !== actuel).map((v) => {
    const nouveau = plan.slice(); nouveau[creneau] = v.recette.id;
    const fois = plan.filter((id, i) => i !== creneau && id === v.recette.id).length;
    const memeJour = plan.some((id, i) => i !== creneau && Math.floor(i / 3) === jour && id === v.recette.id);
    return { id: v.recette.id, total: construireListe(nouveau, prefs, achats).total, note: attrait(v, prefs, favoris) - fois * 4 - (memeJour ? 10 : 0) };
  });
  const dedans = options.filter((o) => o.total <= plafond).sort((a, b) => b.note - a.note);
  const dehors = options.filter((o) => o.total > plafond).sort((a, b) => a.total - b.total).slice(0, Math.max(0, 5 - dedans.length));
  const ordre = [...dedans, ...dehors];
  return ordre.find((o) => !dejaVus.has(o.id)) || ordre[0] || null;
}

const euros = (n) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const dateFr = (d) => { const [a, m, j] = d.split("-"); return new Date(+a, m - 1, +(j || 1)).toLocaleDateString("fr-FR", { ...(j ? { day: "numeric" } : {}), month: "long", year: "numeric" }); };
const origine = (p) => p.src === "estime" ? "Prix estimé, à vérifier" : `Prix ${p.src === "lidl" || p.src === "lidl2025" ? "officiel" : p.src === "catalogue" ? "catalogue" : "relevé"}, ${dateFr(p.date)}`;
const nombre = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
function quantite(produit, q) {
  if (produit.u === "g") return q >= 1000 ? `${(q / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} kg` : `${nombre(q)} g`;
  if (produit.u === "ml") return q >= 1000 ? `${nombre(q / 1000)} L` : `${nombre(q)} ml`;
  const ent = Math.floor(q + 1e-6), reste = Math.round((q - ent) * 4), frac = ["", "¼", "½", "¾"][reste] || "";
  const piece = produit.piece || "pièce";
  return `${ent || !frac ? ent : ""}${ent && frac ? " " : ""}${frac} ${piece}${q >= 2 && !piece.startsWith("c.") ? "s" : ""}`;
}

const sansAccent = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").toLowerCase();

/* ════════════════════════════════════════════════════════════════════════════
   3. IMPORT DE RECETTES — recipeService
   ────────────────────────────────────────────────────────────────────────────
   Le trajet d'une recette :
     fournisseur (TheMealDB, Spoonacular, ton serveur)
       → recette « brute », au même format pour tous
       → enrichirLidl() : produits Lidl, rayons, prix, portions, tags
       → estCompatible() : régimes, allergies, exclusions, équipement
       → affichage. S'il en manque, la base locale complète.

   Format « brut » attendu d'un fournisseur (ou de ton serveur) :
     { id, titre, photo, lien, matin, portions, temps,
       ingredients: [{ nom: "chicken breast", mesure: "2" }],   // noms en anglais
                    // ou [{ produit: "poulet", q: 300 }]        // identifiant de PRODUITS
       etapes: ["…"], langue: "en" | "fr",
       nut: { kcal, p, g, l } }   // par portion, facultatif
   ════════════════════════════════════════════════════════════════════════════ */

// Ingrédient anglais → produit Lidl. La première ligne qui correspond gagne : les cas
// précis passent avant les cas généraux. null = ignoré (eau, sel, poivre). Un ingrédient
// absent d'ici fait rejeter la recette : sans le connaître, on ne peut garantir ni
// l'absence d'allergène, ni le prix.
const LEXIQUE = [
  [/^(sea |kosher |table |fine |coarse |rock )*salt( and pepper)?$|^((ground |freshly ground |black |white )*pepper|(hot |cold |warm |boiling |lukewarm )*water|ice( cubes)?|salt pepper)$/, null],
  // Noms composés trompeurs, à traiter en premier
  [/peanut butter/, "beurre_cacahuete"], [/coconut (milk|cream)/, "coco"], [/butter ?beans|cannellini|haricot beans|(dried )?white beans|navy beans/, "haricots_blancs"],
  [/egg ?plants?|aubergine/, "aubergine"], [/fish sauce/, "nuoc_mam"], [/soy sauce|soya sauce|tamari/, "soja"], [/worcestershire/, "worcester"],
  [/(sesame).*oil/, "huile_sesame"], [/sesame/, "sesame"], [/olive oil/, "huile"], [/(vegetable|sunflower|rapeseed|canola|corn) oil|^oil$|cooking oil/, "tournesol"],
  [/hot ?sauce|(chilli|chili|cayenne|red pepper) ?(powder|flakes?|pepper)|cayenne|^(red |green |dried |fresh |birds eye )*(chilli|chili|chillies|chilies)s?$|jalapeno|scotch bonnet/, "piment"],
  [/ginger.*(powder|ground)|(ground|dried) ginger/, "gingembre_moulu"], [/ginger/, "gingembre"], [/garlic (powder|granules|salt)/, "ail_poudre"], [/garlic/, "ail"],
  [/onion (powder|salt)/, "ail_poudre", { non: true }], [/spring onions?|scallions?|green onions?/, "oignon_nouveau"], [/onions?|shallots?|challots?/, "oignon"],
  [/(chicken|beef|lamb|veal) (stock|broth|bouillon)/, "bouillon_viande"], [/(vegetable )?(stock|broth|bouillon)( cubes?)?$/, "bouillon", { sauf: /fish|pork|dashi/ }],
  [/ground coriander|coriander seeds?|coriander powder/, "coriandre_moulue"], [/coriander|cilantro/, "coriandre"],
  // Viandes et poissons
  [/ground beef|minced beef|beef mince|lean mince/, "boeuf"], [/(stewing|braising|chuck|beef) ?(steak|beef|brisket|shin|chuck)?$/, "boeuf_mijoter", { sauf: /corned/ }],
  [/chicken (thighs?|legs?|drumsticks?)/, "cuisse"], [/^(boneless |skinless )*chicken( breasts?)?$/, "poulet"], [/turkey (breast|mince|fillet)/, "dinde"],
  [/(ground|minced) pork|pork mince/, "porc_hache"], [/^pork( shoulder| loin| tenderloin)?$/, "porc"], [/^(pork )?sausages?$/, "chipolata"], [/chorizo/, "chorizo"],
  [/bacon|lardons|pancetta/, "lardons"], [/^(cooked |parma )?ham$/, "jambon"],
  [/prawns?|shrimps?/, "crevettes"], [/^(salmon|salmon fillets?)$/, "saumon"], [/^(white fish|cod|haddock|pollock|fish)( fillets?)?$/, "colin"], [/^(canned |tinned )?tuna$/, "thon"],
  // Crémerie et œufs
  [/^(free range |large |medium |beaten )*eggs?( whites?| yolks?)?( beaten)?$/, "oeuf"],
  [/cream cheese|soft cheese/, "fromage_frais"], [/mascarpone/, "mascarpone"], [/creme fraiche|sour cream/, "creme_fraiche"], [/^((double|heavy|whipping|single|thickened) )*cream$/, "creme_entiere"],
  [/greek yogh?urt|natural yogh?urt|^(plain |full fat )?yogh?urt$/, "yaourt_grec"], [/(condensed|evaporated|almond|soya?|oat|butter) ?milk/, null, { non: true }], [/^((whole|semi skimmed|skimmed|full fat) )*milk$/, "lait"],
  [/^((unsalted|salted|melted|softened) )*butter$|^ghee$/, "beurre"], [/parmesan|pecorino/, "parmesan"], [/mozzarella/, "mozzarella"], [/^feta/, "feta"], [/^(gruyere|emmental|swiss cheese)$/, "emmental"], [/cheddar|^(grated )?cheese$|colby|monterey/, "cheddar"],
  // Boulangerie et féculents
  [/bread ?crumbs|panko/, "chapelure"], [/^(white |crusty |stale |sliced |thick )*(bread|toast|bread slices)$/, "pain_mie"], [/(brown|wholemeal|whole wheat|wholegrain|rye) bread/, "pain_complet"], [/baguette|french bread/, "baguette"],
  [/tortillas?$|pita|naan|flat ?bread/, "wrap", { sauf: /corn/ }], [/buns?$|english muffins?/, "pain_burger"], [/puff pastry/, "feuilletee"],
  [/corn ?flour|corn ?starch|^(potato )?starch$/, "maizena"], [/(rice|almond|gram|chickpea|buckwheat|rye|coconut|tapioca) flour/, null, { non: true }], [/flour/, "farine"],
  [/spaghetti|linguine|tagliatelle|fettuccine/, "spaghetti"], [/macaroni|penne|fusilli|rigatoni|farfalle|^pasta$|bucatini/, "pates"], [/^(egg |udon |ramen |dried )?noodles$/, "nouilles"],
  [/^((basmati|jasmine|long grain|white|cooked|brown|paella|arborio|sushi|risotto) )*rice$/, "riz"], [/couscous/, "couscous"], [/^((rolled|porridge|quick|jumbo|instant|ground) )*(oats|oatmeal)$/, "avoine"],
  // Légumes et légumes secs
  [/sweet potato/, "patate_douce"], [/potato(es)?$/, "pdt"], [/chick ?peas?|garbanzo/, "pois_chiches"], [/kidney beans|black beans|pinto beans/, "haricots"], [/lentils?/, "lentilles"], [/green beans|french beans/, "haricots_verts"], [/^(frozen |garden )?peas$/, "petits_pois"],
  [/tomato(es)? (puree|paste)/, "concentre"], [/ketchup/, "ketchup"], [/(chopped|tinned|canned|diced|crushed|plum) tomato|tomato(es)? sauce|passata/, "pulpe"], [/cherry tomato|baby plum/, "tomate_cerise"], [/tomato/, "tomate", { sauf: /sun ?dried/ }],
  [/^(small |large |baby )?carrots?$/, "carotte"], [/courgettes?|zucchini/, "courgette"], [/broccoli/, "brocoli"], [/mushrooms?$/, "champignon", { sauf: /shiitake|oyster|porcini|wood/ }],
  [/^((red|green|yellow|orange|bell|sweet) )+peppers?$/, "poivron"], [/red cabbage/, "chou"], [/^(white |green |savoy )?cabbage$/, "chou_blanc"], [/leeks?/, "poireau"], [/cucumber/, "concombre"], [/^(celery|celery sticks?)$/, "celeri"],
  [/spinach/, "epinards"], [/lettuce/, "salade"], [/avocado/, "avocat"], [/^(sweet ?corn|corn|corn kernels)$/, "mais"], [/olives?$/, "olives"],
  // Fruits
  [/banana/, "banane"], [/apples?$/, "pomme", { sauf: /pine/ }], [/^limes?( juice)?$/, "citron_vert"], [/^lemons?( juice| zest)?$/, "citron"], [/^oranges?( juice| zest)?$/, "orange"], [/raspberr|blueberr|blackberr|mixed berries|strawberr/, "fruits_rouges"], [/raisins|sultanas|currants/, "raisins"],
  // Fruits à coque, sucré
  [/almonds?$/, "amandes"], [/cashew/, "cajou"], [/walnuts?$|pecans?( nuts?)?$/, "noix"], [/peanuts?$/, "cacahuetes"], [/(dark|plain|bittersweet) chocolate|chocolate chips/, "chocolat"], [/\bjam$/, "confiture"],
  [/honey|maple syrup|golden syrup/, "miel"], [/(caster|granulated|brown|icing|powdered|muscovado|demerara|soft|white|cane)? ?sugar$/, "sucre", { sauf: /palm|vanilla/ }],
  [/baking powder|bicarbonate|baking soda/, "levure"], [/yeast/, "levure_boulanger"], [/vanilla/, "vanille"],
  // Condiments, herbes et épices
  [/mustard( powder)?$/, "moutarde"], [/mayonnaise/, "mayo"], [/^((red|white) wine|cider|apple cider|malt|white|rice|distilled|sherry)* ?vinegar$/, "vinaigre"],
  [/paprika/, "paprika"], [/cumin/, "cumin"], [/turmeric/, "curcuma"], [/curry powder|garam masala/, "curry"], [/cinnamon/, "cannelle"], [/nutmeg/, "muscade"], [/allspice|cloves?$|mixed spice/, "quatre_epices"],
  [/bay lea|^bay$/, "laurier"], [/parsley/, "persil"], [/^(fresh |dried )?mint/, "menthe"], [/basil/, "basilic"], [/chives/, "ciboulette"], [/thyme|oregano|rosemary|marjoram|italian seasoning|mixed herbs/, "herbes"],
];

// Repères de conversion en grammes : [par tasse américaine, par pièce]
const REPERES = {
  avoine: [90, 0], farine: [125, 0], maizena: [125, 0], sucre: [200, 0], riz: [185, 0], couscous: [175, 0], chapelure: [110, 0], beurre: [227, 113], emmental: [110, 0], cheddar: [110, 25], parmesan: [100, 0], mozzarella: [115, 125], feta: [150, 200],
  poulet: [140, 170], cuisse: [140, 150], dinde: [140, 170], boeuf: [225, 125], boeuf_mijoter: [225, 200], porc: [225, 180], colin: [200, 130], saumon: [200, 125], crevettes: [150, 12], lardons: [150, 20], thon: [150, 110], chorizo: [130, 100],
  courgette: [130, 250], carotte: [120, 80], pdt: [150, 150], patate_douce: [150, 250], poivron: [150, 180], aubergine: [100, 300], brocoli: [90, 400], champignon: [80, 18], chou: [90, 800], chou_blanc: [90, 900], poireau: [90, 180], concombre: [120, 350], celeri: [100, 45], tomate: [180, 110], tomate_cerise: [150, 15],
  salade: [40, 400], epinards: [40, 0], oignon_nouveau: [60, 15], petits_pois: [140, 0], haricots_verts: [120, 0], mais: [150, 100], olives: [130, 4], coriandre: [16, 1], persil: [30, 1], ciboulette: [30, 1], noix: [110, 4], menthe: [30, 1], gingembre: [100, 15], raisins: [150, 0], amandes: [140, 1], cajou: [135, 1], cacahuetes: [145, 1], chocolat: [170, 0], fruits_rouges: [140, 5],
  oignon: [150, 100], ail: [136, 4], banane: [150, 120], pomme: [120, 150], citron: [240, 60], citron_vert: [240, 60], orange: [240, 200], miel: [330, 8], pain_mie: [45, 25], baguette: [45, 250], nouilles: [100, 85], pates: [100, 0], spaghetti: [100, 0],
};
const FRACTIONS = { "½": ".5", "⅓": ".333", "⅔": ".667", "¼": ".25", "¾": ".75", "⅛": ".125", "⅜": ".375", "⅝": ".625", "⅞": ".875" };
const CUILLERES = /^(tbsps?|tblsp|tbls?|tbs|tablespoons?)\b/, CAFE = /^(tsps?|teaspoons?)\b/;

// « 1 1/2 cups », « 400g/14oz », « 2 large », « to serve » → grammes pour toute la recette
function enGrammes(mesure, p) {
  const m = mesure.toLowerCase().replace(/[½⅓⅔¼¾⅛⅜⅝⅞]/g, (c) => ` 0${FRACTIONS[c]} `).replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) => ` ${a / b} `).replace(/(\d),(\d)/g, "$1.$2").replace(/\s+/g, " ").trim();
  const [tasse, unite] = REPERES[p.id] || [240, 0], piece = p.poids || unite || 0;
  const metrique = m.match(/([\d.]+)\s*(kgs?|g|grams?|gr|ml|cl|l|litres?|liters?)\b/);
  if (metrique) {
    const u = metrique[2], f = u.startsWith("k") || /^l/.test(u) ? 1000 : u === "cl" ? 10 : 1;
    const fois = m.match(/^([\d.]+)\s*x\s/); // « 2 x 400g tins »
    return +metrique[1] * f * (fois ? +fois[1] : 1);
  }
  const nb = m.match(/^(?:juice of |zest of |zest and juice of |grated zest of )?([\d.]+)(?:\s*(?:-|to|–)\s*([\d.]+)|\s+(0?\.\d+))?\s*(.*)$/);
  const n = nb ? (nb[2] ? (+nb[1] + +nb[2]) / 2 : +nb[1] + (nb[3] ? +nb[3] : 0)) : 1, reste = nb ? nb[4] : m;
  if (/^(pounds?|lbs?)\b/.test(reste)) return n * 454;
  if (/^(ounces?|oz|fl oz)\b/.test(reste)) return n * 28;
  if (/^cups?\b/.test(reste)) return n * tasse;
  if (CUILLERES.test(reste)) return n * (p.piece === "c. à soupe" ? p.poids : tasse / 16);
  if (CAFE.test(reste)) return n * (p.piece === "c. à café" ? p.poids : p.piece === "c. à soupe" ? p.poids / 3 : tasse / 48);
  if (/^(quarts?)\b/.test(reste)) return n * 950;
  if (/^(cans?|tins?|jars?|packets?|packs?|bags?|pots?|tubs?)\b/.test(reste)) return n * (p.u === "u" ? p.poids * p.pack : Math.min(p.pack, 400));
  if (/pinch|dash|sprinkl|drops?|dusting/.test(m)) return n * 0.5;
  if (/splash|drizzle/.test(m)) return n * 5;
  if (/knob/.test(m)) return n * 15;
  if (/handful|bunch/.test(m)) return n * 25;
  if (/sprigs?|leaves|leaf/.test(m)) return n * (p.id === "laurier" ? p.poids : 1);
  if (/slices?|strips?|florets?|rashers?/.test(reste) && (!piece || piece > 60)) return n * 25;
  if (nb && piece) return n * piece;
  if (nb) return n * 100; // nombre sans unité connue
  return p.basique ? p.poids || 10 : tasse <= 30 ? 8 : /garnish|serve|topping|taste|sprinkl/.test(m) ? 20 : piece || 30;
}

const nettoyer = (s) => sansAccent(s).replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
// { ok, produit } : produit = null si l'ingrédient est ignoré, ok = false s'il est inconnu
function reconnaitre(nom) {
  const n = nettoyer(nom);
  for (const [motif, id, opt = {}] of LEXIQUE) if (motif.test(n) && !(opt.sauf && opt.sauf.test(n))) return { ok: !opt.non, produit: id ? P[id] : null };
  return { ok: false };
}

// Filet de sécurité : allergènes cités dans le titre ou les étapes sans être dans la liste.
// Mieux vaut écarter une recette de trop que laisser passer un aliment exclu.
const ALERTES = [
  [/\bpeanuts?\b/, ["arachide"]], [/\b(almonds?|cashews?|walnuts?|hazelnuts?|pecans?|pistachios?|nuts)\b/, ["coque"]], [/\b(sesame|tahini)\b/, ["sesame"]],
  [/\b(prawns?|shrimps?|crab|lobster|mussels?|squid|clams?|seafood)\b/, ["fruits_de_mer"]], [/\b(fish|salmon|tuna|cod|haddock|anchov(y|ies))\b/, ["poisson"]],
  [/\b(bacon|ham|pork|chorizo|sausages?|lard)\b/, ["viande", "porc"]], [/\bbeef(?! tomato)\b/, ["viande", "boeuf"]], [/\b(chicken|turkey|lamb|duck|meat)\b/, ["viande"]],
  [/\b(milk|cream|cheese|yogh?urt|butter)\b/, ["lait"]], [/\beggs?\b(?! ?plants?)/, ["oeuf"]], [/\b(\w*bread\w*|flour|pasta|noodles|toast|couscous|soy sauce)\b/, ["gluten"]], [/\bmushrooms?\b/, ["champignon"]], [/\bcoconut\b/, ["coco"]],
];

function lireEtapes(texte) {
  const propre = (x) => x.replace(/^\s*(step\s*\d+|\d+[.)]|▢|[-•*])\s*:?\s*/i, "").trim();
  let l = texte.split(/\r?\n+/).map(propre).filter((x) => x.length > 12);
  if (l.length < 3) { // un seul bloc : deux phrases par étape
    const phrases = l.join(" ").replace(/([.!?])\s+(?=[A-Z])/g, "$1\n").split("\n"); l = [];
    for (let i = 0; i < phrases.length; i += 2) l.push(phrases.slice(i, i + 2).join(" "));
  }
  if (l.length > 12) { // trop haché : on regroupe
    const n = Math.ceil(l.length / 10);
    l = l.reduce((r, x, i) => { if (i % n) r[r.length - 1] += ` ${x}`; else r.push(x); return r; }, []);
  }
  return l;
}
// Temps total : préparation des ingrédients, durées écrites dans les étapes, et un temps
// type pour chaque cuisson citée sans durée. Le repos de plusieurs heures est à part (REPOS).
const REPOS = /overnight|the (day|night) before|(few|several|couple of|\d+|two|three|four|six|eight|twelve|twenty-four)(\s*(-|–|to)\s*\d+)? hours? [^.]{0,20}(fridge|before)|(marinat|chill|refrigerat|soak|rest\b|rise|leave)[^.]{0,60}(overnight|hours)|(overnight|hours)[^.]{0,40}(marinat|chill|refrigerat|soak)/i;
const NOMBRES = { "half an": ".5", "half a": ".5", an: "1", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", eight: "8", ten: "10", fifteen: "15", twenty: "20", thirty: "30", forty: "40" };
function estimerTemps(texte, nbIngredients = 8) {
  const phrases = texte.toLowerCase().replace(/[½¼¾⅓⅔]/g, (c) => FRACTIONS[c]).replace(/(\d) +1\/2\b/g, "$1.5")
    .replace(/\b(half an?|an|one|two|three|four|five|six|eight|ten|fifteen|twenty|thirty|forty)(?=( more| further| additional)? (hours?|minutes?|mins?)\b)/g, (m) => NOMBRES[m]).split(/[.!?;](?!\d)\s*/);
  let ecrit = 0, estime = 0;
  for (const p of phrases) {
    if (REPOS.test(p)) continue;
    let t = 0;
    for (const m of p.matchAll(/(\d*\.?\d+)(?:\s*(?:-|–|to|or)\s*(\d*\.?\d+))?[\s-]*(?:more |further |additional )?(hours?|hrs?|minutes?|mins?)\b/g)) t += +(m[2] || m[1]) * (m[3].startsWith("h") ? 60 : 1);
    if (t) ecrit += t;
    else if (/\b(bake|roast)\b/.test(p) && !/\b(tray|sheet|tin|dish|powder|soda)\b/.test(p)) estime += 25;
    else if (/\b(simmer|braise|stew)\b/.test(p) || /\b(cook|boil)\b.*\b(until|till)\b.*\b(tender|soft|done|cooked)/.test(p)) estime += 12;
    else if (/\b(cook|boil|fry|saute|sauté|brown|grill|toast|melt)\b/.test(p)) estime += 4;
  }
  return Math.max(10, Math.round((3 + Math.min(nbIngredients, 15) + ecrit + Math.min(estime, 40)) / 5) * 5);
}

// Recette brute → recette LidlPlan, ou null si elle n'est pas exploitable.
function enrichirLidl(b) {
  const cumul = {}, texte = `${b.titre}. ${b.etapes.join(" ")}`.toLowerCase()
    .replace(/coconut (milk|cream)/g, "coconut").replace(/(peanut|almond) butter/g, "$1").replace(/butter ?beans/g, "beans"); // pas des laitages
  for (const x of b.ingredients) {
    const { ok, produit } = x.produit ? { ok: !!P[x.produit], produit: P[x.produit] } : reconnaitre(x.nom);
    if (!ok) return null;
    if (!produit) continue;
    const g = x.produit ? x.q * (produit.poids || 1) : enGrammes(x.mesure || "", produit);
    if (!(g > 0)) return null;
    cumul[produit.id] = (cumul[produit.id] || 0) + g;
  }
  // Bouillon donné en volume : un cube pour 50 cl
  for (const id of ["bouillon", "bouillon_viande"]) if (cumul[id] > 40) cumul[id] /= 50;
  // Huile de friture : on n'en absorbe qu'une petite partie
  for (const id of ["huile", "tournesol"]) if (cumul[id] > 70) cumul[id] = 70;
  const ids = Object.keys(cumul);
  if (ids.filter((id) => !P[id].basique).length < 2 || b.etapes.length < 1) return null;

  // TheMealDB ne donne pas le nombre de portions : on le déduit des calories totales
  const kcalTotal = ids.reduce((s, id) => s + (P[id].kcal * cumul[id]) / 100, 0);
  // et de la viande ou du poisson, pour ne jamais dépasser environ 180 g de viande ni 650 g d'assiette par personne.
  const viande = ids.reduce((s, id) => s + (P[id].rayon === "viande" || ["colin", "saumon"].includes(id) ? cumul[id] : 0), 0);
  const masse = ids.reduce((s, id) => s + cumul[id], 0);
  const portions = b.portions || Math.min(16, Math.max(1, Math.round(kcalTotal / (b.matin ? 420 : 680)), Math.ceil(viande / 180), Math.ceil(masse / 650)));
  const ing = ids.map((id) => {
    const p = P[id], q = cumul[id] / portions;
    // 3 c. à café d'une même épice au plus : au-delà, la mesure d'origine était un bouquet
    return [id, p.u === "u" ? Math.min(p.basique && p.piece === "c. à café" ? 3 : 99, Math.max(0.25, Math.round((q / p.poids) * 4) / 4)) : Math.max(5, Math.round(q / 5) * 5)];
  }).sort((a, c) => (P[a[0]].basique ? 1 : 0) - (P[c[0]].basique ? 1 : 0) || P[c[0]].prix / P[c[0]].pack * c[1] - P[a[0]].prix / P[a[0]].pack * a[1]);

  const r = {
    id: `api-${b.id}`, source: "api", nom: b.titre, photo: /^https:\/\//.test(b.photo || "") ? b.photo : "", lien: b.lien, langue: b.langue || "en",
    temps: b.temps || estimerTemps(b.etapes.join(" "), b.ingredients.length), ing, etapes: b.etapes,
    tagsTexte: [...new Set(ALERTES.filter(([m]) => m.test(texte)).flatMap(([, t]) => t))],
    vo: b.ingredients.filter((x) => x.nom).map((x) => `${(x.mesure || "").trim()} ${x.nom}`.trim()),
  };
  if (b.matin) r.repas = "matin";
  if (REPOS.test(b.etapes.join(" "))) r.repos = true;
  if (b.nut) r.nut = b.nut;
  // Appareils déduits des étapes
  const four = /\b(oven|bake|baked|roast|roasted|roasting)\b/.test(texte), plaque = /\b(pan|fry|fried|boil|boiling|simmer|saute|sauté|wok|skillet|saucepan|heat|griddle|hob)\b/.test(texte);
  r.equip = [...(four ? [["four"]] : []), ...(plaque || !four ? [["plaque"]] : [])];
  const v = portion(r, 1);
  // Garde-fou : une conversion ratée donne des chiffres absurdes, on écarte
  if (v.kcal < (b.matin ? 150 : 250) || v.kcal > 1100 || v.prix > 7 || r.temps > 150 || (cumul.sucre || 0) / portions > 40) return null;
  const legumes = ing.reduce((s, [id, q]) => s + (P[id].rayon === "legumes" ? q * (P[id].poids || 1) : 0), 0);
  r.tags = [r.temps <= 25 && !r.repos && "rapide", v.p >= (b.matin ? 15 : 30) && "proteine", legumes >= (b.matin ? 80 : 180) && v.kcal < 650 && "healthy", !b.matin && "monde", v.l > v.kcal * 0.045 && "gourmand"].filter(Boolean).slice(0, 3);
  if (!r.tags.length) r.tags = ["gourmand"];
  return r;
}

/* ── Appels réseau ───────────────────────────────────────────────────────── */
async function lireJson(url, delai = 8000) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), delai);
  try {
    const rep = await fetch(url, { signal: stop.signal });
    if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
    return await rep.json();
  } finally { clearTimeout(t); }
}
const melanger = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const FR_EN = { poulet: "chicken", boeuf: "beef", porc: "pork", saumon: "salmon", crevette: "prawn", crevettes: "prawn", poisson: "fish", thon: "tuna", dinde: "turkey", riz: "rice", pates: "pasta", nouilles: "noodle", soupe: "soup", salade: "salad", oeuf: "egg", oeufs: "egg", "pois chiches": "chickpea", lentilles: "lentil", haricots: "bean", champignon: "mushroom", champignons: "mushroom", "pomme de terre": "potato", "pommes de terre": "potato", aubergine: "aubergine", fromage: "cheese", tomate: "tomato", legumes: "vegetable", gratin: "bake", ragout: "stew", tourte: "pie", crepe: "pancake", crepes: "pancake", pancakes: "pancake", avoine: "oat", banane: "banana", pain: "bread", tartine: "toast" };
const enAnglais = (t) => FR_EN[sansAccent(t.trim())] || t.trim();

// Un fournisseur : actif() dit s'il est configuré, chercher() renvoie des recettes brutes.
const FOURNISSEURS = {
  themealdb: {
    actif: () => !!API_KEYS.themealdb,
    url: (chemin) => `https://www.themealdb.com/api/json/v1/${API_KEYS.themealdb}/${chemin}`,
    brute: (m, matin) => ({
      id: m.idMeal, titre: m.strMeal.trim(), photo: m.strMealThumb, lien: `https://www.themealdb.com/meal/${m.idMeal}`, matin, langue: "en",
      ingredients: Array.from({ length: 20 }, (_, i) => ({ nom: (m[`strIngredient${i + 1}`] || "").trim(), mesure: m[`strMeasure${i + 1}`] || "" })).filter((x) => x.nom),
      etapes: lireEtapes(m.strInstructions || ""),
    }),
    async chercher({ matin, texte, prefs, connus }) {
      const u = this.url, complets = {}, aLire = new Set();
      const lire = async (chemin) => (await lireJson(u(chemin))).meals || [];
      let demandes;
      if (texte) demandes = [`search.php?s=${encodeURIComponent(enAnglais(texte))}`, `filter.php?i=${encodeURIComponent(enAnglais(texte).replace(/ /g, "_"))}`];
      else if (matin) demandes = ["filter.php?c=Breakfast", "search.php?s=pancake", "search.php?s=porridge", "search.php?s=toast", "search.php?s=omelette", "search.php?s=egg"];
      else {
        const vege = prefs.regimes.includes("vegetarien"), peche = prefs.regimes.includes("pescetarien");
        const cats = vege ? ["Vegetarian", "Vegan", "Side"] : peche ? ["Seafood", "Vegetarian", "Vegan"] : melanger(["Chicken", "Beef", "Pasta", "Vegetarian", "Seafood", "Pork"]).slice(0, 3);
        demandes = cats.map((c) => `filter.php?c=${c}`);
      }
      const rep = await Promise.allSettled(demandes.map(lire));
      if (rep.every((x) => x.status === "rejected")) throw rep[0].reason;
      for (const m of rep.flatMap((x) => x.status === "fulfilled" ? x.value : [])) {
        if (connus.has(m.idMeal)) continue;
        if (m.strInstructions) complets[m.idMeal] = m; else aLire.add(m.idMeal);
      }
      for (const id of Object.keys(complets)) aLire.delete(id);
      // filter.php ne donne que le titre : on va chercher le détail, 24 plats au plus
      const details = await Promise.allSettled(melanger([...aLire]).slice(0, 24).map((id) => lire(`lookup.php?i=${id}`)));
      const tous = [...Object.values(complets), ...details.flatMap((x) => x.status === "fulfilled" ? x.value : [])];
      const ecarte = matin ? /soup|curry|noodle|salad|burger|stew|chicken|beef|pork|eggplant/i : /$^/;
      return tous.filter((m) => !ecarte.test(m.strMeal) && (matin || !["Dessert", "Breakfast"].includes(m.strCategory))).map((m) => this.brute(m, matin));
    },
  },
  // Macros exactes par portion. S'active dès que API_KEYS.spoonacular est rempli.
  spoonacular: {
    actif: () => !!API_KEYS.spoonacular,
    async chercher({ matin, texte, connus }) {
      const q = new URLSearchParams({ apiKey: API_KEYS.spoonacular, number: "10", sort: "random", type: matin ? "breakfast" : "main course", addRecipeInformation: "true", addRecipeNutrition: "true", fillIngredients: "true", instructionsRequired: "true", ...(texte ? { query: enAnglais(texte) } : {}) });
      const j = await lireJson(`https://api.spoonacular.com/recipes/complexSearch?${q}`);
      const macro = (r, n) => ((r.nutrition && r.nutrition.nutrients) || []).filter((x) => x.name === n).map((x) => x.amount)[0];
      return (j.results || []).filter((r) => !connus.has(`sp${r.id}`)).map((r) => ({
        id: `sp${r.id}`, titre: r.title, photo: r.image, lien: r.sourceUrl, matin, langue: "en", portions: r.servings, temps: r.readyInMinutes,
        ingredients: (r.extendedIngredients || []).map((x) => ({ nom: x.nameClean || x.name, mesure: `${x.measures.metric.amount} ${x.measures.metric.unitShort}` })),
        etapes: (r.analyzedInstructions || []).flatMap((x) => x.steps.map((e) => e.step)),
        nut: { kcal: macro(r, "Calories"), p: macro(r, "Protein"), g: macro(r, "Carbohydrates"), l: macro(r, "Fat") },
      }));
    },
  },
  // Ton propre serveur (Marmiton, Lidl Cuisine…) : GET {API_SERVEUR}?matin=1&q=curry
  // Il renvoie un tableau JSON de recettes au format « brut » décrit plus haut.
  serveur: {
    actif: () => !!API_SERVEUR,
    async chercher({ matin, texte, connus }) {
      const j = await lireJson(`${API_SERVEUR}?${new URLSearchParams({ matin: matin ? "1" : "0", q: texte || "" })}`);
      return j.filter((b) => b && b.id && b.titre && Array.isArray(b.ingredients) && Array.isArray(b.etapes) && !connus.has(String(b.id))).map((b) => ({ ...b, matin }));
    },
  },
};

const MAX_IMPORT = 6, MAX_CATALOGUE = 60;
const recipeService = {
  // Recettes déjà lues pendant cette visite : une nouvelle recherche en propose d'autres
  lues: new Set(),
  /* Renvoie toujours un résultat, jamais d'erreur :
     { importees: recettes API compatibles, secours: recettes locales, panne: bool } */
  async chercher({ matin, texte = "", prefs, plan }) {
    const connus = new Set([...(texte ? [] : this.lues), ...CATALOGUE.map((r) => String(r.mealdb || r.id.replace(/^(api|themealdb)-/, "")))]);
    const actifs = Object.values(FOURNISSEURS).filter((f) => f.actif());
    const rep = await Promise.allSettled(actifs.map((f) => f.chercher({ matin, texte, prefs, connus })));
    const brutes = rep.flatMap((x) => x.status === "fulfilled" ? x.value : []);
    const importees = [];
    for (const b of melanger(brutes)) {
      if (importees.length >= MAX_IMPORT) break;
      this.lues.add(String(b.id));
      let r = null;
      try { r = enrichirLidl(b); } catch (_) { /* recette mal formée : ignorée */ }
      if (r && estCompatible(r, prefs) && !importees.some((x) => x.id === r.id)) importees.push(r);
    }
    // Recettes locales compatibles, absentes du plan : en secours, ou quand on cherche un mot
    const mot = sansAccent(texte.trim());
    const local = !mot && importees.length >= 3 ? [] : melanger(RECETTES.filter((r) => estMatin(r) === matin && estCompatible(r, prefs) && !plan.includes(r.id)));
    const trouves = mot ? local.filter((r) => sansAccent(`${r.nom} ${r.ing.map(([id]) => P[id].nom).join(" ")}`).includes(mot)) : local;
    return { importees, secours: trouves.slice(0, mot ? 20 : 5 - importees.length), total: mot ? trouves.length : 0, panne: rep.every((x) => x.status === "rejected") };
  },
};

/* ════════════════════════════════════════════════════════════════════════════
   4. INTERFACE
   ════════════════════════════════════════════════════════════════════════════ */
const STYLES = `
.lp{font-family:Figtree,ui-sans-serif,system-ui,sans-serif;color:#111827;-webkit-font-smoothing:antialiased}
.lp button,.lp input{font-family:inherit}
.lp :focus-visible{outline:3px solid #0050AA;outline-offset:2px}
.lp input[type=range]{accent-color:#1E5C3A}
.lp .num{font-variant-numeric:tabular-nums}
@keyframes lp-chute{0%{transform:translateY(-70px) rotate(-12deg);opacity:0}25%{opacity:1}55%,100%{transform:translateY(0) rotate(0);opacity:1}}
@keyframes lp-panier{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}
@keyframes lp-entree{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.lp .chute{animation:lp-chute 1.25s cubic-bezier(.3,.9,.4,1) infinite both}
@keyframes lp-tour{to{transform:rotate(360deg)}}
.lp .tourne{animation:lp-tour 1s linear infinite}
.lp .panier{animation:lp-panier 1.25s ease-in-out infinite}
.lp .entree{animation:lp-entree .25s ease-out}
@media(prefers-reduced-motion:reduce){.lp *{animation:none!important;transition:none!important}}
`;
const COQUE = "relative mx-auto w-full max-w-md bg-[#FAF9F6] min-h-[100dvh] shadow-[0_0_40px_rgba(17,24,39,0.10)]";
const BARRE = "fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-[#E5E7EB] z-20";
const BTN = "w-full min-h-[52px] rounded-2xl bg-[#1E5C3A] text-white font-bold text-[17px] flex items-center justify-center gap-2 px-5 transition-colors hover:bg-[#174a2e] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]";
const ROND = "h-11 w-11 shrink-0 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center hover:bg-[#F3F4F6]";
const CARTE = "bg-white border border-[#E5E7EB] rounded-2xl";

function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-extrabold text-xl tracking-tight">
      <span className="h-9 w-9 rounded-xl bg-[#1E5C3A] text-[#FEF08A] flex items-center justify-center"><ShoppingBasket size={20} aria-hidden="true" /></span>
      <span><span className="text-[#0050AA]">Lidl</span><span className="text-[#1E5C3A]">Plan</span></span>
    </span>
  );
}

// Photo locale → Unsplash → illustration SVG
function Photo({ recette, className = "" }) {
  const sources = !recette.photo ? [] : recette.source === "api" ? [recette.photo] : [`${DOSSIER_PHOTOS}${recette.id}.jpg`, urlPhoto(recette.photo)];
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [recette.id]);
  if (sources[i]) return <img src={sources[i]} alt="" loading="lazy" onError={() => setI(i + 1)} className={`object-cover bg-[#E8EFE9] ${className}`} />;
  const teinte = [...recette.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 3;
  const [fond, plat] = [["#DCEBDF", "#1E5C3A"], ["#FEF3B0", "#C27803"], ["#DCE9F7", "#0050AA"]][teinte];
  return (
    <svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <rect width="160" height="110" fill={fond} />
      <ellipse cx="80" cy="63" rx="46" ry="38" fill="#00000014" /><circle cx="80" cy="56" r="40" fill="#fff" /><circle cx="80" cy="56" r="28" fill={fond} />
      <path d="M60 60c4-18 36-20 40-2 1 14-38 18-40 2Z" fill={plat} /><circle cx="72" cy="50" r="6" fill="#fff" opacity=".75" /><circle cx="90" cy="62" r="4" fill="#fff" opacity=".6" />
      <path d="M22 28v54M16 28v14c0 8 12 8 12 0V28M138 28c-8 6-8 24 0 28v26" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Choix({ actif, onClick, icone: Icone, titre, desc, radio, disabled }) {
  return (
    <button type="button" role={radio ? "radio" : "checkbox"} aria-checked={actif} disabled={disabled} onClick={onClick}
      className={`w-full min-h-[68px] text-left rounded-2xl border p-4 flex items-center gap-3 transition-colors disabled:opacity-55 ${actif ? "bg-[#EDF5EF] border-[#1E5C3A] ring-1 ring-[#1E5C3A]" : "bg-white border-[#E5E7EB] hover:border-[#9CA3AF]"}`}>
      {Icone && <span className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center ${actif ? "bg-[#1E5C3A] text-white" : "bg-[#F3F4F6] text-[#374151]"}`}><Icone size={20} aria-hidden="true" /></span>}
      <span className="flex-1 min-w-0"><span className="block font-bold text-[16px] leading-tight">{titre}</span>{desc && <span className="block text-[14px] text-[#5B6472] mt-0.5 leading-snug">{desc}</span>}</span>
      <span className={`h-6 w-6 shrink-0 border-2 flex items-center justify-center ${radio ? "rounded-full" : "rounded-md"} ${actif ? "bg-[#1E5C3A] border-[#1E5C3A] text-white" : "border-[#C4C9D1]"}`}>{actif && <Check size={15} strokeWidth={3.5} aria-hidden="true" />}</span>
    </button>
  );
}

const niveauBudget = (p) => {
  const parTete = p.budget / p.personnes, [bas, moyen, haut] = p.petitDej ? [30, 47, 68] : [24, 40, 60];
  if (parTete < bas) return { nom: "Budget très serré", cls: "bg-[#FDE8E8] text-[#9B1C1C]", aide: `C'est peu pour ${nbRepas(p)} repas. On cherchera le plan le moins cher possible, sans garantir de rester dessous.` };
  if (parTete < moyen) return { nom: "Budget serré", cls: "bg-[#FEF08A] text-[#5F4500]", aide: "Faisable : certains plats reviendront pour finir les paquets entamés." };
  if (parTete < haut) return { nom: "Budget équilibré", cls: "bg-[#DDF0E2] text-[#1E5C3A]", aide: "De quoi varier presque tous les repas." };
  return { nom: "Budget confort", cls: "bg-[#DCE9F7] text-[#003F87]", aide: "Aucun compromis : viande, poisson et des plats différents à chaque repas." };
};
const bascule = (liste, x) => liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x];

/* ── Étapes de l'onboarding, réutilisées dans l'onglet Préférences ───────── */
function EtapeMagasin({ prefs, maj }) {
  return (
    <div role="radiogroup" aria-label="Magasin" className="space-y-3">
      <div className="relative rounded-2xl overflow-hidden h-44">
        <Photo recette={R["power-bowl"]} className="absolute inset-0 h-full w-full" />
        <span className="absolute left-3 bottom-3 rounded-full bg-[#FEF08A] text-[#5F4500] font-bold text-[14px] px-3 py-1.5">{nbRepas(prefs)} repas, une seule liste</span>
      </div>
      <Choix radio actif={prefs.enseigne === "lidl"} onClick={() => maj({ enseigne: "lidl" })} icone={Store} titre="Lidl" desc="Catalogue complet, rayon par rayon" />
      <Choix radio actif={prefs.enseigne === "lidlplus"} onClick={() => maj({ enseigne: "lidlplus" })} icone={BadgeCheck} titre="Lidl avec Lidl Plus" desc="On te rappelle de scanner ta carte en caisse" />
      <Choix radio disabled actif={false} icone={Store} titre="Une autre enseigne" desc="Pas de catalogue : LidlPlan ne couvre que Lidl France" />
    </div>
  );
}
function EtapePersonnes({ prefs, maj }) {
  const n = prefs.personnes;
  const b = "h-16 w-16 rounded-full bg-[#1E5C3A] text-white flex items-center justify-center disabled:bg-[#E5E7EB] disabled:text-[#6B7280]";
  return (
    <div className={`${CARTE} p-6 text-center`}>
      <div className="flex items-center justify-between">
        <button type="button" className={b} aria-label="Une personne de moins" disabled={n <= 1} onClick={() => maj({ personnes: n - 1 })}><Minus aria-hidden="true" /></button>
        <span className="num text-7xl font-extrabold" aria-live="polite">{n}</span>
        <button type="button" className={b} aria-label="Une personne de plus" disabled={n >= 6} onClick={() => maj({ personnes: n + 1 })}><Plus aria-hidden="true" /></button>
      </div>
      <p className="mt-5 text-lg font-bold">{["Je suis tout seul", "On est deux", "On est trois", "On est quatre", "On est cinq", "On est six"][n - 1]}</p>
      <div className="mt-4 flex justify-center gap-1.5 text-[#1E5C3A]" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <User key={i} size={26} className={i < n ? "" : "text-[#D1D5DB]"} fill={i < n ? "currentColor" : "none"} />)}</div>
    </div>
  );
}
function EtapeBudget({ prefs, maj }) {
  const niv = niveauBudget(prefs);
  return (
    <div className="space-y-3">
    <Choix actif={prefs.petitDej} onClick={() => maj({ petitDej: !prefs.petitDej })} icone={Coffee} titre="Petits-déjeuners inclus" desc={prefs.petitDej ? "21 repas : matin, midi et soir" : "14 repas : midi et soir seulement"} />
    <div className={`${CARTE} p-6`}>
      <p className="text-center"><span className="num text-6xl font-extrabold">{prefs.budget} €</span><span className="text-[#5B6472] text-lg"> / semaine</span></p>
      <p className="text-center mt-3"><span className={`inline-block rounded-full px-3 py-1 text-[14px] font-bold ${niv.cls}`}>{niv.nom}</span></p>
      <input id="budget" type="range" min="25" max="200" step="5" value={prefs.budget} aria-label="Budget par semaine" aria-valuetext={`${prefs.budget} euros par semaine`} onChange={(e) => maj({ budget: +e.target.value })} className="w-full h-11 mt-4 cursor-pointer" />
      <div className="flex justify-between text-[14px] text-[#5B6472] num"><span>25 €</span><span>200 €</span></div>
      <p className="mt-5 pt-4 border-t border-[#E5E7EB] text-[15px] leading-snug"><b className="num">{euros(prefs.budget / prefs.personnes / nbRepas(prefs))}</b> par personne et par repas. {niv.aide}</p>
    </div>
    </div>
  );
}
function EtapeAmbiance({ prefs, maj }) {
  const plein = prefs.ambiances.length >= 3;
  return (
    <div className="space-y-3">
      <p className="text-[14px] text-[#5B6472]" aria-live="polite">{prefs.ambiances.length} sur 3 choisies</p>
      {AMBIANCES.map((a) => { const on = prefs.ambiances.includes(a.id); return <Choix key={a.id} actif={on} disabled={plein && !on} onClick={() => maj({ ambiances: bascule(prefs.ambiances, a.id) })} icone={a.icone} titre={a.nom} desc={a.desc} />; })}
    </div>
  );
}
function EtapeRegime({ prefs, maj }) {
  return (
    <div className="space-y-3">
      {REGIMES.map((r) => <Choix key={r.id} actif={r.id === "aucun" ? !prefs.regimes.length : prefs.regimes.includes(r.id)} onClick={() => maj({ regimes: r.id === "aucun" ? [] : bascule(prefs.regimes, r.id) })} icone={r.icone} titre={r.nom} desc={r.desc} />)}
      <p className="text-[14px] text-[#5B6472] leading-snug pt-1">En cas d'allergie, vérifie toujours l'étiquette : les recettes des produits changent et des traces sont possibles.</p>
    </div>
  );
}
const listeRadio = (options, cle, nom) => ({ prefs, maj }) => (
  <div role="radiogroup" aria-label={nom} className="space-y-3">{options.map((o) => <Choix key={o.id} radio actif={prefs[cle] === o.id} onClick={() => maj({ [cle]: o.id })} titre={o.nom} desc={o.desc} />)}</div>
);
function EtapeExclusions({ prefs, maj }) {
  const [rech, setRech] = useState("");
  const groupes = EXCLUSIONS.map((c) => ({ ...c, items: c.items.filter(([, n]) => sansAccent(n).includes(sansAccent(rech.trim()))) })).filter((c) => c.items.length);
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Rechercher un aliment</span>
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]" aria-hidden="true" />
        <input id="recherche-exclusion" type="search" value={rech} onChange={(e) => setRech(e.target.value)} placeholder="Rechercher un aliment" className="w-full h-[52px] rounded-2xl border border-[#C4C9D1] bg-white pl-12 pr-4 text-[16px] placeholder:text-[#6B7280]" />
      </label>
      {prefs.exclusions.length > 0 && <p className="mt-3 text-[14px] text-[#5B6472]">{prefs.exclusions.length} aliment{prefs.exclusions.length > 1 ? "s" : ""} écarté{prefs.exclusions.length > 1 ? "s" : ""} <button type="button" onClick={() => maj({ exclusions: [] })} className="ml-2 underline font-semibold text-[#1E5C3A] min-h-[32px]">Tout remettre</button></p>}
      {groupes.map((c) => (
        <fieldset key={c.cat} className="mt-5">
          <legend className="font-bold mb-2.5">{c.cat}</legend>
          <div className="flex flex-wrap gap-2">{c.items.map(([id, nom]) => { const on = prefs.exclusions.includes(id); return (
            <button key={id} type="button" aria-pressed={on} onClick={() => maj({ exclusions: bascule(prefs.exclusions, id) })} className={`min-h-[44px] rounded-full border px-4 text-[15px] font-semibold inline-flex items-center gap-1.5 ${on ? "bg-[#1E5C3A] border-[#1E5C3A] text-white" : "bg-white border-[#D1D5DB] hover:border-[#6B7280]"}`}>{on && <Ban size={16} aria-hidden="true" />}{nom}</button>); })}</div>
        </fieldset>
      ))}
      {!groupes.length && <p className="mt-6 text-[#5B6472]">Aucun aliment trouvé pour « {rech} ». Essaie un nom plus court.</p>}
    </div>
  );
}
function EtapeEquipement({ prefs, maj }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {EQUIPEMENTS.map(({ id, nom, icone: Icone }) => { const on = prefs.equipements.includes(id); return (
        <button key={id} type="button" role="checkbox" aria-checked={on} onClick={() => maj({ equipements: bascule(prefs.equipements, id) })} className={`relative min-h-[124px] rounded-2xl border p-4 flex flex-col justify-between text-left ${on ? "bg-[#EDF5EF] border-[#1E5C3A] ring-1 ring-[#1E5C3A]" : "bg-white border-[#E5E7EB] hover:border-[#9CA3AF]"}`}>
          <Icone size={32} strokeWidth={1.75} className={on ? "text-[#1E5C3A]" : "text-[#374151]"} aria-hidden="true" />
          <span className="font-bold leading-tight">{nom}</span>
          {on && <span className="absolute top-3 right-3 h-6 w-6 rounded-full bg-[#1E5C3A] text-white flex items-center justify-center"><Check size={15} strokeWidth={3.5} aria-hidden="true" /></span>}
        </button>); })}
      {!prefs.equipements.length && <p className="col-span-2 text-[14px] text-[#5B6472]">Choisis au moins un appareil pour continuer.</p>}
    </div>
  );
}
const noms = (liste, ids) => liste.filter((x) => ids.includes(x.id)).map((x) => x.nom).join(", ");
const ETAPES = [
  { id: "magasin", nom: "Magasin", titre: "Où fais-tu tes courses ?", aide: "On cale les produits et les prix sur ton magasin.", C: EtapeMagasin, resume: (p) => p.enseigne === "lidlplus" ? "Lidl avec Lidl Plus" : "Lidl" },
  { id: "personnes", nom: "Personnes", titre: "Tu cuisines pour combien ?", aide: "Les quantités s'adaptent à chaque recette.", C: EtapePersonnes, resume: (p) => `${p.personnes} personne${p.personnes > 1 ? "s" : ""}` },
  { id: "budget", nom: "Budget & repas", titre: "Ton budget pour la semaine ?", aide: "Petits-déjeuners compris, si tu les gardes.", C: EtapeBudget, resume: (p) => `${p.budget} € par semaine, ${p.petitDej ? "petits-déjeuners inclus" : "midi et soir seulement"}` },
  { id: "ambiance", nom: "Ambiance", titre: "Tu as envie de quoi ?", aide: "Choisis jusqu'à 3 ambiances.", C: EtapeAmbiance, resume: (p) => noms(AMBIANCES, p.ambiances) || "Surprends-moi" },
  { id: "regime", nom: "Régimes & allergies", titre: "Un régime ou une allergie ?", aide: "Tu peux en combiner plusieurs.", C: EtapeRegime, resume: (p) => noms(REGIMES, p.regimes) || "Aucun" },
  { id: "calories", nom: "Assiette idéale", titre: "Ton assiette idéale ?", aide: "Calories par personne, midi et soir. Le matin reste plus léger.", C: listeRadio(CALORIES, "calories", "Calories par repas"), resume: (p) => noms(CALORIES, [p.calories]) },
  { id: "proteines", nom: "Protéines", titre: "Un objectif protéines ?", aide: "Par personne, midi et soir. La cible du matin est réduite de moitié.", C: listeRadio(PROTEINES, "proteines", "Objectif protéines"), resume: (p) => noms(PROTEINES, [p.proteines]) },
  { id: "exclusions", nom: "Je n'aime pas", titre: "Qu'est-ce que tu n'aimes pas ?", aide: "Aucune recette n'en contiendra.", C: EtapeExclusions, resume: (p) => p.exclusions.length ? EXCLUSIONS.flatMap((c) => c.items).filter(([id]) => p.exclusions.includes(id)).map(([, n]) => n).join(", ") : "Rien à écarter" },
  { id: "equipement", nom: "Équipement", titre: "Tu cuisines avec quoi ?", aide: "Coche tout ce que tu as.", C: EtapeEquipement, resume: (p) => noms(EQUIPEMENTS, p.equipements), ok: (p) => p.equipements.length > 0 },
];

function EcranEtape({ etape, prefs, maj, progression, onRetour, onSuite, libelle }) {
  const { titre, aide, C, ok } = etape;
  const ref = useRef(null);
  useEffect(() => { window.scrollTo(0, 0); if (ref.current) ref.current.focus({ preventScroll: true }); }, [etape.id]);
  return (
    <div className={COQUE}>
      <header className="sticky top-0 bg-[#FAF9F6] z-10 px-4 pt-4 pb-3 flex items-center gap-4">
        {onRetour ? <button type="button" onClick={onRetour} aria-label="Retour" className={ROND}><ChevronLeft size={22} aria-hidden="true" /></button> : <Logo />}
        {progression && <div className="flex-1 flex items-center gap-3">
          <div className="flex-1 h-2.5 rounded-full bg-[#E5E7EB] overflow-hidden" role="progressbar" aria-label="Progression" aria-valuemin="1" aria-valuemax={ETAPES.length} aria-valuenow={progression}><div className="h-full rounded-full bg-[#1E5C3A] transition-all duration-300" style={{ width: `${(progression / ETAPES.length) * 100}%` }} /></div>
          <span className="num text-[14px] font-semibold text-[#5B6472]">{progression}/{ETAPES.length}</span>
        </div>}
      </header>
      <main key={etape.id} className="entree px-4 pt-3 pb-32">
        <h1 ref={ref} tabIndex={-1} className="text-[32px] leading-[1.08] font-extrabold tracking-tight outline-none" style={{ outline: "none" }}>{titre}</h1>
        <p className="mt-2 mb-6 text-[#5B6472]">{aide}</p>
        <C prefs={prefs} maj={maj} />
      </main>
      <div className={`${BARRE} p-4`}><button type="button" className={BTN} disabled={ok && !ok(prefs)} onClick={onSuite}>{libelle}</button></div>
    </div>
  );
}

/* ── Écran de génération ─────────────────────────────────────────────────── */
function Generation({ onFini }) {
  const [n, setN] = useState(0);
  const fini = useRef(onFini); fini.current = onFini;
  useEffect(() => {
    const t = [setTimeout(() => setN(1), 800), setTimeout(() => setN(2), 1650), setTimeout(() => setN(3), 2350), setTimeout(() => fini.current(), 2550)];
    return () => t.forEach(clearTimeout);
  }, []);
  return (
    <div className={`${COQUE} !bg-[#1E5C3A] text-white flex flex-col items-center justify-center px-6`}>
      <svg viewBox="0 0 220 200" className="w-64 overflow-visible" aria-hidden="true">
        <g className="chute"><path d="M70 104c-16 0-22-22-10-32 6-5 11-1 14-1s8-4 14 1c12 10 6 32-10 32Z" fill="#E4572E" /><path d="M74 71c0-7 4-11 9-12" stroke="#3B2A1A" strokeWidth="3" fill="none" strokeLinecap="round" /></g>
        <g className="chute" style={{ animationDelay: ".18s" }}><path d="M99 104 107 48c1-7 11-7 12 0l8 56Z" fill="#F59E0B" /><path d="M113 46c-6-6-8-14-4-20 4 4 5 9 4 14 3-6 8-9 13-8-1 7-6 12-13 14Z" fill="#8FCB7B" /></g>
        <g className="chute" style={{ animationDelay: ".34s" }}><rect x="134" y="54" width="28" height="50" rx="4" fill="#fff" /><path d="M134 58l5-12h18l5 12Z" fill="#DCE9F7" /><rect x="134" y="72" width="28" height="16" fill="#0050AA" /></g>
        <g className="panier"><path d="M52 98a58 58 0 0 1 116 0" stroke="#EAB308" strokeWidth="8" fill="none" /><path d="M32 98h156l-14 72a12 12 0 0 1-12 10H58a12 12 0 0 1-12-10Z" fill="#EAB308" /><path d="M32 98h156l-2.600 13H34.500Z" fill="#CA9A04" />
          <path d="M72 122v44M98 122v44M122 122v44M148 122v44" stroke="#8A6500" strokeWidth="6" strokeLinecap="round" /></g>
      </svg>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-center">On prépare ta semaine</h1>
      <ol className="mt-7 space-y-4 w-full max-w-[320px]" aria-live="polite">
        {["Analyse du budget et de tes préférences", "Création du plan de repas", "Génération de la liste de courses Lidl"].map((t, i) => (
          <li key={t} className={`flex items-center gap-3 text-[16px] transition-opacity ${i > n ? "opacity-60" : ""}`}>
            <span className={`h-7 w-7 shrink-0 rounded-full flex items-center justify-center ${i < n ? "bg-[#FEF08A] text-[#1E5C3A]" : "border-2 border-white/60"}`}>{i < n && <Check size={17} strokeWidth={3.5} aria-hidden="true" />}</span>
            <span className={i === n ? "font-bold" : ""}>{t}</span>
          </li>))}
      </ol>
    </div>
  );
}

/* ── Onglet Plan ─────────────────────────────────────────────────────────── */
// La base a des titres français, même quand les étapes sont en anglais
const langueNom = (r) => r.nomFr ? undefined : r.langue;

function LigneRecette({ v, sur, onClick }) {
  const r = v.recette;
  return (
    <button type="button" onClick={onClick} className={`${CARTE} w-full text-left flex overflow-hidden hover:border-[#9CA3AF] transition-colors`}>
      <Photo recette={r} className="w-[118px] shrink-0 self-stretch min-h-[132px]" />
      <span className="flex-1 min-w-0 p-3 flex flex-col">
        {sur && <span className="text-[13px] font-semibold text-[#5B6472]">{sur}</span>}
        <span lang={langueNom(r)} className="font-bold text-[16px] leading-tight">{r.nom}</span>
        <span className="mt-1.5 flex flex-wrap gap-1">{r.source === "api" && <span className="rounded-full bg-[#DCE9F7] text-[#003F87] text-[13px] font-semibold px-2">API</span>}{r.tags.slice(0, 2).map((t) => <span key={t} className="rounded-full bg-[#EDF5EF] text-[#1E5C3A] text-[13px] font-semibold px-2">{TAG_COURT[t]}</span>)}</span>
        <span className="mt-auto pt-2 flex items-center gap-3 text-[14px] text-[#5B6472] num">
          <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden="true" />{r.temps} min</span>
          {v.nb && <span className="inline-flex items-center gap-1" aria-label={`${v.nb} portion${v.nb > 1 ? "s" : ""}`}><Users size={14} aria-hidden="true" />{v.nb}</span>}
          <b className="ml-auto text-[#111827] whitespace-nowrap">{euros(v.prix)}<span className="sr-only"> par assiette</span></b>
        </span>
      </span>
    </button>
  );
}

// Filtre Tous / Matin / Midi / Soir ; valeur = null ou un indice de MOMENTS
function FiltreMoments({ valeur, changer, moments }) {
  return (
    <div role="group" aria-label="Filtrer par repas" className="flex flex-wrap gap-2">
      {[null, ...moments].map((k) => { const on = valeur === k; return (
        <button key={String(k)} type="button" aria-pressed={on} onClick={() => changer(k)} className={`min-h-[44px] rounded-full border px-4 text-[15px] font-semibold ${on ? "bg-[#1E5C3A] border-[#1E5C3A] text-white" : "bg-white border-[#D1D5DB] hover:border-[#6B7280]"}`}>{k === null ? "Tous" : MOMENTS[k]}</button>); })}
    </div>
  );
}

function OngletPlan({ prefs, plan, liste, importees, filtre, setFiltre, annonce, activerMatin, fermerAnnonce, importer, ouvrir, voirListe, refaire, versPrefs }) {
  const pool = useMemo(() => construirePool(prefs), [prefs, importees]);
  const sansMatin = useMemo(() => prefs.petitDej && !construirePool(prefs, true).length, [prefs, importees]);
  const moments = prefs.petitDej && !sansMatin ? [0, 1, 2] : [1, 2];
  const vus = moments.includes(filtre) ? [filtre] : moments;
  if (!plan.length) return (
    <div className="px-4 pt-6">
      <Logo />
      <div className={`${CARTE} mt-6 p-6 text-center`}><TriangleAlert size={36} className="mx-auto text-[#A16207]" aria-hidden="true" /><h1 className="mt-3 text-2xl font-extrabold">Aucune recette ne passe tes filtres</h1><p className="mt-2 mb-5 text-[#5B6472]">On n'assouplit jamais un régime ou une exclusion. Retire un aliment écarté ou ajoute un appareil.</p><button type="button" className={BTN} onClick={versPrefs}>Modifier mes préférences</button></div>
    </div>);
  const diff = prefs.budget - liste.total, ok = diff > -0.005;
  const approx = plan.filter((id) => id && adapter(R[id], prefs).ecart > 0).length;
  return (
    <>
      <section className="bg-[#1E5C3A] text-white px-4 pt-5 pb-5">
        <div className="flex items-center justify-between"><h1 className="text-xl font-extrabold tracking-tight">Ta semaine</h1>
          <button type="button" onClick={refaire} className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-white/40 px-4 text-[15px] font-semibold hover:bg-white/10"><RefreshCw size={16} aria-hidden="true" />Refaire le plan</button></div>
        <p className="mt-3 text-[15px] text-white/85 num">Budget de {euros(prefs.budget)}</p>
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <p className="num text-[52px] leading-none font-extrabold tracking-tight" aria-live="polite">{euros(liste.total)}</p>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-bold ${ok ? "bg-[#C9EFD3] text-[#14532D]" : "bg-[#FEF08A] text-[#5F4500]"}`}>{ok ? <><Check size={16} strokeWidth={3} aria-hidden="true" />Dans ton budget</> : <><TriangleAlert size={16} aria-hidden="true" />{euros(-diff)} de trop</>}</span>
        </div>
        <div className="mt-4 h-2.5 rounded-full bg-white/20 overflow-hidden" aria-hidden="true"><div className={`h-full rounded-full ${ok ? "bg-[#8FE0A6]" : "bg-[#EAB308]"}`} style={{ width: `${Math.min(100, (liste.total / prefs.budget) * 100)}%` }} /></div>
        <p className="mt-2 text-[14px] text-white/85 leading-snug">{ok ? `Il te reste ${euros(Math.max(0, diff))}. ` : "Refais le plan ou augmente ton budget. "}Total en paquets entiers, hors basiques de placard.</p>
        <button type="button" onClick={voirListe} className="mt-4 w-full min-h-[60px] rounded-2xl bg-[#FEF08A] text-[#111827] px-4 flex items-center gap-3 font-bold text-[17px] hover:bg-[#FDE047]"><ShoppingBasket aria-hidden="true" />Liste de courses<span className="ml-auto num rounded-full bg-[#1E5C3A] text-white text-[14px] px-3 py-1">{liste.acheter.length} articles</span><ChevronRight size={20} aria-hidden="true" /></button>
      </section>
      <div className="px-4 pt-5">
        {annonce && <div className="mb-4 rounded-2xl bg-[#DCE9F7] p-4">
          <p className="font-bold flex items-center gap-2 text-[#003F87]"><Coffee size={18} aria-hidden="true" />Nouveau : les petits-déjeuners</p>
          <p className="mt-1 text-[15px] leading-snug">Ajoute 7 matins à ta semaine. Tes midis et tes soirs ne bougent pas.</p>
          <div className="mt-3 flex gap-2"><button type="button" onClick={activerMatin} className="min-h-[44px] rounded-xl bg-[#1E5C3A] text-white font-bold px-4 hover:bg-[#174a2e]">Ajouter les matins</button><button type="button" onClick={fermerAnnonce} className="min-h-[44px] px-3 font-semibold">Non merci</button></div>
        </div>}
        <FiltreMoments valeur={moments.includes(filtre) ? filtre : null} changer={setFiltre} moments={moments} />
        <button type="button" onClick={importer} className="mt-1 mb-4 min-h-[44px] inline-flex items-center gap-2 text-[15px] font-semibold text-[#1E5C3A] underline underline-offset-4"><Download size={17} aria-hidden="true" />Importer de nouvelles recettes</button>
        {sansMatin && <p className="mb-4 flex gap-2 rounded-2xl bg-[#FEF9C3] p-3.5 text-[15px] leading-snug text-[#5F4500]"><Info size={18} className="shrink-0 mt-0.5" aria-hidden="true" /><span>Aucun petit-déjeuner ne passe tes filtres : seuls les midis et les soirs sont planifiés.</span></p>}
        {(approx > 0 || pool.length < MIN_CHOIX) && <p className="mb-4 flex gap-2 rounded-2xl bg-[#FEF9C3] p-3.5 text-[15px] leading-snug text-[#5F4500]"><Info size={18} className="shrink-0 mt-0.5" aria-hidden="true" /><span>{pool.length < MIN_CHOIX ? `Seulement ${pool.length} recette${pool.length > 1 ? "s passent" : " passe"} tes filtres : elles reviennent dans la semaine. ` : ""}{approx > 0 ? `${approx} repas s'écarte${approx > 1 ? "nt" : ""} un peu de ta cible calories ou protéines. Régimes et exclusions restent respectés.` : ""}</span></p>}
        {JOURS.map((jour, j) => (
          <section key={jour} className="mb-6"><h2 className="mb-2.5 text-[22px] font-extrabold tracking-tight">{jour}</h2>
            <div className="space-y-2.5">{vus.map((k) => { const s = j * 3 + k; return plan[s] && <LigneRecette key={s} v={{ ...adapter(R[plan[s]], prefs), nb: prefs.personnes }} sur={MOMENTS[k]} onClick={() => ouvrir({ creneau: s })} />; })}</div>
          </section>))}
        <p className="text-[14px] text-[#5B6472] leading-snug">Le prix par assiette compte seulement ce que tu utilises. Chaque prix est daté dans la liste de courses. Il a pu changer depuis.</p>
      </div>
    </>
  );
}

/* ── Fiche recette ───────────────────────────────────────────────────────── */
function Fiche({ fiche, prefs, plan, favoris, basculerFavori, changer, placer, fermer, total }) {
  const r = R[fiche.creneau != null ? plan[fiche.creneau] : fiche.id];
  const [choisir, setChoisir] = useState(false);
  const ref = useRef(null), defilant = useRef(null);
  const v = adapter(r, prefs), fav = favoris.includes(r.id), n = prefs.personnes;
  const api = r.source === "api", matin = estMatin(r), anglais = r.langue === "en";
  const cases = plan.map((_, s) => s).filter((s) => plan[s] && (s % 3 === 0) === matin);
  const aAF = r.af && prefs.equipements.includes("airfryer"), compatible = estCompatible(r, prefs);
  useEffect(() => {
    const avant = document.activeElement, defil = document.body.style.overflow;
    document.body.style.overflow = "hidden"; ref.current.focus();
    return () => { document.body.style.overflow = defil; if (avant && avant.focus) avant.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => { defilant.current.scrollTop = 0; }, [r.id]);
  const clavier = (e) => {
    if (e.key === "Escape") fermer();
    if (e.key !== "Tab") return;
    const f = [...ref.current.querySelectorAll("button:not(:disabled), a[href], summary")], a = document.activeElement;
    if (e.shiftKey && (a === f[0] || a === ref.current)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };
  const blocAF = r.af && (
    <div className="rounded-2xl bg-[#DCE9F7] p-4 my-4"><p className="font-bold flex items-center gap-2 text-[#003F87]"><Wind size={18} aria-hidden="true" />{aAF ? "Avec ton Air fryer" : "Variante Air fryer"}</p><p className="mt-1 text-[16px] leading-relaxed">{r.af}</p></div>);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={r.nom} tabIndex={-1} onKeyDown={clavier} className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-[#FAF9F6] z-30 flex flex-col" style={{ outline: "none" }}>
      <div ref={defilant} className="flex-1 min-h-0 overflow-y-auto">
      <div className="relative h-72">
        <Photo recette={r} className="h-full w-full" />
        <div className="absolute inset-x-4 top-4 flex justify-between">
          <button type="button" onClick={fermer} aria-label="Fermer la recette" className={`${ROND} shadow`}><ChevronLeft size={22} aria-hidden="true" /></button>
          <button type="button" onClick={() => basculerFavori(r.id)} aria-pressed={fav} aria-label="Favori" className={`${ROND} shadow ${fav ? "text-[#C81E1E]" : ""}`}><Heart size={21} fill={fav ? "currentColor" : "none"} aria-hidden="true" /></button>
        </div>
      </div>
      <div key={r.id} className="entree px-4 pt-5 pb-10">
        <div>
          {fiche.creneau != null && <p className="text-[15px] font-semibold text-[#5B6472]">{nomCreneau(fiche.creneau)}</p>}
          <h1 lang={langueNom(r)} className="text-[30px] leading-[1.1] font-extrabold tracking-tight">{r.nom}</h1>
          <p className="mt-2.5 flex flex-wrap gap-1.5"><span className={`rounded-full text-[14px] font-semibold px-2.5 py-0.5 ${api ? "bg-[#DCE9F7] text-[#003F87]" : "bg-[#F3F4F6] text-[#374151]"}`}>Source : {api ? r.origine || "API" : "LidlPlan"}</span>{r.tags.map((t) => <span key={t} className="rounded-full bg-[#EDF5EF] text-[#1E5C3A] text-[14px] font-semibold px-2.5 py-0.5">{TAG_COURT[t]}</span>)}</p>
        </div>
        <dl className={`${CARTE} mt-5 grid grid-cols-3 num`}>
          {[["Calories", Math.round(v.kcal), "kcal"], ["Protéines", Math.round(v.p), "g"], ["Glucides", Math.round(v.g), "g"], ["Lipides", Math.round(v.l), "g"], ["Prix par part", euros(v.prix), ""], ["Temps", r.temps, "min"]].map(([k, val, u], i) => (
            <div key={k} className={`p-3 flex flex-col-reverse ${i % 3 ? "border-l border-[#E5E7EB]" : ""} ${i > 2 ? "border-t border-[#E5E7EB]" : ""}`}><dt className="text-[13px] text-[#5B6472]">{k}</dt><dd className="text-xl font-extrabold whitespace-nowrap">{val}{u && <span className="text-[14px] font-semibold"> {u}</span>}</dd></div>))}
        </dl>
        <h2 className="mt-7 mb-2 text-[22px] font-extrabold tracking-tight">Ingrédients pour {n} personne{n > 1 ? "s" : ""}</h2>
        <ul className={`${CARTE} divide-y divide-[#E5E7EB] px-4`}>
          {v.ing.map(([id, q]) => <li key={id} className="py-3 flex justify-between gap-4"><span>{P[id].nom}</span><b className="num whitespace-nowrap">{quantite(P[id], q * n)}</b></li>)}
          <li className="py-3 text-[#5B6472]">Sel et poivre</li>
        </ul>
        <h2 className="mt-7 mb-3 text-[22px] font-extrabold tracking-tight">Préparation</h2>
        {anglais && <p className="mb-4 rounded-2xl bg-[#DCE9F7] p-4 text-[15px] leading-relaxed">Les étapes de cette recette sont en anglais. <a href={`https://translate.google.com/?sl=en&tl=fr&op=translate&text=${encodeURIComponent(r.etapes.join("\n").slice(0, 3000))}`} target="_blank" rel="noopener noreferrer" className="font-semibold underline text-[#003F87]">Les traduire en français</a></p>}
        {r.repos && <p className="mb-4 flex gap-2 rounded-2xl bg-[#FEF9C3] p-3.5 text-[15px] leading-snug text-[#5F4500]"><Clock size={18} className="shrink-0 mt-0.5" aria-hidden="true" /><span>À commencer à l'avance : cette recette demande plusieurs heures de repos ou de trempage, non comptées dans le temps.</span></p>}
        {aAF && blocAF}
        <ol lang={r.langue} className="space-y-4">{r.etapes.map((e, i) => <li key={i} className="flex gap-3"><span className="num h-8 w-8 shrink-0 rounded-full bg-[#1E5C3A] text-white font-bold flex items-center justify-center">{i + 1}</span><span className="pt-0.5 leading-relaxed">{e}</span></li>)}</ol>
        {!aAF && blocAF}
        {api && <div className="mt-6 text-[15px] text-[#5B6472] leading-relaxed">
          <p>{r.lien ? <a href={r.lien} target="_blank" rel="noopener noreferrer" className="font-semibold underline text-[#1E5C3A]">Voir la recette d'origine</a> : "Recette importée"}. Portions, temps et prix sont estimés par LidlPlan, avec les produits Lidl les plus proches. En cas d'allergie, relis la recette d'origine.{r.langue === "fr" ? " Les étapes sont résumées en français." : ""}{r.photoIllustration ? " La photo est une illustration, pas celle du plat." : ""}</p>
          <details className="mt-3"><summary className="min-h-[44px] flex items-center font-semibold text-[#1E5C3A] cursor-pointer">Ingrédients d'origine</summary><ul lang="en" className="mt-1 list-disc pl-5">{r.vo.map((x, i) => <li key={i}>{x}</li>)}</ul></details>
        </div>}
        {r.mealdb && <p className="mt-6 text-[15px] text-[#5B6472]">Photo et idée du plat : <a href={`https://www.themealdb.com/meal/${r.mealdb}`} target="_blank" rel="noopener noreferrer" className="font-semibold underline text-[#1E5C3A]">TheMealDB</a>. Recette adaptée aux produits Lidl.</p>}
      </div>
      </div>
      <div className="shrink-0 bg-white border-t border-[#E5E7EB] p-4">
        {fiche.creneau != null ? (
          <div className="flex items-center gap-4"><p className="num shrink-0 leading-tight"><span className="block text-[13px] text-[#5B6472]">Semaine</span><b className="text-lg" aria-live="polite">{euros(total)}</b></p><button type="button" className={BTN} onClick={() => changer(fiche.creneau)}><RefreshCw size={19} aria-hidden="true" />Changer</button></div>
        ) : !compatible ? <p className="text-[15px] text-[#5B6472] text-center">Cette recette ne respecte plus tes préférences actuelles.</p>
          : !cases.length ? <p className="text-[15px] text-[#5B6472] text-center">{matin ? "Active les petits-déjeuners dans Préférences, Budget & repas, pour planifier cette recette." : "Crée d'abord ton plan pour y placer cette recette."}</p>
          : choisir ? (
            <div><p className="font-bold mb-2">À la place de quel repas ?</p><div className="max-h-[45vh] overflow-y-auto space-y-1.5 pr-1">{cases.map((s) => <button key={s} type="button" onClick={() => placer(s, r.id)} className="w-full min-h-[48px] text-left rounded-xl border border-[#E5E7EB] px-3 py-2 hover:bg-[#EDF5EF]"><b>{nomCreneau(s)}</b><span className="block text-[14px] text-[#5B6472] leading-snug">{R[plan[s]].nom}</span></button>)}</div></div>
          ) : <button type="button" className={BTN} onClick={() => setChoisir(true)}><CalendarDays size={19} aria-hidden="true" />Mettre dans mon plan</button>}
      </div>
    </div>
  );
}

/* ── Liste de courses ────────────────────────────────────────────────────── */
const texteListe = (liste) => ["Liste de courses LidlPlan", ...RAYONS.map((r) => {
  const l = liste.acheter.filter((x) => x.produit.rayon === r.id);
  return l.length ? `\n${r.nom.toUpperCase()}\n${l.map((x) => `- ${x.produit.nom} : ${x.paquets} × ${x.produit.cond} (besoin : ${quantite(x.produit, x.q)})`).join("\n")}` : null;
}).filter(Boolean), liste.placard.length ? `\nÀ VÉRIFIER DANS TES PLACARDS\n${liste.placard.map((x) => `- ${x.produit.nom}`).join("\n")}` : "", `\nTotal estimé : ${euros(liste.total)}`].join("\n");

async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); return true; } catch (e) { /* repli ci-dessous */ }
  const t = document.createElement("textarea"); t.value = texte; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  t.remove(); return ok;
}

function ListeCourses({ liste, coches, setCoches, setAchats, prefs, fermer, notifier }) {
  const [secours, setSecours] = useState("");
  const estCoche = (x) => (coches[x.produit.id] || 0) >= x.paquets;
  const pris = liste.acheter.filter(estCoche), fait = pris.length, tot = liste.acheter.length;
  const reste = liste.acheter.reduce((s, x) => s + (estCoche(x) ? 0 : x.prix), 0);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const partager = async () => { const t = texteListe(liste); if (await copier(t)) { setSecours(""); notifier({ texte: "Liste copiée. Colle-la où tu veux." }); } else setSecours(t); };
  return (
    <div className={COQUE}>
      <header className="sticky top-0 z-10 bg-[#FAF9F6] border-b border-[#E5E7EB] px-4 pt-4 pb-3">
        <div className="flex items-center gap-3"><button type="button" onClick={fermer} aria-label="Retour au plan" className={ROND}><ChevronLeft size={22} aria-hidden="true" /></button><h1 className="text-[22px] font-extrabold tracking-tight leading-tight flex-1">Liste de courses</h1></div>
        <div className="mt-3 flex items-center gap-3"><div className="flex-1 h-2.5 rounded-full bg-[#E5E7EB] overflow-hidden" role="progressbar" aria-label="Articles pris" aria-valuemin="0" aria-valuemax={tot} aria-valuenow={fait}><div className="h-full bg-[#1E5C3A] rounded-full transition-all" style={{ width: `${tot ? (fait / tot) * 100 : 0}%` }} /></div><span className="num font-bold text-[15px]" aria-live="polite">{fait} / {tot} articles</span></div>
      </header>
      <main className="px-4 pt-4 pb-36">
        <div className="flex gap-2">
          <button type="button" onClick={partager} className="flex-1 min-h-[48px] rounded-2xl border border-[#1E5C3A] text-[#1E5C3A] bg-white font-bold inline-flex items-center justify-center gap-2 hover:bg-[#EDF5EF]"><Copy size={18} aria-hidden="true" />Copier la liste</button>
          {fait > 0 && <button type="button" onClick={() => { const avant = coches; setCoches({}); notifier({ texte: "Tout est décoché.", annuler: () => setCoches(avant) }); }} className="min-h-[48px] rounded-2xl border border-[#D1D5DB] bg-white px-4 font-semibold">Tout décocher</button>}
        </div>
        {secours && <label className="block mt-3 text-[15px]">La copie automatique est bloquée ici. Sélectionne le texte et copie-le.<textarea id="liste-texte" readOnly value={secours} onFocus={(e) => e.target.select()} className="mt-2 w-full h-40 rounded-2xl border border-[#C4C9D1] p-3 text-[16px]" /></label>}
        {RAYONS.map(({ id, nom, icone: Icone }) => { const l = liste.acheter.filter((x) => x.produit.rayon === id); return l.length > 0 && (
          <section key={id} className="mt-6">
            <h2 className="flex items-center gap-2 mb-2.5 text-[19px] font-extrabold tracking-tight"><Icone size={21} className="text-[#0050AA]" aria-hidden="true" />{nom}<span className="ml-auto num text-[14px] font-semibold text-[#5B6472]">{l.filter(estCoche).length} / {l.length}</span></h2>
            <ul className={`${CARTE} divide-y divide-[#E5E7EB] overflow-hidden`}>{l.map((x) => { const on = estCoche(x), p = x.produit; return (
              <li key={p.id} className={on ? "bg-[#F3F4F6]" : ""}>
                <button type="button" role="checkbox" aria-checked={on} onClick={() => setCoches({ ...coches, [p.id]: on ? 0 : x.paquets })} className="w-full text-left p-3.5 flex gap-3">
                  <span className={`mt-0.5 h-6 w-6 shrink-0 rounded-md border-2 flex items-center justify-center ${on ? "bg-[#1E5C3A] border-[#1E5C3A] text-white" : "border-[#9CA3AF]"}`}>{on && <Check size={15} strokeWidth={3.5} aria-hidden="true" />}</span>
                  <span className={`flex-1 min-w-0 ${on ? "text-[#6B7280]" : ""}`}>
                    <span className="flex justify-between gap-3"><b className={`leading-snug ${on ? "line-through" : ""}`}>{p.nom}</b><b className={`num whitespace-nowrap ${on ? "line-through" : ""}`}>{euros(x.prix)}</b></span>
                    <span className="block num text-[15px]">{quantite(p, x.q)}<span className="text-[#5B6472]"> · {x.paquets} × {p.cond}{p.marque ? ` ${p.marque}` : ""}</span></span>
                    <span className={`block text-[13px] leading-snug mt-0.5 ${p.src === "estime" ? "font-semibold text-[#8A4B00]" : "text-[#5B6472]"}`}>{origine(p)}</span>
                    <span className="block text-[13px] text-[#5B6472] leading-snug mt-0.5">{x.plats.join(", ")}</span>
                  </span>
                </button>
                {p.basique && <button type="button" onClick={() => setAchats((a) => ({ ...a, [p.id]: false }))} className="ml-[50px] mb-2 min-h-[36px] text-[14px] font-semibold underline text-[#1E5C3A]">J'en ai déjà</button>}
              </li>); })}</ul>
          </section>); })}
        {liste.placard.length > 0 && <section className="mt-7">
          <h2 className="text-[19px] font-extrabold tracking-tight">À vérifier dans tes placards</h2>
          <p className="mt-1 mb-2.5 text-[15px] text-[#5B6472] leading-snug">Ces basiques servent des mois : ils ne sont pas dans le total. Ajoute ceux qui te manquent.</p>
          <ul className={`${CARTE} divide-y divide-[#E5E7EB]`}>{liste.placard.map((x) => <li key={x.produit.id} className="pl-4 pr-2 py-1.5 flex items-center gap-3"><span className="flex-1 min-w-0 leading-snug">{x.produit.nom}<span className="block num text-[14px] text-[#5B6472]">{quantite(x.produit, x.q)} · {euros(x.prix)}</span></span><button type="button" onClick={() => setAchats((a) => ({ ...a, [x.produit.id]: true }))} aria-label={`Ajouter ${x.produit.nom} à la liste`} className="min-h-[44px] px-3 inline-flex items-center gap-1 font-bold text-[#1E5C3A]"><Plus size={18} aria-hidden="true" />Ajouter</button></li>)}</ul>
        </section>}
      </main>
      <div className={`${BARRE} px-4 py-3`}>
        <div className="flex items-end justify-between"><span><span className="block text-[15px] font-semibold">{fait === tot && tot ? "Tout est dans le panier" : "Reste à payer (estimé)"}</span><span className="block num text-[14px] text-[#5B6472]">sur {euros(liste.total)}</span></span><b className="num text-[32px] leading-none tracking-tight" aria-live="polite">{euros(reste)}</b></div>
        {prefs.enseigne === "lidlplus" && <p className="mt-2 inline-block rounded-full bg-[#FEF08A] text-[#003F87] text-[14px] font-bold px-3 py-1">Pense à scanner ta carte Lidl Plus</p>}
      </div>
    </div>
  );
}

/* ── Import de recettes ──────────────────────────────────────────────────── */
function ImportRecettes({ prefs, plan, importees, matinDepart, ajouter, retirer, ouvrir, fermer }) {
  const [matin, setMatin] = useState(matinDepart);
  const [texte, setTexte] = useState("");
  const [charge, setCharge] = useState(false);
  const [res, setRes] = useState(null); // { importees, secours, panne }
  const tour = useRef(0);
  const lancer = async (m, t) => {
    const n = ++tour.current;
    setCharge(true); setRes(null);
    const x = await recipeService.chercher({ matin: m, texte: t, prefs, plan });
    if (n !== tour.current) return; // une recherche plus récente a pris le relais
    if (x.importees.length) ajouter(x.importees);
    setRes(x); setCharge(false);
  };
  useEffect(() => { window.scrollTo(0, 0); lancer(matinDepart, ""); return () => { tour.current = -1; }; }, []);
  const neuves = res ? res.importees.length : 0, ids = new Set(res ? res.importees.map((r) => r.id) : []);
  const anciennes = importees.filter((r) => !ids.has(r.id));
  const lignes = (l) => <div className="space-y-2.5">{l.map((r) => <LigneRecette key={r.id} v={adapter(r, prefs)} sur={estMatin(r) ? "Petit-déjeuner" : "Midi ou soir"} onClick={() => ouvrir({ id: r.id })} />)}</div>;
  return (
    <div className={COQUE}>
      <header className="sticky top-0 z-10 bg-[#FAF9F6] border-b border-[#E5E7EB] px-4 pt-4 pb-3 flex items-center gap-3"><button type="button" onClick={fermer} aria-label="Retour au plan" className={ROND}><ChevronLeft size={22} aria-hidden="true" /></button><h1 className="text-[22px] font-extrabold tracking-tight leading-tight flex-1">Importer des recettes</h1></header>
      <main className="px-4 pt-4 pb-16">
        <div role="group" aria-label="Type de repas" className="grid grid-cols-2 gap-2">
          {[[true, "Petit-déjeuner"], [false, "Midi ou soir"]].map(([m, nom]) => <button key={nom} type="button" aria-pressed={matin === m} onClick={() => { setMatin(m); setTexte(""); lancer(m, ""); }} className={`min-h-[48px] rounded-2xl border font-bold ${matin === m ? "bg-[#EDF5EF] border-[#1E5C3A] ring-1 ring-[#1E5C3A] text-[#1E5C3A]" : "bg-white border-[#D1D5DB]"}`}>{nom}</button>)}
        </div>
        <form className="mt-3" onSubmit={(e) => { e.preventDefault(); lancer(matin, texte); }}>
          <label className="relative block"><span className="sr-only">Chercher un plat ou un ingrédient</span><Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]" aria-hidden="true" />
            <input id="recherche-import" type="search" enterKeyHint="search" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={matin ? "Ex. omelette, crêpes" : "Ex. curry, poulet, pâtes"} className="w-full h-[52px] rounded-2xl border border-[#C4C9D1] bg-white pl-12 pr-4 text-[16px] placeholder:text-[#6B7280]" /></label>
          <button type="submit" disabled={charge} className={`${BTN} mt-3`}>{charge ? <><LoaderCircle size={19} className="tourne" aria-hidden="true" />Recherche en cours…</> : <><Download size={19} aria-hidden="true" />{texte.trim() ? "Chercher" : "En importer d'autres"}</>}</button>
        </form>
        <div aria-live="polite">
          {charge && <p className="mt-4 text-[15px] text-[#5B6472]">On lit les recettes, on les convertit en produits Lidl et on écarte celles qui ne passent pas tes filtres.</p>}
          {res && <p className="mt-5 text-[15px] leading-snug">{neuves > 0 ? <><b>{neuves} recette{neuves > 1 ? "s ajoutées" : " ajoutée"} à ton catalogue.</b> Touche-en une pour la mettre dans ton plan.</>
            : res.panne ? <b>La source en ligne ne répond pas pour le moment.</b> : <b>Aucune nouvelle recette en ligne ne passe tes filtres.</b>}{!neuves && !res.secours.length && " Essaie un autre mot ou l'autre type de repas."}</p>}
        </div>
        {neuves > 0 && <div className="mt-3">{lignes(res.importees)}</div>}
        {res && res.secours.length > 0 && <section className="mt-6"><h2 className="mb-2.5 text-[19px] font-extrabold tracking-tight">{neuves > 0 ? "Aussi dans LidlPlan" : "Dans LidlPlan"}{res.total > res.secours.length ? ` : ${res.secours.length} recettes sur ${res.total}` : ""}</h2>{lignes(res.secours)}</section>}
        {anciennes.length > 0 && <section className="mt-7"><h2 className="mb-2.5 text-[19px] font-extrabold tracking-tight">Déjà importées</h2>
          <ul className={`${CARTE} divide-y divide-[#E5E7EB]`}>{anciennes.map((r) => <li key={r.id} className="pl-4 pr-2 py-1.5 flex items-center gap-2"><button type="button" onClick={() => ouvrir({ id: r.id })} lang={r.langue} className="flex-1 min-w-0 min-h-[44px] text-left font-semibold leading-snug">{r.nom}</button>{plan.includes(r.id) ? <span className="px-2 text-[14px] text-[#5B6472]">Dans ton plan</span> : <button type="button" onClick={() => retirer(r.id)} aria-label={`Retirer ${r.nom}`} className="h-11 w-11 flex items-center justify-center text-[#5B6472]"><Trash2 size={19} aria-hidden="true" /></button>}</li>)}</ul></section>}
      </main>
    </div>
  );
}

/* ── Onglets Préférences, Favoris, Compte ────────────────────────────────── */
function OngletPrefs({ prefs, editer }) {
  return (
    <div className="px-4 pt-6"><h1 className="text-[30px] font-extrabold tracking-tight">Préférences</h1><p className="mt-1 mb-5 text-[#5B6472]">Une modification refait le plan et la liste.</p>
      <ul className={`${CARTE} divide-y divide-[#E5E7EB] overflow-hidden`}>{ETAPES.map((e) => <li key={e.id}><button type="button" onClick={() => editer(e)} className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-[#F9FAFB]"><span className="flex-1 min-w-0"><span className="block text-[14px] text-[#5B6472]">{e.nom}</span><span className="block font-bold leading-snug">{e.resume(prefs)}</span></span><ChevronRight size={20} className="text-[#6B7280]" aria-hidden="true" /></button></li>)}</ul>
    </div>
  );
}
function OngletFavoris({ prefs, favoris, ouvrir, versPlan }) {
  return (
    <div className="px-4 pt-6"><h1 className="mb-5 text-[30px] font-extrabold tracking-tight">Favoris</h1>
      {favoris.length ? <div className="space-y-2.5">{favoris.map((id) => <LigneRecette key={id} v={adapter(R[id], prefs)} onClick={() => ouvrir({ id })} />)}</div>
        : <div className={`${CARTE} p-6 text-center`}><Heart size={36} className="mx-auto text-[#C81E1E]" aria-hidden="true" /><p className="mt-3 text-lg font-bold">Garde ici les plats que tu aimes</p><p className="mt-1 mb-5 text-[#5B6472]">Touche le cœur sur une recette. Tes favoris reviendront plus souvent dans tes plans.</p><button type="button" className={BTN} onClick={versPlan}>Voir mon plan</button></div>}
    </div>
  );
}
// Part du ticket couverte par chaque source de prix
function Sources({ liste }) {
  const parts = Object.keys(SOURCES_PRIX).map((k) => ({ k, ...SOURCES_PRIX[k], prix: liste.acheter.reduce((s, x) => s + (x.produit.src === k ? x.prix : 0), 0) })).filter((x) => x.prix > 0);
  const lien = "font-semibold underline text-[#1E5C3A]";
  return (
    <>
      <h2 className="mt-7 text-[19px] font-extrabold tracking-tight">D'où viennent les chiffres</h2>
      {parts.length > 0 && <><p className="mt-1 mb-3 text-[#5B6472] leading-relaxed">Les prix de ta liste actuelle, par source :</p>
        <ul className={`${CARTE} divide-y divide-[#E5E7EB] px-4`}>{parts.map((x) => <li key={x.k} className="py-3 flex justify-between gap-4"><span className="leading-snug">{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer" className={lien}>{x.nom}</a> : x.nom}</span><b className="num whitespace-nowrap">{euros(x.prix)}</b></li>)}</ul></>}
      <p className="mt-3 text-[#5B6472] leading-relaxed">La date de chaque prix est dans la liste de courses. Les fruits et légumes au kilo sont calculés sur un poids moyen : leur prix change souvent.</p>
      <p className="mt-3 text-[#5B6472] leading-relaxed">Calories et macros : table <a href="https://ciqual.anses.fr" target="_blank" rel="noopener noreferrer" className={lien}>Ciqual 2025 de l'Anses</a> pour les produits bruts, étiquettes de produits Lidl sur <a href="https://fr.openfoodfacts.org" target="_blank" rel="noopener noreferrer" className={lien}>Open Food Facts</a> pour le reste. Pour {PRODUITS.filter((p) => p.nut === "estime").length} produits sur {PRODUITS.length}, ces valeurs sont estimées. En cas d'allergie, lis toujours l'emballage.</p>
    </>
  );
}
function OngletCompte({ prefs, plan, favoris, liste, effacer }) {
  const [sur, setSur] = useState(false);
  const repas = plan.filter(Boolean);
  const assiette = repas.length ? repas.reduce((s, id) => s + adapter(R[id], prefs).prix, 0) / repas.length : 0;
  return (
    <div className="px-4 pt-6"><h1 className="text-[30px] font-extrabold tracking-tight">Compte</h1>
      <dl className={`${CARTE} mt-5 divide-y divide-[#E5E7EB] px-4 num`}>{[["Magasin", prefs.enseigne === "lidlplus" ? "Lidl avec Lidl Plus" : "Lidl"], ["Foyer", `${prefs.personnes} personne${prefs.personnes > 1 ? "s" : ""}`], ["Courses de la semaine", euros(liste.total)], ["Assiette moyenne", euros(assiette)], ["Plats différents", new Set(repas).size], ["Favoris", favoris.length]].map(([k, v]) => <div key={k} className="py-3 flex justify-between gap-4"><dt className="text-[#5B6472]">{k}</dt><dd className="font-bold text-right">{v}</dd></div>)}</dl>
      <h2 className="mt-7 text-[19px] font-extrabold tracking-tight">Tes données</h2>
      <p className="mt-1 mb-3 text-[#5B6472] leading-relaxed">Pas d'inscription : ton plan, ta liste, tes favoris et tes recettes importées restent dans ce navigateur, sur cet appareil.</p>
      {sur ? <div className={`${CARTE} p-4`}><p className="font-bold mb-3">Effacer le plan, la liste, les favoris et les recettes importées ?</p><div className="flex gap-2"><button type="button" onClick={() => setSur(false)} className="flex-1 min-h-[48px] rounded-2xl border border-[#D1D5DB] font-bold">Garder</button><button type="button" onClick={effacer} className="flex-1 min-h-[48px] rounded-2xl bg-[#B91C1C] text-white font-bold">Tout effacer</button></div></div>
        : <button type="button" onClick={() => setSur(true)} className="w-full min-h-[48px] rounded-2xl border border-[#D1D5DB] bg-white font-bold inline-flex items-center justify-center gap-2"><RotateCcw size={18} aria-hidden="true" />Repartir de zéro</button>}
      <Sources liste={liste} />
      <h2 className="mt-7 text-[19px] font-extrabold tracking-tight">À propos</h2>
      <p className="mt-1 text-[#5B6472] leading-relaxed">LidlPlan est un projet indépendant, sans lien avec Lidl. Photos : Unsplash, <a href="https://www.themealdb.com" target="_blank" rel="noopener noreferrer" className="font-semibold underline text-[#1E5C3A]">TheMealDB</a>, DummyJSON et <a href="https://based.cooking" target="_blank" rel="noopener noreferrer" className="font-semibold underline text-[#1E5C3A]">based.cooking</a>.</p>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   5. APPLICATION — état global et navigation
   ════════════════════════════════════════════════════════════════════════════ */
const CLE = "lidlplan-v1";
const ETAT_VIDE = { phase: "onboarding", etape: 0, onglet: "plan", prefs: PREFS_DEFAUT, plan: [], coches: {}, achats: {}, favoris: [], importees: [], annonce: false };
function lireEtat(fourni) {
  let e = fourni && fourni.prefs ? fourni : null;
  if (!e) try { e = JSON.parse(localStorage.getItem(CLE)); } catch (_) { e = null; }
  if (!e || !e.prefs) return ETAT_VIDE;
  const s = { ...ETAT_VIDE, ...e, prefs: { ...PREFS_DEFAUT, ...e.prefs } };
  // Les recettes importées rejoignent le catalogue avant toute vérification
  s.importees = (Array.isArray(s.importees) ? s.importees : []).filter((r) => r && r.id && Array.isArray(r.ing) && r.ing.every(([id]) => P[id]));
  // Un plat importé avant l'arrivée de la grande base y est peut-être : on garde celui de la base
  const dansBase = (id) => { const b = String(id).replace(/^api-/, "themealdb-"), x = DEJA_ADAPTES[b] || b; return x !== id && R[x] ? x : id; };
  s.plan = s.plan.map((id) => id && dansBase(id));
  s.favoris = [...new Set(s.favoris.map(dansBase))];
  s.importees = s.importees.filter((r) => dansBase(r.id) === r.id);
  chargerImportees(s.importees);
  if (s.phase === "import") s.phase = "app";
  // Plan d'avant les petits-déjeuners (14 cases) : on le garde tel quel et on propose les matins
  if (s.plan.length === JOURS.length * 2) {
    s.plan = JOURS.flatMap((_, j) => [null, s.plan[j * 2], s.plan[j * 2 + 1]]);
    if (e.prefs.petitDej === undefined) { s.prefs.petitDej = false; s.annonce = true; }
  }
  s.favoris = s.favoris.filter((id) => R[id]);
  // Un plan enregistré avec une ancienne base de recettes est refait
  if (s.phase === "generation" || s.plan.some((id) => id && !R[id]) || (s.plan.length && s.plan.length !== NB_CASES)) return { ...s, phase: "app", plan: genererPlan(s.prefs, s.achats, s.favoris), coches: {} };
  return s;
}

function LidlPlan({ etatInitial }) {
  const [depart] = useState(() => lireEtat(etatInitial));
  const [phase, setPhase] = useState(depart.phase); // onboarding · generation · app · liste · import
  const [etape, setEtape] = useState(depart.etape);
  const [onglet, setOnglet] = useState(depart.onglet);
  const [prefs, setPrefs] = useState(depart.prefs);
  const [plan, setPlan] = useState(depart.plan);
  const [coches, setCoches] = useState(depart.coches);
  const [achats, setAchats] = useState(depart.achats);
  const [favoris, setFavoris] = useState(depart.favoris);
  const [importees, setImportees] = useState(depart.importees);
  const [annonce, setAnnonce] = useState(depart.annonce); // propose les matins aux anciens plans
  const [filtre, setFiltre] = useState(null);
  const [fiche, setFiche] = useState(null);
  const [edition, setEdition] = useState(null); // { etape, prefs } pendant une modification
  const [toast, setToast] = useState(null);
  const vus = useRef({});
  const defil = useRef(0);

  const liste = useMemo(() => construireListe(plan, prefs, achats), [plan, prefs, achats]);

  useEffect(() => {
    const etat = { phase, etape, onglet, prefs, plan, coches, achats, favoris, importees, annonce };
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (_) { /* stockage indisponible */ }
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => etat);
  }, [phase, etape, onglet, prefs, plan, coches, achats, favoris, importees, annonce]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast]);

  const generer = () => { setFiche(null); setEdition(null); setToast(null); setPhase("generation"); window.scrollTo(0, 0); };
  const finGeneration = () => { vus.current = {}; setPlan(genererPlan(prefs, achats, favoris)); setCoches({}); setOnglet("plan"); setPhase("app"); window.scrollTo(0, 0); };
  const allerA = (o) => { setOnglet(o); window.scrollTo(0, 0); };
  const remplacer = (creneau, id) => {
    const avant = plan, nouveau = plan.slice(); nouveau[creneau] = id;
    const total = construireListe(nouveau, prefs, achats).total, ecart = total - liste.total, trop = total - prefs.budget;
    setPlan(nouveau);
    setToast({ texte: `${R[id].nom} : ${Math.abs(ecart) < 0.005 ? "même total" : `${ecart > 0 ? "+" : "−"}${euros(Math.abs(ecart))} sur la semaine`}${trop > 0.004 && ecart > 0 ? `, ${euros(trop)} au-dessus du budget` : ""}`, annuler: () => setPlan(avant) });
  };
  const changer = (creneau) => {
    const deja = (vus.current[creneau] = vus.current[creneau] || new Set()); deja.add(plan[creneau]);
    const o = trouverRemplacant(plan, creneau, prefs, achats, favoris, deja);
    if (!o) return setToast({ texte: "Aucune autre recette ne passe tes filtres." });
    if (deja.has(o.id)) vus.current[creneau] = new Set([plan[creneau]]);
    remplacer(creneau, o.id);
  };
  const activerMatin = () => {
    const avant = { prefs, plan }, p = { ...prefs, petitDej: true }, nouveau = genererPlan(p, achats, favoris, plan);
    const total = construireListe(nouveau, p, achats).total, trop = total - p.budget;
    setPrefs(p); setPlan(nouveau); setAnnonce(false);
    setToast({ texte: `Petits-déjeuners ajoutés : +${euros(total - liste.total)} sur la semaine${trop > 0.004 ? `, ${euros(trop)} au-dessus du budget` : ""}`, annuler: () => { setPrefs(avant.prefs); setPlan(avant.plan); setAnnonce(true); } });
  };
  // Le registre R et CATALOGUE sont mis à jour avant l'état, pour que l'affichage les trouve
  const majImportees = (l) => { chargerImportees(l); setImportees(l); };
  const ajouterImportees = (nouvelles) => {
    const l = [...nouvelles, ...importees.filter((r) => !nouvelles.some((x) => x.id === r.id))];
    majImportees(l.filter((r, i) => i < MAX_CATALOGUE || plan.includes(r.id) || favoris.includes(r.id)));
  };
  const retirerImportee = (id) => {
    const avant = { importees, favoris };
    majImportees(importees.filter((r) => r.id !== id)); setFavoris(favoris.filter((x) => x !== id));
    setToast({ texte: "Recette retirée de ton catalogue.", annuler: () => { majImportees(avant.importees); setFavoris(avant.favoris); } });
  };
  const basculerFavori = (id) => setFavoris((f) => bascule(f, id));
  const effacer = () => { try { localStorage.removeItem(CLE); } catch (_) { /* rien */ } setPrefs(PREFS_DEFAUT); setPlan([]); setCoches({}); setAchats({}); setFavoris([]); majImportees([]); setAnnonce(false); setFiltre(null); setEtape(0); setPhase("onboarding"); setOnglet("plan"); };

  let ecran;
  if (phase === "onboarding") {
    const fin = etape === ETAPES.length - 1;
    ecran = <EcranEtape etape={ETAPES[etape]} prefs={prefs} maj={(x) => setPrefs((p) => ({ ...p, ...x }))} progression={etape + 1} onRetour={etape ? () => setEtape(etape - 1) : null} onSuite={() => fin ? generer() : setEtape(etape + 1)} libelle={fin ? "Générer le plan" : "Continuer"} />;
  } else if (phase === "generation") ecran = <Generation onFini={finGeneration} />;
  else if (edition) {
    const change = JSON.stringify(edition.prefs) !== JSON.stringify(prefs);
    ecran = <EcranEtape etape={edition.etape} prefs={edition.prefs} maj={(x) => setEdition((e) => ({ ...e, prefs: { ...e.prefs, ...x } }))} onRetour={() => setEdition(null)} libelle={change ? "Enregistrer et refaire le plan" : "Terminé"}
      onSuite={() => { if (!change) return setEdition(null); setPrefs(edition.prefs); if (edition.etape.id === "magasin") setEdition(null); else generer(); }} />;
  } else if (phase === "liste") ecran = <ListeCourses {...{ liste, coches, setCoches, setAchats, prefs }} notifier={setToast} fermer={() => { setPhase("app"); setTimeout(() => window.scrollTo(0, defil.current), 0); }} />;
  else if (phase === "import") ecran = <ImportRecettes {...{ prefs, plan, importees }} matinDepart={prefs.petitDej && filtre === 0} ajouter={ajouterImportees} retirer={retirerImportee} ouvrir={setFiche} fermer={() => { setPhase("app"); setTimeout(() => window.scrollTo(0, defil.current), 0); }} />;
  else ecran = (
    <div className={COQUE}>
      <main className="pb-28">
        {onglet === "plan" && <OngletPlan {...{ prefs, plan, liste, importees, filtre, setFiltre, annonce, activerMatin }} fermerAnnonce={() => setAnnonce(false)} importer={() => { defil.current = window.scrollY; setToast(null); setPhase("import"); }} ouvrir={setFiche} voirListe={() => { defil.current = window.scrollY; setPhase("liste"); }} refaire={generer} versPrefs={() => allerA("prefs")} />}
        {onglet === "prefs" && <OngletPrefs prefs={prefs} editer={(e) => setEdition({ etape: e, prefs })} />}
        {onglet === "favoris" && <OngletFavoris {...{ prefs, favoris }} ouvrir={setFiche} versPlan={() => allerA("plan")} />}
        {onglet === "compte" && <OngletCompte {...{ prefs, plan, favoris, liste, effacer }} />}
      </main>
      <nav aria-label="Navigation principale" className={`${BARRE} grid grid-cols-4`}>
        {[["plan", "Plan", CalendarDays], ["prefs", "Préférences", SlidersHorizontal], ["favoris", "Favoris", Heart], ["compte", "Compte", User]].map(([id, nom, Icone]) => { const on = onglet === id; return (
          <button key={id} type="button" aria-current={on ? "page" : undefined} onClick={() => allerA(id)} className={`min-h-[68px] flex flex-col items-center justify-center gap-1 text-[13px] ${on ? "text-[#1E5C3A] font-bold" : "text-[#5B6472] font-medium"}`}><span className={`px-4 py-0.5 rounded-full ${on ? "bg-[#DDF0E2]" : ""}`}><Icone size={22} aria-hidden="true" /></span>{nom}</button>); })}
      </nav>
    </div>);

  return (
    <div className="lp bg-[#FAF9F6] min-h-[100dvh]">
      <style>{STYLES}</style>
      {ecran}
      {fiche && (phase === "app" || phase === "import") && !edition && <Fiche {...{ fiche, prefs, plan, favoris, basculerFavori, changer }} total={liste.total} fermer={() => setFiche(null)} placer={(s, id) => { remplacer(s, id); setFiche(null); setPhase("app"); allerA("plan"); }} />}
      <div aria-live="polite" className="fixed left-1/2 -translate-x-1/2 bottom-24 w-full max-w-md px-4 z-40 pointer-events-none">
        {toast && <div className="entree pointer-events-auto rounded-2xl bg-[#111827] text-white p-3.5 pl-4 flex items-center gap-3 text-[15px] leading-snug shadow-lg"><span className="flex-1">{toast.texte}</span>{toast.annuler && <button type="button" onClick={() => { toast.annuler(); setToast(null); }} className="min-h-[36px] px-2 font-bold text-[#FEF08A]">Annuler</button>}</div>}
      </div>
    </div>
  );
}

export default LidlPlan;
