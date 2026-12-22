// Contrôle le site construit : liens internes, ancres, notes et données.
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";

const racine = "_site";
const prefixe = process.env.PATH_PREFIX || "/opaque/";
const erreurs = [];
const lire = (nom) => yaml.load(fs.readFileSync(`src/_data/${nom}.yaml`, "utf8"));

const fichiers = fs
  .readdirSync(racine, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith(".html"));
const pages = new Map(fichiers.map((f) => [f, fs.readFileSync(path.join(racine, f), "utf8")]));

const versFichier = (url) => (url === "" || url.endsWith("/") ? `${url}index.html` : url);

for (const [fichier, html] of pages) {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const doublons = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (doublons.length) erreurs.push(`${fichier} : identifiants en double (${doublons.join(", ")})`);

  for (const [, lien] of html.matchAll(/\s(?:href|src|data-index)="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(lien)) continue;
    const [chemin, ancre] = lien.split("#");
    let cible = fichier;
    if (chemin) {
      if (!chemin.startsWith(prefixe)) {
        erreurs.push(`${fichier} : lien sans le préfixe ${prefixe} (${lien})`);
        continue;
      }
      cible = versFichier(chemin.slice(prefixe.length));
      if (!fs.existsSync(path.join(racine, cible))) {
        erreurs.push(`${fichier} : lien cassé (${lien})`);
        continue;
      }
    }
    if (ancre && pages.has(cible) && !pages.get(cible).includes(`id="${ancre}"`)) {
      erreurs.push(`${fichier} : ancre absente (${lien})`);
    }
  }
}

const sources = lire("sources");
const lectures = ["relu", "partiel", "repris", "indirect"];
const natures = ["officiel", "recherche", "presse", "association"];
for (const [id, s] of Object.entries(sources)) {
  if (!s.titre || !s.editeur || !/^https?:/.test(s.url)) erreurs.push(`source ${id} incomplète`);
  if (!lectures.includes(s.lecture)) erreurs.push(`source ${id} : lecture « ${s.lecture} » inconnue`);
  if (!natures.includes(s.nature)) erreurs.push(`source ${id} : nature « ${s.nature} » inconnue`);
}
for (const e of [...lire("chronologie"), ...lire("pratiques")]) {
  if (!sources[e.source]) erreurs.push(`source inconnue « ${e.source} » (${e.nom || e.texte})`);
}

for (const f of fs.readdirSync("src").filter((f) => /^google.*\.html$/.test(f))) {
  const copie = path.join(racine, f);
  if (!fs.existsSync(copie) || !fs.readFileSync(copie).equals(fs.readFileSync(path.join("src", f)))) {
    erreurs.push(`${f} : fichier de validation Google absent ou modifié dans le site construit`);
  }
}

const texte = fs
  .readdirSync("src", { recursive: true })
  .map(String)
  .filter((f) => /\.(md|njk|yaml)$/.test(f))
  .map((f) => fs.readFileSync(path.join("src", f), "utf8"))
  .join("\n");
for (const id of Object.keys(sources)) {
  if (!new RegExp(`["' ]${id}["'\\s,]`).test(texte.replace(new RegExp(`^${id}:`, "m"), ""))) {
    console.warn(`Source jamais citée : ${id}`);
  }
}

JSON.parse(fs.readFileSync(path.join(racine, "index-recherche.json"), "utf8"));

if (erreurs.length) {
  console.error(erreurs.join("\n"));
  process.exit(1);
}
console.log(`${pages.size} pages contrôlées, ${Object.keys(sources).length} sources, aucun lien interne cassé.`);
