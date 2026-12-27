#!/usr/bin/env node
/* ════════════════════════════════════════════════════════════════════════════
   fetch_recipes.js : collecte des recettes en ligne et les convertit au format LidlPlan
   ────────────────────────────────────────────────────────────────────────────
   Lancer :   node fetch_recipes.js            (Node.js 18 ou plus, rien à installer)
   Options :  --off     associe aussi les ingrédients à de vrais produits des marques Lidl
              --frais   ignore le cache et retélécharge tout

   source → recette « brute » → produits Lidl (rayon, prix, macros, allergènes)
          → contrôles → dédoublonnage → recipes_lidl_db.json

   La grille de prix, la conversion des mesures et les garde-fous viennent de LidlPlan.jsx :
   un prix corrigé dans l'app l'est aussi ici. lidl_dictionnaire.js ajoute le reste.

   Une recette dont un ingrédient est inconnu est ÉCARTÉE : sans le reconnaître, on ne peut
   garantir ni ses allergènes ni son prix. Le résumé final liste les ingrédients à ajouter.
   ════════════════════════════════════════════════════════════════════════════ */
const fs = require("fs"), path = require("path");
const DOSSIER = __dirname, CACHE = path.join(DOSSIER, ".cache_recettes");
const option = (o) => process.argv.includes(o);
const fichier = (f) => path.join(DOSSIER, f);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── Clés facultatives (.env) ────────────────────────────────────────────── */
if (fs.existsSync(fichier(".env"))) for (const l of fs.readFileSync(fichier(".env"), "utf8").split(/\r?\n/)) {
  const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const { SPOONACULAR_API_KEY, EDAMAM_APP_ID, EDAMAM_APP_KEY, DEEPL_API_KEY } = process.env;

/* ── Moteur de LidlPlan.jsx (données et fonctions, sans l'interface) ─────── */
const app = (() => {
  const src = fs.readFileSync(fichier("LidlPlan.jsx"), "utf8");
  const code = src.split(/\/\* ═+\n +4\. INTERFACE/)[0].replace(/\r/g, "");
  if (code.length === src.length) throw new Error("LidlPlan.jsx : repère « 4. INTERFACE » introuvable.");
  const icones = src.match(/import \{([^}]+)\} from "lucide-react"/)[1].split(",").map((i) => `const ${i.trim()} = 0;`).join("");
  // base et extra vides : le script part des données écrites à la main, pas de sa propre sortie
  return new Function(`${icones}const base = [], extra = { produits: [], recettes: {} };${code.replace(/^import.*$/gm, "")}
    return { P, PRODUITS, RECETTES, urlPhoto, RAYONS, REGIMES, LEXIQUE, REPERES, reconnaitre, enrichirLidl, lireEtapes, estimerTemps, portion, quantite, sansAccent, tagsRecette, FOURNISSEURS, ALERTES };`)();
})();
const { P, reconnaitre, enrichirLidl, lireEtapes, estimerTemps, portion, quantite, sansAccent, tagsRecette } = app;
const dico = require("./lidl_dictionnaire.js");
for (const p of dico.produits) if (!P[p.id]) { P[p.id] = p; app.PRODUITS.push(p); }
app.LEXIQUE.unshift(...dico.LEXIQUE);
Object.assign(app.REPERES, dico.REPERES);
// Allergènes et aliments exclus cités dans le titre ou les étapes, même absents de la liste
app.ALERTES.push(...dico.ALERTES);

/* ── Réseau : délai entre appels, reprises, cache sur disque ─────────────── */
let echecs = 0;
const prochain = {}; // un rythme par site
async function lire(url, { cle, delai = 150, json = true, options = {} } = {}) {
  const f = path.join(CACHE, `${cle}.${json ? "json" : "txt"}`);
  if (cle && !option("--frais") && fs.existsSync(f)) { const t = fs.readFileSync(f, "utf8"); return json ? JSON.parse(t) : t; }
  const site = new URL(url).host;
  for (let essai = 1; essai <= 4; essai++) {
    const depart = Math.max(Date.now(), prochain[site] || 0);
    prochain[site] = depart + delai;
    await dormir(Math.max(0, depart - Date.now()));
    try {
      const r = await fetch(url, { ...options, headers: { "User-Agent": "LidlPlan/1.0", ...options.headers }, signal: AbortSignal.timeout(20000) });
      if ([400, 401, 402, 403, 404].includes(r.status)) { echecs++; console.warn(`  ! ${site} : réponse ${r.status}`); return null; } // inutile d'insister
      if (!r.ok) { if (r.status === 429) prochain[site] = Date.now() + 5000 * essai; throw new Error(r.status); }
      const t = await r.text(), v = json ? JSON.parse(t) : t;
      if (cle) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(f, t); }
      return v;
    } catch (e) { await dormir(700 * 2 ** essai); }
  }
  echecs++; console.warn(`  ! ${site} ne répond pas, on continue sans.`);
  return null;
}
// Applique f à toute la liste, n à la fois ; une erreur ne bloque jamais les autres.
async function parLots(liste, f, n = 4) {
  const res = [], file = liste.map((x, i) => [x, i]);
  await Promise.all(Array.from({ length: n }, async () => { while (file.length) { const [x, i] = file.shift(); try { res[i] = await f(x); } catch (e) { echecs++; } } }));
  return res.filter(Boolean);
}

