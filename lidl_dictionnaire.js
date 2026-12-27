/* Dictionnaire complémentaire de fetch_recipes.js
   Les produits courants (prix relevés et datés) sont lus dans LidlPlan.jsx. Ici : les produits
   supplémentaires rencontrés dans les recettes en ligne. LEURS PRIX ET VALEURS SONT ESTIMÉS.

   PRODUITS   id | nom | rayon | unité | pack | conditionnement | prix € | kcal | prot | gluc | lip | tags | allergènes
              unité : g, ml, ou « u:poids:nom de la pièce » ; « * » après l'id = basique de placard
              tags : servent aux exclusions de l'app (gluten, lait, viande…) */
const PRODUITS = `
aneth | Aneth frais | legumes | g | 25 | bouquet 25 g | 0.89 | 43 | 3.5 | 5 | 1.1 | |
vin_blanc | Vin blanc de cuisine | epicerie | ml | 750 | bouteille 75 cl | 2.49 | 70 | 0.1 | 1 | 0 | | sulfites
vin_rouge | Vin rouge de cuisine | epicerie | ml | 750 | bouteille 75 cl | 2.49 | 75 | 0.1 | 1.5 | 0 | | sulfites
biere | Bière blonde | epicerie | ml | 500 | canette 50 cl | 0.69 | 40 | 0.4 | 3 | 0 | gluten |
nouilles_riz | Nouilles de riz | epicerie | g | 250 | paquet 250 g | 1.49 | 355 | 7 | 79 | 0.8 | |
agneau | Agneau à mijoter | viande | g | 600 | barquette 600 g | 9.99 | 220 | 18 | 0 | 16 | viande |
agneau_hache | Agneau haché | viande | g | 400 | barquette 400 g | 6.49 | 240 | 17 | 0 | 19 | viande |
cotelettes_agneau | Côtelettes d'agneau | viande | g | 400 | barquette 400 g | 7.49 | 250 | 18 | 0 | 20 | viande |
canard | Cuisses de canard | viande | g | 700 | barquette de 2 | 6.99 | 220 | 18 | 0 | 16 | viande |
steak_boeuf | Steak de bœuf à griller | viande | g | 300 | barquette 300 g | 5.99 | 150 | 22 | 0 | 7 | viande boeuf |
cotes_porc | Côtes de porc | viande | g | 600 | barquette 600 g | 4.49 | 200 | 20 | 0 | 13 | viande porc |
poitrine_porc | Poitrine de porc | viande | g | 500 | barquette 500 g | 4.49 | 330 | 16 | 0 | 29 | viande porc |
ailes_poulet | Ailes de poulet | viande | g | 1000 | barquette 1 kg | 4.49 | 200 | 18 | 0 | 14 | viande |
foies_volaille | Foies de volaille | viande | g | 500 | barquette 500 g | 2.29 | 119 | 17 | 0.7 | 4.8 | viande |
corned_beef | Corned-beef | viande | g | 340 | boîte 340 g | 3.49 | 220 | 24 | 0.5 | 13 | viande boeuf |
saumon_fume | Saumon fumé | viande | g | 140 | paquet 140 g | 5.52 | 184 | 22.2 | 0.1 | 10.5 | poisson saumon |
haddock | Haddock fumé | viande | g | 250 | sachet 250 g | 4.99 | 95 | 22 | 0 | 0.6 | poisson |
morue | Morue salée | viande | g | 400 | sachet 400 g | 6.99 | 105 | 24 | 0 | 0.7 | poisson |
maquereau | Filets de maquereau | viande | g | 250 | barquette 250 g | 3.49 | 220 | 18 | 0 | 16 | poisson |
truite | Filets de truite | viande | g | 250 | barquette 250 g | 4.99 | 145 | 20 | 0 | 7 | poisson |
sardines | Sardines à l'huile | viande | g | 95 | boîte 135 g | 0.99 | 210 | 24 | 0 | 12.5 | poisson |
anchois | Filets d'anchois | viande | g | 30 | boîte 50 g | 1.29 | 200 | 25 | 0 | 11 | poisson |
moules | Moules | viande | g | 700 | barquette 1,4 kg | 4.99 | 86 | 12 | 3.7 | 2.2 | fruits_de_mer | mollusques
calamars | Anneaux de calamar | surgeles | g | 400 | sachet 400 g | 4.49 | 80 | 16 | 1 | 1.2 | fruits_de_mer | mollusques
fruits_de_mer | Cocktail de fruits de mer | surgeles | g | 400 | sachet 400 g | 3.99 | 75 | 14 | 1 | 1.5 | fruits_de_mer | mollusques
betterave | Betteraves cuites | legumes | g | 500 | sachet 500 g | 1.19 | 44 | 1.7 | 8 | 0.2 | |
courge | Courge butternut | legumes | g | 1000 | pièce, env. 1 kg | 1.79 | 40 | 1 | 8 | 0.1 | |
roquette | Roquette | legumes | g | 125 | sachet 125 g | 1.09 | 25 | 2.6 | 2 | 0.7 | |
fenouil | Fenouil | legumes | g | 400 | pièce, env. 400 g | 1.29 | 25 | 1.2 | 4 | 0.2 | |
kale | Chou kale | legumes | g | 200 | sachet 200 g | 1.79 | 40 | 3.3 | 5 | 0.9 | chou |
chou_chinois | Chou chinois ou pak choï | legumes | g | 500 | pièce, env. 500 g | 1.49 | 14 | 1.3 | 1.5 | 0.2 | chou |
choux_bruxelles | Choux de Bruxelles | surgeles | g | 750 | sachet 750 g | 1.79 | 43 | 3.4 | 5 | 0.4 | chou |
chou_fleur | Chou-fleur | legumes | g | 800 | pièce | 1.99 | 25 | 1.9 | 3 | 0.3 | chou |
celeri_rave | Céleri-rave | legumes | g | 800 | pièce | 1.49 | 35 | 1.5 | 5 | 0.3 | | celeri
navet | Navets | legumes | g | 500 | filet 500 g | 1.29 | 25 | 0.9 | 4.5 | 0.1 | |
panais | Panais | legumes | g | 500 | filet 500 g | 1.49 | 65 | 1.2 | 13 | 0.3 | |
radis | Radis | legumes | g | 200 | botte | 0.99 | 16 | 0.7 | 2.5 | 0.1 | |
asperges | Asperges vertes | legumes | g | 400 | botte 400 g | 2.99 | 22 | 2.4 | 2 | 0.1 | |
soja_pousses | Pousses de soja | legumes | g | 300 | sachet 300 g | 0.99 | 30 | 3 | 4 | 0.2 | |
pois_gourmands | Pois gourmands | legumes | g | 200 | barquette 200 g | 1.79 | 42 | 2.8 | 6 | 0.2 | |
epi_mais | Épis de maïs | legumes | u:200:épi | 2 | sachet de 2 | 1.49 | 90 | 3 | 17 | 1.3 | |
piment_doux | Poivrons grillés en bocal | epicerie | g | 340 | bocal 340 g | 1.69 | 35 | 1 | 6 | 0.5 | poivron |
plantain | Banane plantain | legumes | u:180:pièce | 1 | pièce | 0.69 | 122 | 1.3 | 29 | 0.4 | |
citronnelle | Citronnelle | legumes | u:15:tige | 3 | sachet de 3 | 0.99 | 99 | 1.8 | 25 | 0.5 | |
mangue | Mangue | legumes | u:220:pièce | 1 | pièce | 1.29 | 65 | 0.6 | 14 | 0.3 | |
ananas | Ananas en morceaux | epicerie | g | 340 | boîte 565 g | 1.19 | 65 | 0.4 | 15 | 0.1 | |
peche | Pêches au sirop | epicerie | g | 470 | boîte 820 g | 1.59 | 70 | 0.4 | 16 | 0.1 | |
poire | Poires | legumes | u:160:pièce | 6 | barquette 1 kg | 2.19 | 55 | 0.4 | 11 | 0.2 | |
abricots_secs | Abricots secs | epicerie | g | 250 | sachet 250 g | 2.29 | 240 | 3.1 | 53 | 0.5 | | sulfites
pruneaux | Pruneaux | epicerie | g | 500 | sachet 500 g | 2.49 | 230 | 2 | 55 | 0.4 | |
dattes | Dattes | epicerie | g | 250 | barquette 250 g | 1.99 | 290 | 2 | 65 | 0.3 | |
cranberries | Cranberries séchées | epicerie | g | 150 | sachet 150 g | 1.49 | 330 | 0.2 | 78 | 1.2 | |
coco_rapee | Noix de coco râpée | epicerie | g | 200 | sachet 200 g | 1.29 | 660 | 6 | 9 | 65 | coco |
pignons | Pignons de pin | epicerie | g | 60 | sachet 60 g | 2.49 | 690 | 14 | 7 | 66 | coque |
pistaches | Pistaches décortiquées | epicerie | g | 100 | sachet 100 g | 2.99 | 600 | 21 | 17 | 48 | coque |
noisettes | Noisettes | epicerie | g | 200 | sachet 200 g | 2.79 | 650 | 15 | 7 | 61 | coque |
marrons | Marrons cuits | epicerie | g | 400 | bocal 400 g | 3.49 | 170 | 3 | 34 | 1.5 | |
graines | Graines de lin, chia ou pavot | epicerie | g | 250 | sachet 250 g | 1.99 | 480 | 19 | 8 | 34 | |
tahini | Purée de sésame (tahini) | epicerie | g | 250 | pot 250 g | 2.49 | 620 | 22 | 10 | 54 | sesame |
houmous | Houmous | frais | g | 200 | pot 200 g | 1.29 | 280 | 7 | 11 | 22 | pois_chiches sesame |
tofu | Tofu ferme | frais | g | 400 | paquet 2 × 200 g | 1.99 | 130 | 14 | 1.5 | 8 | | soja
falafels | Falafels | frais | g | 200 | paquet 200 g | 1.79 | 250 | 7 | 25 | 12 | pois_chiches gluten sesame |
lait_vegetal | Boisson à l'avoine | epicerie | ml | 1000 | brique 1 l | 1.09 | 45 | 0.8 | 7 | 1.4 | gluten |
lait_amande | Boisson à l'amande | epicerie | ml | 1000 | brique 1 l | 1.39 | 24 | 0.5 | 2.5 | 1.2 | coque |
lait_soja | Boisson au soja | epicerie | ml | 1000 | brique 1 l | 0.99 | 38 | 3.3 | 2 | 1.8 | | soja
lait_concentre | Lait concentré non sucré | epicerie | ml | 410 | boîte 410 g | 1.19 | 135 | 7 | 10 | 7.5 | lait |
lait_concentre_sucre | Lait concentré sucré | epicerie | g | 397 | boîte 397 g | 1.69 | 325 | 8 | 55 | 8 | lait |
lait_ribot | Lait fermenté (ribot) | frais | ml | 1000 | bouteille 1 l | 1.29 | 40 | 3.4 | 4.5 | 0.5 | lait |
chevre | Bûche de chèvre | frais | g | 200 | bûche 200 g | 1.79 | 290 | 18 | 1 | 24 | lait presure |
gouda | Gouda ou édam | frais | g | 200 | tranches 200 g | 1.59 | 350 | 25 | 0 | 28 | lait presure |
gruyere | Gruyère suisse | frais | g | 200 | morceau 200 g | 3.29 | 410 | 27 | 0 | 33 | lait presure |
fromage_bleu | Fromage bleu | frais | g | 150 | portion 150 g | 1.79 | 350 | 20 | 1 | 29 | lait presure |
brie | Brie | frais | g | 200 | portion 200 g | 1.49 | 330 | 19 | 0.5 | 28 | lait presure |
fromage_brebis | Fromage de brebis affiné | frais | g | 200 | morceau 200 g | 3.99 | 400 | 25 | 0.5 | 33 | lait presure |
ricotta | Ricotta | frais | g | 250 | pot 250 g | 1.29 | 150 | 9 | 3.5 | 11 | lait |
halloumi | Fromage à griller | frais | g | 200 | paquet 200 g | 2.79 | 320 | 21 | 2 | 25 | lait presure |
saindoux | Saindoux | frais | g | 250 | plaquette 250 g | 1.29 | 900 | 0 | 0 | 100 | viande porc |
margarine | Margarine végétale | frais | g | 500 | barquette 500 g | 1.49 | 600 | 0.2 | 0.5 | 66 | |
huile_coco* | Huile de coco | epicerie | u:9:c. à soupe | 35 | pot 300 ml | 2.99 | 900 | 0 | 0 | 100 | coco |
huile_arachide* | Huile d'arachide | epicerie | u:9:c. à soupe | 101 | bouteille 1 l | 3.49 | 900 | 0 | 0 | 100 | arachide |
pate_brisee | Pâte brisée | frais | g | 230 | rouleau 230 g | 0.65 | 430 | 6 | 47 | 24 | gluten |
pate_filo | Pâte filo | frais | g | 250 | paquet 250 g | 1.79 | 300 | 8 | 62 | 2 | gluten |
pate_pizza | Pâte à pizza | frais | g | 260 | rouleau 260 g | 0.99 | 270 | 8 | 48 | 5 | gluten |
gnocchis | Gnocchis | frais | g | 500 | paquet 500 g | 0.99 | 165 | 4 | 34 | 0.7 | gluten |
lasagnes | Feuilles de lasagne | epicerie | g | 500 | paquet 500 g | 0.99 | 355 | 12.5 | 71 | 1.5 | gluten |
galettes_mais | Tortillas de maïs | boulangerie | u:30:pièce | 10 | sachet de 10 | 1.79 | 230 | 5.5 | 45 | 2.5 | |
tacos_coques | Coques à tacos | epicerie | u:13:pièce | 12 | boîte de 12 | 1.49 | 480 | 7 | 60 | 23 | |
galettes_riz | Galettes de riz | epicerie | u:10:feuille | 20 | paquet 200 g | 1.99 | 340 | 0.5 | 84 | 0.2 | |
croissant | Croissants | boulangerie | u:45:pièce | 6 | sachet de 6 | 1.79 | 410 | 8 | 45 | 21 | gluten lait oeuf |
polenta | Semoule de maïs (polenta) | epicerie | g | 500 | paquet 500 g | 1.19 | 350 | 8 | 74 | 1.8 | |
semoule | Semoule de blé fine | epicerie | g | 500 | paquet 500 g | 0.89 | 350 | 12 | 71 | 1.2 | gluten |
boulgour | Boulgour | epicerie | g | 500 | paquet 500 g | 1.29 | 345 | 12 | 68 | 1.5 | gluten |
quinoa | Quinoa | epicerie | g | 400 | paquet 400 g | 2.49 | 360 | 14 | 60 | 6 | |
sarrasin | Farine ou grains de sarrasin | epicerie | g | 500 | paquet 500 g | 1.99 | 345 | 12 | 68 | 3 | |
farine_riz | Farine de riz ou de tapioca | epicerie | g | 500 | paquet 500 g | 1.99 | 360 | 5 | 81 | 1 | |
farine_coco | Farine de coco | epicerie | g | 400 | sachet 400 g | 3.49 | 350 | 18 | 20 | 12 | coco |
farine_pois_chiches | Farine de pois chiches | epicerie | g | 400 | sachet 400 g | 2.29 | 360 | 21 | 52 | 6 | pois_chiches |
poudre_amandes | Poudre d'amandes | epicerie | g | 200 | sachet 200 g | 2.49 | 620 | 24 | 6 | 54 | coque |
cereales | Céréales complètes | epicerie | g | 500 | paquet 500 g | 1.79 | 370 | 9 | 74 | 3 | gluten |
chips | Chips de maïs | epicerie | g | 200 | sachet 200 g | 0.99 | 490 | 6 | 60 | 24 | |
chips_pdt | Chips nature | epicerie | g | 200 | sachet 200 g | 0.99 | 540 | 6 | 50 | 34 | |
pois_casses | Pois cassés | epicerie | g | 500 | paquet 500 g | 1.29 | 340 | 23 | 48 | 1.5 | |
feves | Fèves | surgeles | g | 450 | sachet 450 g | 1.79 | 70 | 5.5 | 8 | 0.5 | |
haricots_tomate | Haricots blancs à la tomate | epicerie | g | 415 | boîte 415 g | 0.79 | 80 | 4.5 | 13 | 0.4 | haricots tomate |
choucroute | Choucroute cuite | epicerie | g | 500 | boîte 500 g | 1.29 | 25 | 1.2 | 2.5 | 0.3 | chou |
capres | Câpres | epicerie | g | 60 | bocal 100 g | 0.99 | 30 | 2.4 | 2 | 0.9 | |
cornichons | Cornichons | epicerie | g | 190 | bocal 350 g | 1.29 | 20 | 0.8 | 2.5 | 0.3 | | moutarde sulfites
tomates_sechees | Tomates séchées | epicerie | g | 180 | bocal 280 g | 1.99 | 190 | 4 | 14 | 12 | tomate |
pate_curry | Pâte de curry thaï | epicerie | g | 100 | pot 100 g | 1.49 | 120 | 3 | 14 | 5 | piment fruits_de_mer |
harissa | Harissa | epicerie | g | 140 | tube 140 g | 0.99 | 70 | 3 | 8 | 2.5 | piment |
pate_piment | Pâte de piment coréenne | epicerie | g | 200 | pot 200 g | 2.49 | 200 | 5 | 42 | 1.5 | piment gluten | soja
sauce_huitre | Sauce huître | epicerie | g | 150 | flacon 150 ml | 1.49 | 100 | 2 | 22 | 0.2 | fruits_de_mer gluten | mollusques soja
sauce_hoisin | Sauce hoisin | epicerie | g | 150 | flacon 150 ml | 1.49 | 220 | 3 | 44 | 3 | gluten sesame | soja
sauce_teriyaki | Sauce teriyaki | epicerie | g | 150 | flacon 150 ml | 1.49 | 130 | 4 | 27 | 0.1 | gluten | soja
sauce_piment_douce | Sauce piment douce | epicerie | g | 250 | flacon 250 ml | 1.29 | 200 | 0.5 | 48 | 0.3 | piment |
sauce_barbecue | Sauce barbecue | epicerie | g | 300 | flacon 300 ml | 1.19 | 150 | 1 | 34 | 0.4 | tomate | moutarde
salsa | Sauce salsa mexicaine | epicerie | g | 300 | bocal 300 g | 1.29 | 40 | 1.3 | 7 | 0.3 | tomate oignon piment |
pesto | Pesto au basilic | epicerie | g | 190 | bocal 190 g | 1.29 | 450 | 5 | 6 | 45 | lait presure coque |
sauce_bechamel | Sauce béchamel | epicerie | ml | 500 | brique 50 cl | 1.19 | 95 | 3 | 8 | 5.5 | lait gluten |
raifort | Raifort | epicerie | g | 140 | bocal 140 g | 1.29 | 180 | 2 | 11 | 13 | | sulfites moutarde
algue | Feuilles de nori | epicerie | u:3:feuille | 5 | paquet de 5 | 1.79 | 300 | 40 | 10 | 4 | |
cacao | Cacao en poudre | epicerie | g | 250 | boîte 250 g | 2.49 | 380 | 21 | 12 | 21 | |
soda_eau | Eau gazeuse | epicerie | ml | 1500 | bouteille 1,5 l | 0.35 | 0 | 0 | 0 | 0 | |
jus_ananas | Jus d'ananas | epicerie | ml | 1000 | brique 1 l | 1.49 | 50 | 0.4 | 11.5 | 0.1 | |
jus_pomme | Jus de pomme ou cidre doux | epicerie | ml | 1000 | brique 1 l | 1.29 | 45 | 0.1 | 11 | 0.1 | |
alcool* | Vin de riz, xérès ou cognac | epicerie | u:15:c. à soupe | 33 | petite bouteille | 3.99 | 120 | 0.2 | 4 | 0 | | sulfites
bouillon_poisson* | Fumet de poisson | epicerie | u:10:cube | 8 | boîte 80 g | 1.29 | 200 | 10 | 20 | 8 | poisson fruits_de_mer gluten | celeri
balsamique* | Vinaigre balsamique | epicerie | u:15:c. à soupe | 33 | bouteille 50 cl | 1.49 | 90 | 0.5 | 18 | 0 | | sulfites
melasse* | Mélasse ou sirop de sucre | epicerie | u:20:c. à soupe | 17 | flacon 340 g | 2.49 | 290 | 0 | 74 | 0.1 | |
safran* | Safran | epicerie | u:0.1:dose | 4 | boîte de 4 doses | 2.49 | 310 | 11 | 61 | 6 | |
cardamome* | Cardamome | epicerie | u:2:c. à café | 15 | pot 30 g | 1.79 | 310 | 11 | 40 | 7 | |
fenouil_graines* | Graines de fenouil, carvi ou aneth | epicerie | u:2:c. à café | 18 | pot 35 g | 0.99 | 340 | 18 | 12 | 15 | |
anis_etoile* | Anis étoilé | epicerie | u:1:étoile | 15 | sachet 15 g | 1.29 | 340 | 18 | 35 | 16 | |
cinq_epices* | Mélange cinq épices | epicerie | u:2:c. à café | 17 | pot 35 g | 0.99 | 300 | 10 | 40 | 9 | |
melange_epices* | Mélange d'épices | epicerie | u:2:c. à café | 20 | pot 40 g | 0.99 | 290 | 10 | 40 | 8 | | celeri moutarde
sel_celeri* | Sel de céleri | epicerie | u:4:c. à café | 20 | pot 80 g | 0.99 | 50 | 2 | 6 | 1 | | celeri
miso | Pâte de miso | epicerie | g | 200 | pot 200 g | 2.99 | 190 | 12 | 22 | 6 | gluten | soja
boudin_noir | Boudin noir | viande | g | 250 | paquet de 2 | 2.49 | 300 | 13 | 2 | 27 | viande porc gluten |
edamame | Fèves de soja (edamame) | surgeles | g | 400 | sachet 400 g | 2.29 | 125 | 11 | 7 | 5 | | soja
poelee | Poêlée de légumes | surgeles | g | 750 | sachet 750 g | 1.99 | 45 | 2 | 6 | 1 | carotte poivron oignon champignon brocoli courgette tomate |
bambou | Pousses de bambou | epicerie | g | 175 | boîte 225 g | 1.29 | 20 | 2 | 1.5 | 0.3 | |
gelatine* | Gélatine | epicerie | u:2:feuille | 12 | sachet 24 g | 0.99 | 340 | 85 | 0 | 0 | viande porc |
`;

