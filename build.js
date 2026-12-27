// Assemble LidlPlan.jsx (composant React autonome) et index.html (page prête à ouvrir).
const fs = require("fs"), d = __dirname + "/";
const src = d + "LidlPlan.jsx";
if (fs.existsSync(d + "data.part.jsx")) {
  const code = fs.readFileSync(d + "data.part.jsx", "utf8") + fs.readFileSync(d + "ui.part.jsx", "utf8");
  const icones = "Ban, BadgeCheck, Beef, CalendarDays, Carrot, Check, ChevronLeft, ChevronRight, Clock, Coffee, CookingPot, Copy, Croissant, Download, Dumbbell, Fish, Flame, Globe, Heart, Info, Leaf, LoaderCircle, Microwave, Milk, MilkOff, Minus, Package, Plus, RefreshCw, RotateCcw, Salad, Search, ShoppingBasket, SlidersHorizontal, Snowflake, Store, Trash2, TriangleAlert, User, Users, Utensils, WheatOff, Wind, Zap";
  fs.writeFileSync(src, `import React, { useEffect, useMemo, useRef, useState } from "react";\nimport { ${icones} } from "lucide-react";\n\n${code}\nexport default LidlPlan;\n`);
}
const page = fs.readFileSync(src, "utf8")
  .replace(/^import React, (\{[^}]+\}) from "react";/m, "const $1 = React;")
  .replace(/^import (\{[^}]+\}) from "lucide-react";/m, "const $1 = LucideReact;")
  .replace(/^export default LidlPlan;\s*$/m, "");
fs.writeFileSync(d + "index.html", `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LidlPlan</title>
<meta name="claude:search" content="Planificateur de repas et de courses pour les clients de Lidl France. On répond à neuf questions (budget, foyer, régime, goûts, équipement), puis la page compose la semaine (petits-déjeuners, midis et soirs), affiche chaque recette et regroupe la liste de courses par rayon avec le total estimé. Interface mobile crème et vert forêt, avec photos de plats. Aussi appelé meal planner, menu de la semaine ou batch cooking à petit budget.">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap">
<script src="https://cdn.tailwindcss.com/3.4.16"></script>
<style>:root{color-scheme:light}body{margin:0;background:#FAF9F6;color:#111827;font-family:Figtree,system-ui,sans-serif}</style>
</head>
<body>
<div id="root"><p style="max-width:28rem;margin:0 auto;padding:40vh 24px 0;text-align:center;font-weight:700;font-size:20px">LidlPlan ouvre les rayons…</p></div>
<script src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"></script>
<script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script>window.react = window.React;</script>
<script src="https://unpkg.com/lucide-react@0.460.0/dist/umd/lucide-react.js"></script>
<script src="https://unpkg.com/@babel/standalone@7.26.4/babel.min.js"></script>
<script type="text/babel" data-presets="react">
${page}
const demarrer = (etat) => ReactDOM.createRoot(document.getElementById("root")).render(<LidlPlan etatInitial={etat} />);
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(demarrer); else demarrer(hot && hot.data);
</script>
</body>
</html>
`);
console.log("OK");