/* ── Classement ──────────────────────────────────────────────────────────── */
const PETIT_DEJ = /pancake|crepe|crêpe|waffle|porridge|\boats?\b|oatmeal|overnight|granola|muffin|omelett?e?\b|frittata|scrambled|smoothie|french toast|torrijas|breakfast|shakshu?ka|menemen|eggs? benedict|banana bread|scones?\b|kaiserschmarrn|kropsua|cereal|bread omelette|hangover|damper|syrniki|blini/i;
// Photos d'illustration, prises dans LidlPlan, pour les petits-déjeuners publiés sans photo
const ILLUSTRATIONS = [[/pancake|crepe|crêpe|waffle|kaiserschmarrn|blini/i, "pancakes-banane"], [/toast|torrijas/i, "pain-perdu"], [/smoothie/i, "smoothie-banane"], [/omelet|frittata/i, "omelette-jambon"], [/\begg|english|skillet|breakfast wrap/i, "brouilles-herbes"], [/\boats?\b|oatmeal|porridge|granola|cereal/i, "porridge-pomme"], [/bread|muffin|damper|scone|bun/i, "tartines-confiture"]];
function illustration(titre) {
  const id = (ILLUSTRATIONS.find(([m]) => m.test(titre)) || [])[1], r = id && app.RECETTES.find((x) => x.id === id);
  return r ? app.urlPhoto(r.photo) : "";
}
const PAS_PETIT_DEJ = /soup|curry|noodle|salad|burger|stew|chicken|beef|pork|steak|cornbread|yorkshire|savou?ry/i;
const HORS_SUJET = /cookie|brownie|\bcake|cheesecake|ice cream|cocktail|mojito|caipirinha|\btea\b|\bcoffee|kombucha|kvass|\bjam$|syrup|chutney|tiramisu|pudding(?! chicken)|\bpie\b.*(apple|cherry|pecan)|(apple|cherry|pecan|lemon|pumpkin) pie|tart(s|e)?$|fudge|brigadeiro|lemonade|mimosa|wine$|\bfrosting|ketchup|mayonnaise|\bsauce$|seasoning|pickled|stock|sourdough|\bdough\b|meringue|custard|flan|baklava|donut|doughnut|milkshake|compote|dressing|guacamole|\bdip\b|raita|tzatziki|hummus/i;
const CUISINES = [
  ["Italienne", /ital|pasta|spaghetti|lasagn|risotto|gnocchi|parmigiana|pizza|carbonara|penne|fettuccine/i], ["Française", /french|\bfrance\b|quiche|ratatouille|croque|gratin|boulang|bourguignon|provencal/i],
  ["Mexicaine", /mexic|taco|burrito|quesadilla|enchilada|fajita|carnitas|chili con|tortilla soup/i], ["Indienne", /india|pakistan|banglad|masala|tikka|biryani|biriyani|dahl|dal\b|paneer|korma|karahi|dosa/i],
  ["Asiatique", /chin|cambod|laos|japan|thai|viet|malay|filipin|korea|indones|singap|asia|teriyaki|ramen|\bpho\b|stir.?fry|kung pao|satay|miso|hoisin|szechuan|sichuan|bibimbap|pad see/i],
  ["Méditerranéenne", /greek|greece|turk|spain|spanish|portug|croat|cypr|albania|andorra|mediterr|paella|moussaka|halloumi/i], ["Maghreb & Moyen-Orient", /morocc|tunis|alger|egypt|syria|leban|saudi|iran|israel|palest|middle|arab|afghan|armenia|azerba|tagine|tajine|falafel|couscous|shakshuka|harissa/i],
  ["Américaine", /americ|canad|united states|hawai|cajun|creole|nashville|burger|jambalaya|sloppy|bbq|barbecue/i], ["Caribéenne & Latine", /jamaic|venezuel|argentin|urugu|brazil|chile|peru|colomb|cuba|caribb|latin|costa|barbad|dominic|aruba|cayman|bahamas|antigua|bolivia|ecuador/i],
  ["Britannique", /british|irish|english|scot|welsh|united kingdom|ireland|shepherd|full english|scouse/i], ["Europe du Nord & de l'Est", /polish|poland|russia|ukrain|norw|swed|finn|danish|dutch|german|austri|swiss|belg|slova|lithuan|hungar|bulgar|nether|denmark|estonia|borscht|goulash|stroganoff/i],
  ["Africaine", /kenya|afric|botswana|angola|niger|ghana|tanzan|ethiop|somal|uganda/i], ["Océanienne", /austral|new zealand|zealand/i],
];
const cuisineDe = (origine, titre) => (CUISINES.find(([, m]) => m.test(origine || "")) || CUISINES.find(([, m]) => m.test(titre)) || ["Internationale"])[0];
const estMatinal = (titre) => PETIT_DEJ.test(titre) && !PAS_PETIT_DEJ.test(titre);