/* Nom anglais → produit. Lu avant le LEXIQUE de LidlPlan.jsx ; la première ligne gagne.
   null = ignoré (eau, sel, brochettes…). */
const LEXIQUE = [
  [/thermometer|thermos|cheesecloth|(tin|aluminum|aluminium) foil|(baking|parchment|wax) paper|oven safe pan|slow cooker|\bpot\b.*(water|which)|kettle of|(bit|pinch(es)?) of salt|white pepper powder|black pepper powder|liquid smoke|pasta water|strainer|oven bag/, null],
  [/herbe?s de provence/, "herbes"], [/miso/, "miso"], [/black pudding|blood sausage|morcilla/, "boudin_noir"], [/soya bean|edamame/, "edamame"], [/(stir fry|roasted|mixed|frozen mixed) vegetables/, "poelee"], [/bamboo/, "bambou"], [/(chopped|mixed) nuts/, "noix"], [/^dried fruits?$/, "raisins"], [/bomba rice|regular rice|porridge rice/, "riz"], [/tumeric/, "curcuma"], [/cooking powder/, "levure"], [/champignon/, "champignon"], [/oat flakes/, "avoine"], [/french fries|^fries$/, "frites"], [/parsely/, "persil"],
  [/^(all purpose |all season(ing)?|salt|pepper|water|seasoning|toothpicks?|wooden skewers.*|skewers|cooking spray|non ?stick.*spray|(salt|pepper)( and| to| or)? .*(pepper|salt|taste).*|(whole |black |white |kampot )*peppercorns|black pepper|white pepper|(boiling|cold|warm|hot|ice|pasta|cooking) water.*|water.*|ice.*cubes?|msg|monosodium glutamate|food colou?ring)$/, null],
  [/all purpose seasoning|cajun|jerk|adobo|sazon|(fajita|taco|creole|bbq|seasoned|season) ?(seasoning|mix|spice|salt|rub)|biryani masala|kabse|ras el hanout|za ?atar|sumac|achiote|annatto|old bay|zaatar|^spices$|baharat|chaat masala|chana masala|tajin/, "melange_epices"],
  [/five spice/, "cinq_epices"], [/star anise/, "anis_etoile"], [/cardamom|cardomom/, "cardamome"], [/saffron/, "safran"], [/celery (salt|seeds?)/, "sel_celeri"], [/onion (salt|powder|granules)/, "ail_poudre"],
  [/(fennel|caraway|dill|carom|ajwain|nigella|anise?) ?seeds?|^caraway$|fenugreek|methi|juniper|aniseed|mahleb/, "fenouil_graines"], [/mustard seeds?/, "moutarde"],
  [/pul biber|aleppo|ancho|chipotle|habanero|^(serrano|thai|bird s eye|poblano).*(chil|pepper)|padron|tabasco|tobasco|sriracha|hot ?sauce|chilli sauce|chili sauce|sichuan pepper|szechuan pepper|red pepper sauce|crushed red pepper|green chil|red chil|chil(l)?i(es)?( powder| flakes?| peppers?)?$/, "piment", { sauf: /sweet|bean/ }],
  [/sweet chil/, "sauce_piment_douce"], [/gochujang|doubanjiang|bean paste|red pepper paste/, "pate_piment", { sauf: /mung/ }], [/harissa/, "harissa"], [/(thai|red|green|yellow|massaman|panang|madras) .*(curry )?paste|curry paste/, "pate_curry", { sauf: /tomato|bean/ }],
  [/curry leaves/, "laurier"], [/^(makrut |kaffir )?lime leaves$/, "citron_vert"], [/curry$/, "curry"],
  [/oyster sauce/, "sauce_huitre"], [/hoisin|plum sauce|duck sauce/, "sauce_hoisin"], [/teriyaki/, "sauce_teriyaki"], [/barbe[cq]ue sauce|bbq sauce/, "sauce_barbecue"], [/salsa|pico de gallo|enchilada sauce/, "salsa", { sauf: /verde|green|lizano/ }], [/pesto/, "pesto"], [/bechamel|white sauce/, "sauce_bechamel"],
  [/horseradish/, "raifort"], [/tahini/, "tahini"], [/hummus|houmous/, "houmous"], [/falafel/, "falafels"], [/capers?$/, "capres"], [/pickles?$|gherkin|cornichon|pickle juice/, "cornichons"], [/sun ?dried tomato/, "tomates_sechees"],
  [/sauerkraut/, "choucroute"], [/nori|seaweed/, "algue"],
  // alcools
  [/shaoxing|rice wine$|mirin|sake|sherry$|brandy|cognac|cooking wine|marsala|\brum$|bourbon|whisk/, "alcool"], [/white wine$/, "vin_blanc"], [/red wine$|^wine$/, "vin_rouge"], [/beer|stout|\bale$|lager/, "biere"], [/apple juice|^(hard |dry )?cider$/, "jus_pomme"], [/pineapple juice/, "jus_ananas"], [/(soda|sparkling|carbonated) water|club soda/, "soda_eau"],
  [/balsamic/, "balsamique"], [/wine vinegar|rice vinegar|vinegar$/, "vinaigre"], [/molasses|treacle|corn syrup|sugar syrup|agave/, "melasse"], [/(palm|jaggery|vanilla|coconut) ?sugar|^sugar.*|jaggery|^sweetener$/, "sucre"], [/gelatin/, "gelatine"], [/vanilla.*/, "vanille", { sauf: /ice cream|protein/ }],
  // bouillons
  [/(fish|seafood|clam|dashi).*(stock|broth|juice)|^dashi/, "bouillon_poisson"], [/(pork|lamb|turkey|bone|meat|chicken|beef).*(stock|broth|bouillon|gravy|granules)/, "bouillon_viande"], [/(stock|broth|bouillon)( cubes?| powder)?$/, "bouillon"],
  // viandes et poissons
  [/(lamb|mutton).*(mince|ground)|(minced|ground) (lamb|mutton)/, "agneau_hache"], [/lamb.*(chops?|cutlets?)/, "cotelettes_agneau"], [/^(lamb|mutton|goat)( meat| leg| shoulder| shanks?| neck| stew.*)?$|(leg|shoulder) of lamb/, "agneau"], [/duck( legs?| breasts?)?$/, "canard"],
  [/\b(sirloin|flank|skirt|skirty|rump|ribeye|rib eye|fillet of steak|beef cutlet|round steak|flat iron)\b/, "steak_boeuf", { sauf: /salmon|chicken|fish|cod|pork|hake|bass|mackerel|trout|haddock|anchovy|chocolate|sardine|tuna|turkey/ }], [/beef (fillet|tenderloin|sirloin|strips)|^(beef )?steaks?$/, "steak_boeuf"], [/^(beef|veal|chuck roast|beef roast|oxtail|beef chuck.*|beef shank.*|stew(ing)? (meat|beef)|(lean )?beef cubes|hind shank)$/, "boeuf_mijoter"], [/(ground|minced?) (beef|meat|chuck|veal)|hamburger( meat)?$|beef mince/, "boeuf"],
  [/pork (chops?|cutlets?|steaks?|shoulder steaks)/, "cotes_porc"], [/pork (belly|back ribs|ribs).*|spare ?ribs|^ribs$|pork knuckle/, "poitrine_porc"], [/pork (butt|roast|leg|meat|fillet)/, "porc"], [/ground pork|pork mince|minced pork/, "porc_hache"],
  [/(turkey|vegan|vegetarian) (bacon|sausage|ham)/, "x", { non: true }], [/prosciutto|serrano|jamon|deli ham|(cooked|boiled|diced|smoked) ham|ham( slices)?$/, "jambon", { sauf: /graham/ }], [/(kielbasa|kabanos|frankfurter|german sausage|italian .*sausage|hot dog|smoked sausage|andouille|bratwurst|wiener|breakfast sausage|sausage (meat|links?))s?/, "chipolata"], [/salami|pepperoni|chorizo/, "chorizo"], [/bacon/, "lardons"], [/^lard$/, "saindoux"], [/corned beef/, "corned_beef"],
  [/chicken wings?/, "ailes_poulet"], [/(chicken )?livers?$/, "foies_volaille", { sauf: /beef|pork|lamb|calf/ }], [/ground (chicken|turkey)|turkey( mince)?$/, "dinde"], [/whole chicken|chicken (pieces|leg quarters)|chicken bone in/, "cuisse"], [/chicken (breasts?|fillets?|tenders|tenderloins?|strips|slices|meat|cubes).*|(cooked|shredded|diced|cubed|rotisserie|grilled) chicken.*|chicken$/, "poulet"],
  [/smoked salmon/, "saumon_fume"], [/salmon/, "saumon"], [/smoked haddock/, "haddock"], [/salt ?(ed )?cod|bacalhau|codfish/, "morue"], [/mackerel|herring/, "maquereau"], [/trout/, "truite"], [/sardines?|pilchard/, "sardines"], [/anchov/, "anchois"], [/tuna/, "thon"], [/(cod|haddock|hake|barramundi|sea bass|monkfish|red snapper|tilapia|white fish|halibut|pollock|sole|perch|catfish)( fillets?| loin)?$|^fish( fillets?)?$/, "colin"],
  [/mussels|clams|oysters$/, "moules"], [/squid|calamari|octopus/, "calamars"], [/seafood mix/, "fruits_de_mer"], [/prawns?|shrimps?/, "crevettes", { sauf: /paste|dried/ }],
  // œufs et crémerie
  [/^(whole |soft boiled |hard boiled |boiled |fried |poached |beaten |lightly beaten |free range |organic |large |medium )*eggs?( wash| whites?| yolks?| lightly beaten| beaten)?$|^(yolks?|whites?) of eggs?$/, "oeuf"],
  [/buttermilk|kefir/, "lait_ribot"], [/evaporated milk/, "lait_concentre"], [/condensed milk|dulce de leche/, "lait_concentre_sucre"], [/almond milk/, "lait_amande"], [/soya? ?milk/, "lait_soja"], [/oat milk/, "lait_vegetal"], [/^((low fat|warm|cold|lukewarm|hot|2%|fresh|skim) )*milk$|milk powder|powdered milk/, "lait"],
  [/(goats?|goat s) cheese|chevre/, "chevre"], [/gouda|edam|provolone|havarti|raclette|american cheese|sliced cheese|muenster/, "gouda"], [/gruyere|appenzell|swiss cheese|emmentaler/, "gruyere"], [/stilton|blue cheese|gorgonzola|roquefort/, "fromage_bleu"], [/\bbrie\b|camembert/, "brie"], [/manchego|romano|grana padano|asiago/, "fromage_brebis"], [/ricotta|cottage cheese|farmers cheese|quark|fromage frais|queso fresco|cotija/, "ricotta"], [/halloumi|paneer/, "halloumi"], [/parmesan|parmigiano|pecorino/, "parmesan"], [/mozz?arella/, "mozzarella"], [/feta/, "feta"], [/mexican cheese|cheddar|pepper jack|jack cheese|(grated|shredded|melted|any) cheese|^cheese$|cheese curds/, "cheddar"], [/cream cheese|philadelphia/, "fromage_frais"],
  [/(strained|plain|greek|natural|whole milk|full fat|greek style).*yogh?o?urt|^yogh?o?urt.*/, "yaourt_grec", { sauf: /coconut|soy/ }], [/sour(ed)? cream|creme fraiche/, "creme_fraiche"], [/^((heavy|whipping|double|single|light|fresh|cooking|full|thickened|table|heavy whipping|half and half) ?)*cream$|half and half|clotted cream|whipped cream/, "creme_entiere"], [/(vegan|plant|dairy free) butter|margarine|shortening|suet/, "margarine"], [/^((unsalted|salted|melted|softened|cold|soft|room temperature|clarified) )*butter( melted| softened)?$|^ghee$/, "beurre"],
  [/coconut (milk|cream)/, "coco"], [/coconut oil/, "huile_coco"], [/(peanut|ground ?nut) oil/, "huile_arachide"], [/coconut flour/, "farine_coco"], [/^(desiccated |shredded |grated |dried |unsweetened )*coconut( flakes)?$/, "coco_rapee"], [/(vegetable|neutral|sunflower|canola|frying|cooking|avocado|grapeseed|rapeseed|any).* oil|^oil( .*)?$|goose fat/, "tournesol"], [/olive oil|^evoo$/, "huile"],
  // féculents
  [/rice (paper|sheets)/, "galettes_riz"], [/rice.*(noodles?|vermicelli|sticks?)|glass noodles|vermicelli rice/, "nouilles_riz"], [/(rice|tapioca|potato|sticky rice|cassava) (flour|starch)|tapioca/, "farine_riz"], [/buckwheat/, "sarrasin"], [/(chickpea|gram|besan).*flour|^besan$/, "farine_pois_chiches"], [/almond (flour|meal)|ground almonds/, "poudre_amandes"], [/almond (extract|essence)/, "vanille", { non: true }],
  [/corn ?(starch|flour)/, "maizena"], [/corn ?meal|polenta|grits|masarepa/, "polenta"], [/semolina/, "semoule"], [/bul[gh]h?ur|freekeh|pearl barley|barley/, "boulgour"], [/quinoa/, "quinoa"], [/corn ?flakes|cereals?$|bran flakes|wheat bran|granola|muesli/, "cereales"],
  [/lasagn[ae]|cannelloni/, "lasagnes"], [/gnocchi/, "gnocchis"], [/pizza (dough|crust|base)/, "pate_pizza"], [/shortcrust|pie (crust|dough|shell)/, "pate_brisee"], [/filo|phyllo/, "pate_filo"], [/corn tortillas?/, "galettes_mais"], [/taco shells?/, "tacos_coques"], [/tortilla chips|nachos/, "chips"], [/potato chips/, "chips_pdt"], [/croissants?/, "croissant"], [/^(flour |whole wheat )?(tortillas?|wraps?)$|pita|naan|flat ?bread|whole wheat or regular wraps|chapati|roti/, "wrap"],
  [/(sourdough|country|crusty|italian|cuban|ciabatta|french|white|stale|day old|sandwich|toasted?|rustic) .*bread.*|ciabatta|^(slices? (of )?)?(bread|toast)( slices)?$|bread cubes|brioche|bread rolls/, "pain_mie"], [/bread ?crumbs?|panko|croutons/, "chapelure"], [/(burger|hamburger|sandwich|sub|hot dog) (buns?|rolls?)/, "pain_burger"],
  [/spaghetti|linguini|linguine|tagliatelle|fettuccine|vermicelli|angel hair|pappardelle/, "spaghetti"], [/pasta$|bow ?tie|macaroni|orzo|ziti|penne|fusilli|rigatoni|paccheri|elbow|shells|egg noodles wide|mostaccioli/, "pates"], [/noodles?$|soba|udon|ramen/, "nouilles"], [/(basmati|jasmine|sushi|long grain|arborio|white|brown|wild|glutinous|carnaroli|risotto|sticky|cooked|leftover|short grain|parboiled).* rice.*|^rice( .*)?$/, "riz", { sauf: /wine|vinegar|flour|noodle|paper/ }],
  [/(rolled|old fashioned|steel cut|quick|porridge|flake|instant|whole)? ?oats?( meal)?$|oatmeal|oat flour/, "avoine", { sauf: /goat/ }], [/(wheat|all purpose|plain|white|bread|self rai?sing|strong|cake|wholemeal|rye|spelt|sifted|ap|00) .*flour.*|^flour.*|^farine$/, "farine"],
  // légumes
  [/\bdill\b/, "aneth", { sauf: /pickle|dip/ }], [/beets?$|beetroot|^beets /, "betterave"], [/butternut|pumpkin|acorn squash|^squash$|kabocha|zapallo/, "courge", { sauf: /seed|spice/ }], [/rocket|arugula|watercress/, "roquette"], [/fennel( bulbs?)?$/, "fenouil"], [/kale|collard|mustard greens|callaloo|chard|cavolo/, "kale"], [/(napa|chinese|savoy) (cabbage|leaf)|(pak|bok) ?(choi|choy|koi)/, "chou_chinois"], [/brussels? sprout/, "choux_bruxelles"], [/cauliflower/, "chou_fleur"], [/celeriac|celery root/, "celeri_rave"], [/swede|turnips?|rutabaga|kohlrabi/, "navet"], [/parsnip/, "panais"], [/radish|daikon/, "radis"], [/asparagus/, "asperges"], [/bean ?sprouts/, "soja_pousses"], [/sugar snap|snow peas|mange ?tout/, "pois_gourmands"], [/corn on the cob|ears? of corn/, "epi_mais"], [/roasted (red )?peppers?|romano pepper|jarred pepper/, "piment_doux"], [/plantain/, "plantain"], [/lemon ?grass/, "citronnelle"], [/galangal/, "gingembre"],
  [/(split|yellow) .*peas/, "pois_casses"], [/broad beans|fava/, "feves"], [/baked beans/, "haricots_tomate"], [/toor dal|urad|^dal$|lentils?/, "lentilles"], [/(refried|canned|black eyed|borlotti|pinto|kidney|black|red) ?(beans|peas)/, "haricots"], [/(great northern|lima|white|navy|cannellini|butter) beans/, "haricots_blancs"], [/runner beans|long beans|string beans/, "haricots_verts"], [/chick ?peas/, "pois_chiches"], [/petit pois|green peas|(frozen|canned) peas|^peas/, "petits_pois"], [/tofu/, "tofu"],
  [/mushrooms?$|^(shiitake|oyster|cremini|button|portobello|porcini).*/, "champignon"], [/(red|green|yellow|orange|bell|mixed|sweet|capsicum).*peppers?$|capsicum/, "poivron", { sauf: /chil|hot|flake/ }], [/celery( stalks?| ribs?| sticks?)?$/, "celeri"], [/carrots?$/, "carotte"], [/sweet ?corn|corn( kernels)?$|canned corn/, "mais"], [/green beans/, "haricots_verts"],
  [/(crushed|diced|chopped|canned|tinned|stewed|strained|whole peeled|pureed) .*tomato(es)?|tomato (sauce|puree|passata)|marinara|passata|pasta sauce/, "pulpe", { sauf: /paste/ }], [/tomato paste|tomato concentrate/, "concentre"], [/(cherry|grape) tomato/, "tomate_cerise"], [/tomato(es)?$/, "tomate"], [/potato(es)?$|new potatoes|russet|yukon/, "pdt", { sauf: /sweet/ }], [/spinach|sorrel/, "epinards"], [/lettuce|romaine|salad (leaves|greens)|mixed greens|iceberg|baby greens/, "salade"], [/cabbage/, "chou_blanc", { sauf: /red/ }], [/cucumbers?$/, "concombre"], [/scallions?|green onions?|spring onions?/, "oignon_nouveau"], [/onions?$|shallots?$/, "oignon"], [/leeks?$/, "poireau"], [/olives?$/, "olives"], [/avocados?$/, "avocat"], [/zucchinis?|courgette/, "courgette"], [/garlic( cloves?)?$|cloves? (of )?garlic/, "ail"], [/ginger( ?root)?$/, "gingembre"],
  // fruits et sucré
  [/mango/, "mangue", { sauf: /chutney|powder/ }], [/pineapple/, "ananas"], [/peach|nectarine/, "peche"], [/pears?$/, "poire"], [/apricots?$/, "abricots_secs", { sauf: /jam/ }], [/prunes?$/, "pruneaux"], [/dates$/, "dattes"], [/cranberr/, "cranberries", { sauf: /sauce|juice/ }], [/(blue|straw|rasp|black|mixed )?berr(y|ies)$|cherr(y|ies)$/, "fruits_rouges", { sauf: /juniper/ }], [/(orange|clementine|tangerine)s?( juice| zest)?$/, "orange"], [/lemons?( juice| zest| wedges?| slices?| peel)?$|juice of .*lemons?/, "citron"], [/limes?( juice| zest| wedges?)?$|juice of .*limes?/, "citron_vert"],
  [/applesauce|apple sauce/, "pomme"], [/apples?$/, "pomme", { sauf: /pine/ }], [/bananas?$/, "banane"], [/pine nuts/, "pignons"], [/pistachio/, "pistaches"], [/hazelnut/, "noisettes"], [/chestnuts?$/, "marrons", { sauf: /water/ }], [/(chia|flax|poppy|linseed|sunflower|pumpkin|hemp) ?(seeds?|hearts?|meal)?$/, "graines", { sauf: /oil/ }], [/cocoa|cacao/, "cacao"], [/chocolate( chips| chunks)?$/, "chocolat", { sauf: /white|ice/ }], [/walnuts?|pecans?/, "noix"], [/almonds?$/, "amandes"], [/peanuts?$/, "cacahuetes"],
  [/honey|maple syrup/, "miel"], [/(jam|marmalade|jelly|preserves)$/, "confiture"], [/sugar$|stevia|erythritol/, "sucre"], [/baking (soda|powder)|bicarb/, "levure"], [/yeast$/, "levure_boulanger"],
  // aromates
  [/sage|tarragon|savou?ry|herbs?$|bouquet garni|thyme|oregano|rosemary|marjoram|lovage/, "herbes", { sauf: /sausage/ }], [/parsley/, "persil"], [/(cilantro|coriander)( leaves)?$/, "coriandre"], [/chives?/, "ciboulette"], [/mint/, "menthe"], [/basil/, "basilic"], [/bay ?lea|bay leaf/, "laurier"], [/\bmace\b|allspice|cloves?$|pumpkin (pie )?spice/, "quatre_epices", { sauf: /garlic/ }], [/dijon|mustard/, "moutarde", { sauf: /greens/ }], [/mayo/, "mayo"], [/soy ?sauce|liquid aminos/, "soja"], [/worcester/, "worcester"], [/curcuma/, "curcuma"],
];

