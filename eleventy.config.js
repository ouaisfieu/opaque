import fs from "node:fs";
import yaml from "js-yaml";
import { HtmlBasePlugin } from "@11ty/eleventy";
import plan from "./lib/plan.js";

// Le site est servi sous /opaque/ par GitHub Pages. Pour un domaine propre :
// PATH_PREFIX=/ SITE_URL=https://exemple.be npm run build
const pathPrefix = process.env.PATH_PREFIX || "/opaque/";

const lire = (nom) => yaml.load(fs.readFileSync(`src/_data/${nom}.yaml`, "utf8"));

const echapper = (texte) =>
  String(texte)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const nombre = (valeur, decimales = 0) =>
  new Intl.NumberFormat("fr-BE", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valeur);

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addDataExtension("yaml", (contenu) => yaml.load(contenu));
  eleventyConfig.addWatchTarget("src/_data/");

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // Fichiers de validation Google Search Console (src/google*.html) : copiés
  // tels quels, car Google les attend à leur adresse exacte, en .html.
  eleventyConfig.ignores.add("src/google*.html");
  eleventyConfig.addPassthroughCopy({ "src/google*.html": "." });

  for (const police of [
    "archivo/files/archivo-latin-wdth-normal.woff2",
    "source-serif-4/files/source-serif-4-latin-wght-normal.woff2",
    "source-serif-4/files/source-serif-4-latin-wght-italic.woff2",
  ]) {
    eleventyConfig.addPassthroughCopy({
      [`node_modules/@fontsource-variable/${police}`]: `assets/fonts/${police.split("/").pop()}`,
    });
  }

  // --- Sources -----------------------------------------------------------
  // {% src "identifiant", "p. 15" %} pose un appel de note numéroté. Un
  // identifiant absent de sources.yaml fait échouer la construction.
  let sources = lire("sources");
  let citations = new Map();
  eleventyConfig.on("eleventy.before", () => {
    sources = lire("sources");
    citations = new Map();
  });

  eleventyConfig.addShortcode("src", function (id, endroit) {
    if (!sources[id]) throw new Error(`Source inconnue « ${id} » dans ${this.page.inputPath}`);
    if (!citations.has(this.page.url)) citations.set(this.page.url, new Map());
    const page = citations.get(this.page.url);
    if (!page.has(id)) page.set(id, new Set());
    if (endroit) page.get(id).add(endroit);
    const numero = [...page.keys()].indexOf(id) + 1;
    const titre = echapper(sources[id].titre + (endroit ? `, ${endroit}` : ""));
    return `<sup class="appel"><a href="#source-${numero}" title="${titre}" aria-label="Source ${numero} : ${titre}">${numero}</a></sup>`;
  });

  eleventyConfig.addFilter("sourcesDe", (url) =>
    [...(citations.get(url) || new Map())].map(([id, endroits]) => ({
      id,
      ...sources[id],
      endroits: [...endroits].join(" ; "),
    })),
  );

  // --- Graphiques ---------------------------------------------------------
  // {% graphique "identifiant" %} dessine les données de graphiques.yaml en
  // HTML, avec le tableau des valeurs juste dessous.
  eleventyConfig.addShortcode("graphique", function (id) {
    const g = lire("graphiques")[id];
    if (!g) throw new Error(`Graphique inconnu « ${id} » dans ${this.page.inputPath}`);
    const max = Math.max(...g.valeurs.map((v) => v.valeur));
    const ecrire = (v) => nombre(v, g.decimales || 0);
    let dessin;
    if (g.forme === "parts") {
      dessin =
        `<div class="parts" aria-hidden="true">${g.valeurs
          .map(
            (v, i) =>
              `<span class="part serie-${i + 1}" style="flex-grow:${v.valeur}" title="${echapper(v.nom)} : ${ecrire(v.valeur)} ${echapper(g.unite)}">${v.valeur / g.total > 0.09 ? ecrire(v.valeur) : ""}</span>`,
          )
          .join("")}</div><ul class="legende">${g.valeurs
          .map((v, i) => `<li><i class="serie-${i + 1}"></i>${echapper(v.nom)}</li>`)
          .join("")}</ul>`;
    } else {
      dessin = `<div class="${g.forme}" aria-hidden="true">${g.valeurs
        .map(
          (v) =>
            `<div class="${v.projection ? "projection" : ""}" title="${echapper(v.nom)} : ${ecrire(v.valeur)} ${echapper(g.unite)}"><span class="nom">${echapper(v.nom)}</span><span class="piste"><i style="--taille:${((v.valeur / max) * 100).toFixed(2)}%"></i><b>${ecrire(v.valeur)}</b></span></div>`,
        )
        .join("")}</div>`;
    }
    const lignes = g.valeurs
      .map((v) => `<tr><th scope="row">${echapper(v.nom)}</th><td>${ecrire(v.valeur)}</td></tr>`)
      .join("");
    const s = sources[g.source];
    if (!s) throw new Error(`Source inconnue « ${g.source} » pour le graphique « ${id} »`);
    return `<figure class="graphique"><figcaption><strong>${echapper(g.titre)}</strong><span>${echapper(g.sousTitre)}</span></figcaption>${dessin}<details><summary>Voir les valeurs</summary><table><thead><tr><th scope="col">${echapper(g.colonne)}</th><th scope="col">${echapper(g.unite)}</th></tr></thead><tbody>${lignes}</tbody></table></details><p class="credit">Source : <a href="${echapper(s.url)}">${echapper(s.editeur)}, ${echapper(s.titre)}</a>${g.endroit ? `, ${echapper(g.endroit)}` : ""}</p></figure>`;
  });

  eleventyConfig.addShortcode("plan", plan);

  // --- Typographie française -------------------------------------------------
  // Apostrophes courbes et espaces insécables, dans le texte seulement : les
  // balises, scripts, styles et champs de formulaire restent intacts.
  eleventyConfig.addTransform("typographie", function (html) {
    if (!(this.page.outputPath || "").endsWith(".html")) return html;
    return html.replace(
      /<(script|style|textarea)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/g,
      (bloc) => {
        if (bloc.startsWith("<")) return bloc;
        return bloc
          .replace(/(\p{L})(?:'|&#39;)/gu, "$1’")
          .replace(/ ([:»])/g, "\u00a0$1")
          .replace(/ ([;?!%€])/g, "\u202f$1")
          .replace(/« /g, "«\u00a0")
          .replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u202f")
          .replace(/(\d) (?=(?:millions?|milliards?|M€|Md€|euros|h)\b)/g, "$1\u00a0");
      },
    );
  });

  // --- Filtres --------------------------------------------------------------
  const versDate = (d) => (d instanceof Date ? d : new Date(`${d}T00:00:00Z`));
  eleventyConfig.addFilter("dateLongue", (d) =>
    new Intl.DateTimeFormat("fr-BE", { dateStyle: "long", timeZone: "UTC" })
      .format(versDate(d))
      .replace(/^1 /, "1er "),
  );
  eleventyConfig.addFilter("dateIso", (d) => versDate(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("dateRss", (d) => versDate(d).toUTCString());
  eleventyConfig.addFilter("absolu", (url, base) => new URL(url.replace(/^\//, ""), base).href);
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  eleventyConfig.addFilter("texteBrut", (html) =>
    String(html || "")
      .replace(/<sup class="appel">.*?<\/sup>/gs, "")
      .replace(/<figure.*?<\/figure>/gs, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim(),
  );
  eleventyConfig.addFilter("minutes", (html) =>
    Math.max(1, Math.round(String(html).replace(/<[^>]+>/g, " ").split(/\s+/).length / 220)),
  );
  eleventyConfig.addFilter("entrees", (objet) =>
    Object.entries(objet).map(([id, valeur]) => ({ id, ...valeur })),
  );
  eleventyConfig.addFilter("ou", (liste, cle, valeur) => liste.filter((x) => x[cle] === valeur));

  eleventyConfig.addCollection("enquetes", (api) =>
    api.getFilteredByGlob("src/enquetes/*.md").sort((a, b) => a.data.ordre - b.data.ordre),
  );

  return {
    pathPrefix,
    dir: { input: "src", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