/* ── Ingrédient en texte libre : « 1 pound (500g) spaghetti, cooked » ────── */
const UNITES = "kgs?|g|grams?|gr|ml|cl|dl|l|litres?|liters?|cups?|tbsps?|tbs|tablespoons?|tsps?|teaspoons?|pounds?|lbs?|ounces?|oz|cans?|tins?|jars?|packets?|packages?|packs?|pcks|bags?|pots?|tubs?|cloves?|sticks?|slices?|sprigs?|pinch(?:es)?|dash(?:es)?|handfuls?|bunch(?:es)?|stalks?|heads?|knobs?|pieces?|splash|drizzle|quarts?|pints?|leaves|fillets?|large|medium|small";
const SUPERFLU = /\b(boneless|skinless|skin on|bone in|fresh(ly)?|chopped|minced|diced|sliced|cubed|shredded|grated|finely|roughly|coarsely|thinly|thickly|large|medium|small|big|ripe|raw|cooked|uncooked|frozen|peeled|deveined|softened|melted|drained|rinsed|toasted|roasted|organic|good quality|quality|extra|virgin|lean|unsalted|salted|low sodium|reduced sodium|low fat|full fat|warm|cold|hot|plain|pure|dry|dried|ground|heaped|level|of|a|an|some|few|about|approximately|your|favorite|favourite|optional|to taste|for serving|for garnish|for frying|or so|each|whole|baby|leaves?|cloves?|sprigs?|stalks?|heads?|bunch|cubes?|pieces?|chunks?|wedges?)\b/g;
const CORRIGE = [[/ground (beef|pork|lamb|meat|chicken|turkey|chuck)/, "$1 mince"], [/(beef|pork|lamb) mince/, "minced $1"], [/meat mince/, "minced beef"], [/(chicken|turkey|chuck) mince/, "ground $1"]];
// Nom compris par le dictionnaire, ou null. On essaie du plus précis au plus simple.
function nomConnu(nom) {
  const base = sansAccent(nom).replace(/\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
  const essais = [base, base.split(",")[0], base.split(/,| or | \/ |;/)[0]];
  let court = base.split(/,| or |;| - | for /)[0];
  for (const [a, b] of CORRIGE) court = court.replace(a, b);
  essais.push(court, court.replace(SUPERFLU, (m) => (m === "ground" ? m : " ")).replace(/\s+/g, " ").trim(), court.replace(SUPERFLU, " ").replace(/\s+/g, " ").trim());
  for (const e of essais) {
    if (!e) continue;
    const r = reconnaitre(e);
    if (r.ok) return e;
    if ("produit" in r) return null; // explicitement refusé par le dictionnaire
  }
  return null;
}
const manquants = {};
function ligneIngredient(ligne) {
  let t = ligne.replace(/⁄/g, "/").replace(/^\s*[~/+|]\s*/, "").replace(/\s\|\s.*$/, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/(\d)\s*-\s*(\d+\/\d+)/g, "$1 $2").replace(/^(about|approx\.?|approximately|around|ca\.?)\s+/i, "").trim();
  const facultatif = /optional|to taste|if desired/i.test(t);
  const poids = t.match(/\(\s*(?:about |~|approx\.? )?([\d.,]+\s*(?:kg|g|grams?|ml|cl|l))\b[^)]*\)/i);
  const m = t.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").match(new RegExp(`^((?:juice of |zest of )?[\\d½⅓⅔¼¾⅛⅜⅝⅞][\\d\\s./,½⅓⅔¼¾⅛⅜⅝⅞x–-]*(?:to \\d+ )?(?:(?:${UNITES})\\b\\.?)?|(?:an? )?(?:pinch|dash|handful|bunch|splash|drizzle|knob|sprinkle)(?:es|s)?\\b)\\s*(?:of\\s+)?(.+)$`, "i"));
  if (!m && !poids) { // « beef: 1kg », « butter 50 g » : la quantité est à la fin
    const f = t.match(new RegExp(`^(\\D+?)\\s*[:–-]?\\s+(\\d[\\d./\\s]*(?:${UNITES})\\b)`, "i"));
    if (f) return { mesure: f[2].trim(), nom: f[1].trim(), facultatif };
  }
  return { mesure: poids ? poids[1] : m ? m[1].trim() : "", nom: (m ? m[2] : t).trim(), facultatif };
}

