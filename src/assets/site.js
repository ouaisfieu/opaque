const $ = (s, racine = document) => racine.querySelector(s);
const $$ = (s, racine = document) => [...racine.querySelectorAll(s)];
const simplifier = (t) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ").toLowerCase();

// Filtres par boutons (Qui décide, Chronologie)
for (const groupe of $$("[data-filtre]")) {
  const elements = $$(`${groupe.dataset.filtre} > li`);
  groupe.addEventListener("change", (e) => {
    for (const el of elements) {
      el.hidden = Boolean(e.target.value) && el.dataset[groupe.dataset.cle] !== e.target.value;
    }
  });
}

// Filtre de la liste des sources
for (const champ of $$("[data-cible]")) {
  const lignes = $$(champ.dataset.cible).map((el) => [el, simplifier(el.textContent)]);
  champ.addEventListener("input", () => {
    const mots = simplifier(champ.value).split(/\s+/).filter(Boolean);
    for (const [el, texte] of lignes) el.hidden = !mots.every((m) => texte.includes(m));
  });
}

// Lettre de demande : tout se passe dans la page, rien n'est transmis
const lettre = $("#lettre");
if (lettre) {
  const demandes = JSON.parse(lettre.dataset.demandes);
  const [sujet, destinataire, documents, nom, sortie] = [
    "#sujet", "#destinataire", "#documents", "#nom", "#texte-lettre",
  ].map((id) => $(id));
  const date = new Intl.DateTimeFormat("fr-BE", { dateStyle: "long" }).format(new Date());

  const composer = () => {
    sortie.value = `${nom.value.trim() || "[Votre nom et votre adresse]"}

À l'attention de : ${destinataire.value.trim() || "[Administration]"}
Le ${date}

Objet : demande de documents administratifs

Madame, Monsieur,

Sur la base de l'article 32 de la Constitution et de la loi du 11 avril 1994 relative à la publicité de l'administration, je vous demande une copie, de préférence électronique, des documents suivants :

${documents.value.trim() || "[Documents demandés]"}

Si une partie de ces documents relève d'une exception, je vous prie de me communiquer le reste et de motiver précisément le refus pour chaque passage retiré.

Si vous ne détenez pas ces documents, je vous remercie de m'indiquer l'administration qui les détient.

Je vous remercie de me répondre dans le délai de trente jours prévu par la loi.

Veuillez agréer, Madame, Monsieur, mes salutations distinguées.

${nom.value.trim().split(",")[0] || "[Votre nom]"}`;
  };

  sujet.addEventListener("change", () => {
    const d = demandes.find((x) => x.id === sujet.value);
    destinataire.value = d ? d.destinataire : "";
    documents.value = d ? d.documents.trim() : "";
    composer();
  });
  lettre.addEventListener("input", (e) => e.target !== sujet && composer());
  lettre.addEventListener("submit", (e) => e.preventDefault());
  $("#copier").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(sortie.value);
      $("#copie").textContent = "Lettre copiée.";
    } catch {
      sortie.select();
      $("#copie").textContent = "Sélectionnée : copiez-la avec Ctrl+C.";
    }
  });
  composer();
}

// Recherche
const recherche = $("#recherche");
if (recherche) {
  let index;
  const charger = () =>
    (index ??= fetch(recherche.dataset.index)
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then((liste) =>
        liste.map((x) => ({ ...x, t: simplifier(x.titre), c: simplifier(x.texte) })),
      ));

  const extrait = (x, mot) => {
    const i = Math.max(0, x.c.indexOf(mot));
    const debut = Math.max(0, i - 70);
    const texte = x.texte.slice(debut, debut + 190).trim();
    return `${debut ? "… " : ""}${texte}${debut + 190 < x.texte.length ? " …" : ""}`;
  };

  const chercher = async () => {
    const mots = simplifier(recherche.value).split(/\s+/).filter((m) => m.length > 1);
    const liste = $("#resultats");
    const bilan = $("#bilan");
    history.replaceState(null, "", mots.length ? `?q=${encodeURIComponent(recherche.value)}` : location.pathname);
    if (!mots.length) {
      liste.replaceChildren();
      bilan.textContent = "";
      return;
    }
    let entrees;
    try {
      entrees = await charger();
    } catch {
      index = undefined;
      bilan.textContent = "L'index n'a pas pu être chargé. Réessayez.";
      return;
    }
    const trouves = entrees
      .filter((x) => mots.every((m) => x.t.includes(m) || x.c.includes(m)))
      .map((x) => ({ x, score: mots.filter((m) => x.t.includes(m)).length }))
      .sort((a, b) => b.score - a.score);
    bilan.textContent = trouves.length
      ? `${trouves.length} résultat${trouves.length > 1 ? "s" : ""}`
      : "Aucun résultat. Essayez un mot plus court ou un synonyme.";
    liste.replaceChildren(
      ...trouves.map(({ x }) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = x.url;
        a.textContent = x.titre;
        const p = document.createElement("p");
        p.textContent = `${x.genre}. ${extrait(x, mots[0])}`;
        li.append(a, p);
        return li;
      }),
    );
  };
  recherche.addEventListener("input", chercher);
  const q = new URLSearchParams(location.search).get("q");
  if (q) {
    recherche.value = q;
    chercher();
  }
}