// Conversion en grammes : [par tasse américaine, par pièce]
const REPERES = {
  aneth: [15, 1], agneau: [200, 200], cotelettes_agneau: [200, 90], canard: [200, 250], steak_boeuf: [200, 180], cotes_porc: [200, 160], ailes_poulet: [150, 90], poitrine_porc: [200, 150], foies_volaille: [200, 40], morue: [150, 150], truite: [200, 125], maquereau: [200, 110], sardines: [150, 25], anchois: [200, 4], moules: [150, 8], calamars: [150, 100], saumon_fume: [150, 25],
  betterave: [140, 80], courge: [120, 900], roquette: [20, 40], fenouil: [90, 250], kale: [60, 150], chou_chinois: [75, 400], choux_bruxelles: [90, 18], chou_fleur: [100, 600], celeri_rave: [150, 500], navet: [130, 150], panais: [130, 120], radis: [115, 15], asperges: [130, 18], soja_pousses: [90, 90], pois_gourmands: [90, 3], piment_doux: [150, 60], ananas: [165, 50], peche: [160, 120], abricots_secs: [130, 8], pruneaux: [170, 9], dattes: [150, 8], cranberries: [120, 1], coco_rapee: [80, 30], pignons: [135, 1], pistaches: [125, 1], noisettes: [135, 1], marrons: [140, 9], graines: [160, 10], tahini: [240, 15], tofu: [250, 200],
  chevre: [120, 30], gouda: [110, 20], gruyere: [110, 25], fromage_bleu: [120, 30], brie: [120, 30], fromage_brebis: [100, 25], ricotta: [240, 120], halloumi: [150, 100], pate_brisee: [230, 230], pate_filo: [100, 25], pate_pizza: [260, 260], gnocchis: [150, 150], lasagnes: [80, 18], polenta: [150, 0], semoule: [170, 0], boulgour: [170, 0], quinoa: [170, 0], sarrasin: [140, 0], farine_riz: [130, 0], farine_coco: [110, 0], farine_pois_chiches: [110, 0], poudre_amandes: [100, 0], cereales: [50, 0], chips: [30, 30], chips_pdt: [30, 30], pois_casses: [200, 0], feves: [150, 0], choucroute: [140, 0], capres: [135, 5], cornichons: [150, 20], tomates_sechees: [110, 6], cacao: [90, 0], corned_beef: [200, 340], falafels: [150, 20], margarine: [220, 30], saindoux: [205, 20],
};