/* ── Sources ─────────────────────────────────────────────────────────────── */
// Chaque source rend des recettes « brutes » :
// { id, source, titre, photo, lien, origine, matin, portions?, temps?, ingredients: [{nom, mesure}], etapes, nut? }
const SOURCES = {
  // 1. TheMealDB : sans clé, on parcourt les catégories puis chaque fiche
  async themealdb() {
    const api = "https://www.themealdb.com/api/json/v1/1/";
    const CATEGORIES = ["Breakfast", "Chicken", "Beef", "Pasta", "Seafood", "Vegetarian", "Vegan", "Pork", "Lamb", "Goat", "Miscellaneous", "Side", "Starter", "Dessert"];
    const listes = await parLots(CATEGORIES, async (c) => ((await lire(`${api}filter.php?c=${c}`, { cle: `mdb-cat-${c}` }))?.meals || []).map((m) => ({ ...m, c })));
    // Des desserts, on ne garde que ce qui se mange au petit-déjeuner (pancakes, porridge…)
    const aLire = listes.flat().filter((m) => m.c !== "Dessert" || estMatinal(m.strMeal));
    const fiches = await parLots(aLire, async (m) => (await lire(`${api}lookup.php?i=${m.idMeal}`, { cle: `mdb-${m.idMeal}` }))?.meals?.[0]);
    return fiches.map((m) => {
      const matin = m.strCategory === "Breakfast" || estMatinal(m.strMeal);
      return { ...app.FOURNISSEURS.themealdb.brute(m, matin), id: `themealdb-${m.idMeal}`, source: "themealdb", origine: `${m.strArea || ""} ${m.strCountry || ""}` };
    });
  },

  // 2. DummyJSON : sans clé. Aucune quantité fournie : on met des portions types.
  async dummyjson() {
    const j = await lire("https://dummyjson.com/recipes?limit=0", { cle: "dummyjson" });
    return (j?.recipes || []).filter((r) => !/Dessert|Beverage/.test(r.mealType.filter((x) => x !== "Breakfast").join()) || r.mealType.includes("Breakfast")).map((r) => ({
      id: `dummyjson-${r.id}`, source: "dummyjson", titre: r.name, photo: r.image, lien: `https://dummyjson.com/recipes/${r.id}`, origine: r.cuisine,
      matin: r.mealType.includes("Breakfast") && !r.mealType.includes("Dinner"), portions: r.servings, temps: r.prepTimeMinutes + r.cookTimeMinutes,
      ingredients: r.ingredients.map((nom) => ({ nom, portionType: true })), etapes: r.instructions, kcalSource: r.caloriesPerServing,
    }));
  },

  // 3. based.cooking : 440 recettes du domaine public (fichiers texte sur GitHub), sans clé
  async basedcooking() {
    const depot = "LukeSmithxyz/based.cooking";
    const arbre = await lire(`https://api.github.com/repos/${depot}/git/trees/master?recursive=1`, { cle: "bc-arbre" });
    const pages = (arbre?.tree || []).map((x) => x.path).filter((p) => /^content\/[^_].*\.md$/.test(p));
    return parLots(pages, async (p) => {
      const slug = p.slice(8, -3), t = await lire(`https://raw.githubusercontent.com/${depot}/master/${p}`, { cle: `bc-${slug}`, json: false, delai: 60 });
      if (!t) return null;
      const titre = (t.match(/^title:\s*["']?(.*?)["']?\s*$/m) || [])[1], bloc = (n) => (t.split(new RegExp(`^##+\\s*${n}.*$`, "mi"))[1] || "").split(/^##\s/m)[0];
      const minutes = (m) => m ? (+m[1]) * (/^h/i.test(m[2]) ? 60 : 1) : 0;
      const duree = (n) => minutes(t.match(new RegExp(`${n}[^\\n\\d]*(\\d+)[^\\n]*?(min|h)`, "i")));
      const photo = (t.match(/!\[[^\]]*\]\((\/pix\/[^)\s]+)/) || [])[1], tags = (t.match(/^tags:(.*)$/m) || [])[1] || "";
      const ingredients = bloc("Ingredients").split("\n").filter((l) => /^\s*([-*+]|\d+\.)\s+\S/.test(l)).map((l) => ligneIngredient(l.replace(/^\s*([-*+]|\d+\.)\s+/, "")));
      const etapes = lireEtapes((bloc("(?:Directions|Instructions|Preparation|Method)") || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`#]/g, ""));
      if (!titre || !ingredients.length || !etapes.length || /dessert|drink|sauce|cake|cookie|spread|dip/i.test(tags) && !estMatinal(titre)) return null;
      return { id: `basedcooking-${slug}`, source: "basedcooking", titre, photo: photo ? `https://based.cooking${photo}` : "", lien: `https://based.cooking/${slug}/`, origine: tags,
        matin: estMatinal(titre) || /breakfast/i.test(tags), portions: +(t.match(/Servings?:?\**\s*(\d+)/i) || [])[1] || 0, temps: duree("Prep") && duree("Cook") ? duree("Prep") + duree("Cook") : 0, ingredients, etapes };
    }, 6);
  },

  // 4. Spoonacular : facultatif, clé dans .env. Macros exactes et prix.
  async spoonacular() {
    if (!SPOONACULAR_API_KEY) return null;
    const res = [];
    for (const [type, matin] of [["breakfast", true], ["main course", false]]) for (let page = 0; page < 2; page++) {
      const q = new URLSearchParams({ apiKey: SPOONACULAR_API_KEY, number: "50", offset: String(page * 50), type, sort: "popularity", addRecipeInformation: "true", addRecipeNutrition: "true", fillIngredients: "true", instructionsRequired: "true" });
      const j = await lire(`https://api.spoonacular.com/recipes/complexSearch?${q}`, { delai: 1100 });
      if (!j) return res;
      const macro = (r, n) => r.nutrition?.nutrients?.find((x) => x.name === n)?.amount;
      res.push(...(j.results || []).map((r) => ({
        id: `spoonacular-${r.id}`, source: "spoonacular", titre: r.title, photo: r.image, lien: r.sourceUrl, origine: (r.cuisines || []).join(" "), matin, portions: r.servings, temps: r.readyInMinutes,
        ingredients: (r.extendedIngredients || []).map((x) => ({ nom: x.nameClean || x.name, mesure: `${x.measures.metric.amount} ${x.measures.metric.unitShort}` })),
        etapes: (r.analyzedInstructions || []).flatMap((x) => x.steps.map((e) => e.step)),
        nut: { kcal: macro(r, "Calories"), p: macro(r, "Protein"), g: macro(r, "Carbohydrates"), l: macro(r, "Fat") },
      })));
    }
    return res;
  },

  // 5. Edamam : facultatif, clés dans .env. Ne fournit pas les étapes, seulement le lien.
  async edamam() {
    if (!EDAMAM_APP_ID || !EDAMAM_APP_KEY) return null;
    const res = [];
    for (const [type, q] of [["Breakfast", "eggs"], ["Breakfast", "oats"], ["Breakfast", "yogurt"], ["Dinner", "chicken"], ["Dinner", "pasta"], ["Dinner", "fish"], ["Lunch", "salad"], ["Lunch", "vegetables"]]) {
      const u = new URLSearchParams({ type: "public", app_id: EDAMAM_APP_ID, app_key: EDAMAM_APP_KEY, q, mealType: type });
      const j = await lire(`https://api.edamam.com/api/recipes/v2?${u}`, { delai: 6500, options: { headers: { "Edamam-Account-User": "lidlplan" } } });
      if (!j) return res;
      for (const { recipe: r } of j.hits || []) {
        const n = (c) => (r.totalNutrients?.[c]?.quantity || 0) / r.yield;
        res.push({ id: `edamam-${r.uri.split("_").pop()}`, source: "edamam", titre: r.label, photo: r.image, lien: r.url, origine: (r.cuisineType || []).join(" "), matin: type === "Breakfast", portions: r.yield, temps: r.totalTime || 0,
          ingredients: r.ingredients.map((x) => ({ nom: x.food, mesure: `${Math.round(x.weight)} g` })), etapes: [`Full recipe: ${r.url}`],
          nut: { kcal: n("ENERC_KCAL"), p: n("PROCNT"), g: n("CHOCDF"), l: n("FAT") } });
      }
    }
    return res;
  },
};
// Leurs conditions interdisent de conserver les recettes sans accord (voir .env.example) :
// jamais dans le fichier que tu publies.
const NON_REDISTRIBUABLES = ["spoonacular", "edamam"];

/* ── Conversion au format LidlPlan ───────────────────────────────────────── */
const FECULENTS = ["pates", "spaghetti", "riz", "nouilles", "nouilles_riz", "couscous", "boulgour", "quinoa", "polenta", "semoule", "farine", "avoine"];
// Quantité type par personne, quand la source n'en donne pas (DummyJSON)
function portionType(p) {
  if (p.basique) return (p.poids || 10) * 0.5;
  if (p.rayon === "viande" || ["colin", "saumon", "tofu"].includes(p.id)) return 130;
  if (FECULENTS.includes(p.id)) return 75;
  if (p.u === "u") return p.poids * (p.poids < 20 ? 1 : 0.5);
  if (p.rayon === "frais") return p.u === "ml" ? 100 : 30;
  if (p.rayon === "legumes" || p.rayon === "surgeles") return p.pack <= 25 ? 5 : 80;
  return p.id === "coco" ? 100 : /haricots|pois_chiches|lentilles|pulpe|ananas|pate_pizza/.test(p.id) ? 90 : 20;
}
const NOM_RAYON = { viande: "Viandes & Poissons", legumes: "Fruits & Légumes", frais: "Frais & Crémerie", boulangerie: "Boulangerie", surgeles: "Surgelés" };
const SUCRE = new Set(["confiture", "miel", "cannelle", "sucre", "levure", "levure_boulanger", "vanille", "chocolat", "cacao", "raisins", "amandes", "noix", "noisettes", "pistaches", "avoine", "cereales", "farine", "coco_rapee", "poudre_amandes", "farine_coco", "farine_riz", "abricots_secs", "pruneaux", "dattes", "cranberries", "ananas", "peche", "melasse", "gelatine", "lait_concentre_sucre", "lait_vegetal", "lait_amande", "lait_soja", "graines", "jus_ananas", "jus_pomme", "beurre_cacahuete", "maizena"]);
const rayonLidl = (p) => NOM_RAYON[p.rayon] || (SUCRE.has(p.id) ? "Épicerie Sucrée" : "Épicerie Salée");
const NOM_ALLERGENE = { gluten: "Gluten", lait: "Lait", oeuf: "Œufs", poisson: "Poisson", crustaces: "Crustacés", mollusques: "Mollusques", arachide: "Arachides", coque: "Fruits à coque", sesame: "Sésame", soja: "Soja", moutarde: "Moutarde", celeri: "Céleri", sulfites: "Sulfites" };
const arrondi = (n) => Math.round(n * 100) / 100;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const ETAPES_FR = fs.existsSync(fichier("etapes_fr.json")) ? JSON.parse(fs.readFileSync(fichier("etapes_fr.json"), "utf8")) : {};
const FR = fs.existsSync(fichier("traductions_fr.json")) ? JSON.parse(fs.readFileSync(fichier("traductions_fr.json"), "utf8")) : {};
const rejets = { "ingrédient inconnu": 0, "hors sujet (dessert, sauce, boisson)": 0, "conversion douteuse": 0, "accompagnement ou pain, pas un repas": 0, "sans photo": 0, "étapes absentes": 0, doublon: 0 };
function convertir(b) {
  if (FR[b.titre] === null || (!b.matin && HORS_SUJET.test(b.titre))) { rejets["hors sujet (dessert, sauce, boisson)"]++; return null; }
  const inconnus = [], ingredients = [];
  for (const x of b.ingredients) {
    const nom = nomConnu(x.nom);
    if (!nom) { if (!x.facultatif) inconnus.push(sansAccent(x.nom)); continue; }
    const p = reconnaitre(nom).produit;
    if (x.portionType) { if (p) ingredients.push({ produit: p.id, q: (portionType(p) * b.portions) / (p.poids || 1) }); }
    else ingredients.push({ nom, mesure: x.mesure });
  }
  if (inconnus.length) { for (const n of inconnus) manquants[n] = (manquants[n] || 0) + 1; rejets["ingrédient inconnu"]++; return null; }
  if (!b.photo && b.matin) { b.photo = illustration(b.titre); b.photoIllustration = !!b.photo; }
  if (!b.photo) { rejets["sans photo"]++; return null; }
  // Le moteur de l'app écarte au-delà de 150 min ; un plat mijoté peut durer 4 h : on contrôle ici.
  const texte = b.etapes.join(" ");
  if (texte.length < 60) { rejets["étapes absentes"]++; return null; }
  const temps = b.temps || estimerTemps(texte, b.ingredients.length);
  const r = temps <= 240 && enrichirLidl({ ...b, ingredients, temps: 60, langue: "en" });
  if (!r) { rejets["conversion douteuse"]++; return null; }
  // Second contrôle des allergènes, sur les libellés d'origine : « sesame seed burger buns »
  const vo = b.ingredients.map((x) => sansAccent(x.nom)).join(" | ").replace(/coconut (milk|cream)|butter ?beans|egg ?plants?|(ground )?nutmeg|butternut|oyster (sauce|mushrooms?)|(rice|corn|buckwheat|chickpea|gram|tapioca|coconut) ?flour|rice (stick |paper )?(noodles?|vermicelli)|corn tortillas?/g, " ").replace(/(peanut|almond) (butter|milk)/g, "$1").replace(/(soya?|oat) milk/g, " ");
  r.tagsTexte = [...new Set([...r.tagsTexte, ...app.ALERTES.filter(([m]) => m.test(vo)).flatMap(([, t]) => t)])];
  r.id = b.id; r.temps = temps;
  if (b.kcalSource) { const v = portion(r, 1), f = b.kcalSource / v.kcal; r.nut = { kcal: b.kcalSource, p: v.p * f, g: v.g * f, l: v.l * f }; }
  // Un pain, un riz nature ou une salade de chou ne font pas un déjeuner
  const v = portion(r, 1), nature = v.ing.reduce((s, [id, q]) => s + (/^(farine|riz|semoule|polenta|maizena|farine_riz|beurre|sucre|huile|tournesol|margarine)$/.test(id) ? (P[id].kcal * q * (P[id].poids || 1)) / 100 : 0), 0);
  if (!b.matin && (v.p < 8 || v.kcal < 250 || v.prix < 0.7 || nature > v.kcal * 0.75)) { rejets["accompagnement ou pain, pas un repas"]++; return null; }
  if (b.matin && (v.kcal < 180 || v.prix < 0.3)) { rejets["accompagnement ou pain, pas un repas"]++; return null; }
  if (b.matin && (b.titre.length < 3 || /^(oat milk|yogurt|grits)$/i.test(b.titre))) { rejets["hors sujet (dessert, sauce, boisson)"]++; return null; }
  return { b, r };
}

function formater({ b, r }, nom, etapes) {
  const v = portion(r, 1), tags = tagsRecette(r), texte = `${b.titre} ${b.etapes.join(" ")}`.toLowerCase();
  const legumes = r.ing.reduce((s, [id, q]) => s + (P[id].rayon === "legumes" ? q * (P[id].poids || 1) : 0), 0);
  const sansChair = !["viande", "poisson", "fruits_de_mer"].some((t) => tags.has(t));
  // Appareils : ceux que la recette demande, plus l'air fryer quand il remplace vraiment le four
  const airfryer = /air ?fr(y|ied)/.test(texte) || (/\b(roast|bake|baked|crispy|breaded|wings|wedges|nuggets|drumsticks)\b/.test(texte) && /chicken|wings|potato|fries|salmon|fish|falafel|cauliflower|nugget|sausage|vegetable/i.test(b.titre) && r.temps <= 75 && !/soup|stew|curry|casserole|\bpie\b|pasta|lasagn|gratin/i.test(b.titre));
  const mijoteuse = /slow ?cooker|crock ?pot/.test(texte) || (r.temps >= 90 && /simmer|stew|braise/.test(texte));
  const grill = /\b(grill|grilled|barbecue|bbq|griddle)\b/.test(texte);
  const four = r.equip.some((e) => e.includes("four")), plaque = r.equip.some((e) => e.includes("plaque"));
  const sansCuisson = !/\b(cook|heat|boil|fry|bake|oven|pan|simmer|grill|toast|roast|microwave|stove)/.test(texte);
  if (sansCuisson) r.equip = [];
  else r.equip = r.equip.map((e) => e.includes("four") && airfryer ? ["four", "airfryer"] : e.includes("plaque") && mijoteuse ? ["plaque", "mijoteuse"] : e);
  const midi = /salad|sandwich|wrap|bowl|burger|taco|quesadilla|croque|sub\b|tortilla|falafel|omelet|egg/i.test(b.titre) || r.temps <= 25;
  const all = new Set([...tags].map((t) => t === "fruits_de_mer" ? "" : t));
  for (const [id] of r.ing) { for (const a of [...(P[id].allergenes || []), ...(dico.ALLERGENES[id] || [])]) all.add(a); if (P[id].tags.includes("fruits_de_mer") && !["moules", "calamars"].includes(id)) all.add("crustaces"); }
  if (tags.has("fruits_de_mer") && !all.has("crustaces") && !all.has("mollusques")) all.add("crustaces");
  return {
    id: b.id, source: b.source, nom, type_repas: b.matin ? "petit-dejeuner" : midi ? "midi" : "soir", cuisine: cuisineDe(b.origine, b.titre),
    tags: [v.p >= (b.matin ? 15 : 28) && "Protéiné", r.temps <= 25 && !r.repos && "Rapide", v.l * 9 > v.kcal * 0.45 && "Gourmand", legumes >= (b.matin ? 80 : 150) && v.kcal < 650 && "Healthy", sansChair && "Végétarien", airfryer && "Air fryer", r.temps >= 75 && !b.matin && "Batch cooking", /pasta|spaghetti|lasagn|burger|pizza|meatball|pancake|waffle|pie\b|mac|crepe|nugget|gratin|quesadilla/i.test(b.titre) && "En famille"].filter(Boolean),
    // Même règle stricte que l'app : un fromage à présure animale n'est pas végétarien
    regime: ["Aucun", ...[["vegetarien", "Végétarien"], ["gluten", "Sans gluten"], ["lactose", "Sans lactose"]].filter(([id]) => !app.REGIMES.find((x) => x.id === id).interdit.some((t) => tags.has(t))).map((x) => x[1])],
    equipement: sansCuisson ? [] : [four && "Four", plaque && "Plaque", airfryer && "Air fryer", grill && "Grill", mijoteuse && "Mijoteuse"].filter(Boolean),
    temps_prep_min: r.temps, calories: Math.round(v.kcal), proteines_g: Math.round(v.p), glucides_g: Math.round(v.g), lipides_g: Math.round(v.l), prix_par_assiette: arrondi(v.prix), image: b.photo,
    ingredients: v.ing.map(([id, q]) => ({ nom: P[id].nom, quantite: quantite(P[id], q), rayon_lidl: rayonLidl(P[id]), prix_estime: arrondi((q / P[id].pack) * P[id].prix) })),
    etapes, allergenes: Object.keys(NOM_ALLERGENE).filter((a) => all.has(a)).map((a) => NOM_ALLERGENE[a]),
  };
}

/* ── Dédoublonnage : mêmes mots importants dans le titre ─────────────────── */
const VIDES = new Set("a an the with and of in on la le les de du des et au aux en a l d style easy simple homemade home made classic best recipe my facon maison".split(" "));
const mots = (t) => new Set(sansAccent(t).replace(/[^a-z ]/g, " ").split(/\s+/).filter((m) => m && !VIDES.has(m)).map((m) => m.replace(/(es|s)$/, "")));
function semblables(a, b) {
  const commun = [...a].filter((m) => b.has(m)).length;
  return commun > 0 && commun / (a.size + b.size - commun) >= 0.75;
}

/* ── Traduction ──────────────────────────────────────────────────────────── */
// Titres : traductions_fr.json (null = recette à écarter). Étapes : etapes_fr.json. Ce qui manque passe par DeepL si une clé est fournie.
// Temps, appareils et allergènes restent calculés sur le texte d'origine.
const memoireDeepl = path.join(CACHE, "deepl.json");
async function traduire(textes) {
  const memo = fs.existsSync(memoireDeepl) ? JSON.parse(fs.readFileSync(memoireDeepl, "utf8")) : {};
  const aFaire = DEEPL_API_KEY ? [...new Set(textes)].filter((t) => !memo[t]) : [];
  const hote = (DEEPL_API_KEY || "").endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  for (let i = 0; i < aFaire.length; i += 40) {
    const lot = aFaire.slice(i, i + 40);
    const j = await lire(`https://${hote}/v2/translate`, { delai: 400, options: { method: "POST", headers: { Authorization: `DeepL-Auth-Key ${DEEPL_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ text: lot, source_lang: "EN", target_lang: "FR" }) } });
    if (!j?.translations) { console.warn("  ! Traduction interrompue : le reste des étapes demeure en anglais."); break; }
    lot.forEach((t, k) => { memo[t] = j.translations[k].text; });
    fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(memoireDeepl, JSON.stringify(memo));
  }
  return (t) => memo[t];
}

/* ── Open Food Facts : vrais produits Lidl en face des ingrédients (--off) ─ */
async function produitsOFF() {
  const MARQUES = ["milbona", "combino", "freshona", "kania", "vemondo", "crownfield", "italiamo", "golden-sun"], trouves = {};
  const catalogue = [];
  for (const m of MARQUES) { // 10 recherches par minute au plus : on espace
    const j = await lire(`https://fr.openfoodfacts.org/api/v2/search?brands_tags=${m}&fields=code,product_name,brands,quantity&page_size=50`, { cle: `off-${m}`, delai: 6500 });
    catalogue.push(...(j?.products || []).filter((x) => x.product_name));
  }
  // Même premier mot, un seul mot en plus, et pas le nom d'un autre ingrédient (« Petits pois carottes »)
  const premiers = new Set(Object.values(P).map((p) => [...mots(p.nom)][0]));
  for (const p of Object.values(P)) {
    const cible = [...mots(p.nom)];
    const x = catalogue.find((c) => { const n = mots(c.product_name); const plus = [...n].filter((w) => !cible.includes(w)); return [...n][0] === cible[0] && cible.every((w) => n.has(w)) && plus.length <= 1 && !plus.some((w) => premiers.has(w)); });
    if (x) trouves[p.id] = { nom: x.product_name.trim(), marque: x.brands, quantite: x.quantity || "", code: x.code };
  }
  return trouves;
}

/* ── Programme principal ─────────────────────────────────────────────────── */
const compter = (l, f) => Object.entries(l.reduce((o, x) => { const k = f(x); o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]);
const ecrire = (f, v) => fs.writeFileSync(fichier(f), JSON.stringify(v, null, 1) + "\n");

async function main() {
  const brutes = [];
  await Promise.all(Object.entries(SOURCES).map(async ([nom, f]) => {
    try {
      const l = await f();
      console.log(l ? `${nom} : ${l.length} recettes lues` : `${nom} : ignoré (pas de clé dans .env)`);
      if (l) brutes.push(...l);
    } catch (e) { echecs++; console.warn(`${nom} : source abandonnée (${e.message})`); }
  }));
  // Ordre fixe, pour que deux lancements donnent le même résultat
  const rang = Object.keys(SOURCES);
  brutes.sort((a, b) => rang.indexOf(a.source) - rang.indexOf(b.source) || (a.id < b.id ? -1 : 1));

  const gardees = [], vus = [];
  for (const b of brutes) {
    const x = convertir(b);
    if (!x) continue;
    const nom = FR[b.titre], m = [mots(b.titre), ...(nom ? [mots(nom)] : [])];
    if (vus.some((v) => v.some((a) => m.some((c) => semblables(a, c))))) { rejets.doublon++; continue; }
    vus.push(m); gardees.push(x);
  }
  if (!gardees.length) { console.error("\nAucune recette obtenue : vérifie ta connexion. Les fichiers existants ne sont pas modifiés."); process.exit(1); }

  const tr = await traduire(gardees.flatMap(({ b }) => [...(ETAPES_FR[b.id] ? [] : b.etapes), ...(FR[b.titre] ? [] : [b.titre])]));
  const base = [], extra = {};
  for (const x of gardees) {
    const { b, r } = x, etapes = ETAPES_FR[b.id] || (b.etapes.every((e) => tr(e)) ? b.etapes.map(tr) : null);
    base.push(formater(x, FR[b.titre] || tr(b.titre) || cap(b.titre), etapes || b.etapes));
    extra[b.id] = { lien: b.lien, langue: etapes ? "fr" : "en", equip: r.equip, ing: r.ing, tagsTexte: r.tagsTexte, ...(r.repos && { repos: true }), ...(b.photoIllustration && { photoIllustration: true }), vo: b.ingredients.map((i) => `${i.mesure || ""} ${i.nom}`.trim()) };
  }
  const off = option("--off") ? await produitsOFF() : {};
  const publiques = base.filter((r) => !NON_REDISTRIBUABLES.includes(r.source));
  const complement = (l) => ({
    // Ce que le format strict ne contient pas, mais dont l'app a besoin : paquets, sources, liens
    produits: dico.produits.filter((p) => l.some((r) => extra[r.id].ing.some(([id]) => id === p.id))).map(({ allergenes, ...p }) => p),
    marques: off, recettes: Object.fromEntries(l.map((r) => [r.id, extra[r.id]])),
  });
  ecrire("recipes_lidl_db.json", publiques); ecrire("recipes_lidl_extra.json", complement(publiques));
  if (base.length > publiques.length) { ecrire("recipes_lidl_db.local.json", base); ecrire("recipes_lidl_extra.local.json", complement(base)); }

  const ligne = (t, l) => console.log(`\n${t}\n${l.map(([k, n]) => `  ${String(n).padStart(4)}  ${k}`).join("\n")}`);
  console.log(`\n════ ${base.length} recettes uniques ════`);
  ligne("Par repas", compter(base, (r) => r.type_repas)); ligne("Par cuisine", compter(base, (r) => r.cuisine)); ligne("Par source", compter(base, (r) => r.source)); ligne("Écartées", Object.entries(rejets));
  for (const [nom, f, min, max] of [["petit-déjeuner", (r) => r.type_repas === "petit-dejeuner", 0.8, 2.2], ["midi et soir", (r) => r.type_repas !== "petit-dejeuner", 1.8, 4.5]]) {
    const l = base.filter(f).map((r) => r.prix_par_assiette).sort((a, b) => a - b);
    if (l.length) console.log(`\nPrix ${nom} : médiane ${l[l.length >> 1].toFixed(2)} €, de ${l[0].toFixed(2)} à ${l[l.length - 1].toFixed(2)} € ; ${l.filter((x) => x >= min && x <= max).length} sur ${l.length} entre ${min.toFixed(2)} et ${max.toFixed(2)} €`);
  }
  const m = Object.entries(manquants).sort((a, b) => b[1] - a[1]);
  if (m.length) console.log(`\nIngrédients inconnus les plus fréquents (à ajouter dans lidl_dictionnaire.js) :\n  ${m.slice(0, option("--tout") ? 999 : 15).map(([n, c]) => `${n} (${c})`).join(", ")}`);
  const anglais = gardees.filter(({ b }) => extra[b.id].langue === "en").length, titres = gardees.filter(({ b }) => !FR[b.titre] && !tr(b.titre));
  if (anglais) console.log(`\n${anglais} recettes ont leurs étapes en anglais${DEEPL_API_KEY ? "" : " : ajoute-les dans etapes_fr.json, ou DEEPL_API_KEY dans .env"}.`);
  if (titres.length) { console.log(`${titres.length} titres non traduits.`); if (option("--titres")) console.log(titres.map(({ b }) => b.titre).join("\n")); }
  if (off && Object.keys(off).length) console.log(`${Object.keys(off).length} ingrédients associés à un produit Lidl d'Open Food Facts.`);
  if (echecs) console.log(`${echecs} appels ont échoué : relance le script, le cache évite de tout refaire.`);
  console.log(`\nÉcrit : recipes_lidl_db.json (${publiques.length} recettes) et recipes_lidl_extra.json${base.length > publiques.length ? "\nAvec Spoonacular et Edamam : recipes_lidl_db.local.json, à garder pour toi (voir .env.example)" : ""}`);
}
main().catch((e) => { console.error("Erreur :", e.message); process.exit(1); });