// Allergènes à déclarer (en plus de ceux portés par les tags) pour des produits de LidlPlan.jsx
const ALLERGENES = { soja: ["soja"], moutarde: ["moutarde"], mayo: ["moutarde"], tartare: ["moutarde"], celeri: ["celeri"], bouillon: ["celeri"], bouillon_viande: ["celeri"], vinaigre: ["sulfites"], raisins: ["sulfites"], chocolat: ["soja"], crevettes: ["crustaces"], poisson_pane: ["crustaces"], curry: ["moutarde", "celeri"] };

// Mots repérés dans le titre ou les étapes → tags d'exclusion ajoutés d'office
const ALERTES = [
  [/\w*fish\b|bacalhau|sardines?|mackerel|trout|pilchard/, ["poisson"]], [/shellfish|crayfish|prawn|shrimp|oysters?\b(?! (sauce|mushroom))|octopus|calamari|scallops?/, ["fruits_de_mer"]],
  [/\b(steaks?|veal|mutton|rabbit|venison|prosciutto|pancetta|salami|pepperoni|meatballs?|mince)\b/, ["viande"]], [/prosciutto|pancetta|salami|pepperoni|\blardons?\b/, ["porc"]],
  [/\w*cheese\w*|mozzarella|parmesan|feta|ricotta|mascarpone|cheddar/, ["lait"]], [/mayonnaise|\baioli\b|meringue/, ["oeuf"]], [/pesto/, ["lait", "coque"]], [/\b(buns?|baguette|tortillas?|pitta|pita|naan|croutons?|breadcrumbs|spaghetti|macaroni|penne|lasagne?|beer)\b(?!.*corn tortilla)/, ["gluten"]],
  [/\w*nuts?\b(?<!coconuts?|butternuts?|doughnuts?|donuts?|chestnuts?|nutmeg|peanuts?)/, ["coque"]], [/peanut/, ["arachide"]], [/satay/, ["arachide"]],
];

const produits = PRODUITS.trim().split("\n").map((ligne) => {
  const [id, nom, rayon, unite, pack, cond, prix, kcal, p, g, l, tags = "", all = ""] = ligne.split("|").map((x) => x.trim());
  const [u, poids, piece] = unite.split(":"), mots = (t) => t.split(" ").filter(Boolean);
  return { id: id.replace("*", ""), nom, rayon, u, ...(poids && { poids: +poids }), ...(piece && piece !== "pièce" && { piece }), pack: +pack, cond, prix: +prix, src: "estime",
    ...(id.endsWith("*") && { basique: true }), kcal: +kcal, p: +p, g: +g, l: +l, nut: "estime", tags: mots(tags), allergenes: mots(all) };
});
module.exports = { produits, ALERTES, LEXIQUE, REPERES, ALLERGENES };
