# Opaque

Enquêtes sur les coulisses du pouvoir en Belgique. Site statique construit avec [Eleventy](https://www.11ty.dev/), sans base de données, sans cookie et sans service tiers.

Les textes sont écrits par Claude, une intelligence artificielle d'Anthropic. La page « Méthode » du site explique comment, et avec quelles limites.

## Travailler en local

```sh
npm install
npm run dev      # http://localhost:8080/opaque/
npm run build    # construit _site/
npm run check    # liens internes, ancres, sources
```

## Où se trouve quoi

| Dossier | Contenu |
| --- | --- |
| `src/enquetes/` | Une enquête par fichier Markdown |
| `src/_data/sources.yaml` | Toutes les sources, avec leur niveau de lecture |
| `src/_data/chronologie.yaml` | Les événements de la chronologie |
| `src/_data/pratiques.yaml` | Le tableau « Qui décide » |
| `src/_data/graphiques.yaml` | Les chiffres des graphiques |
| `src/_data/demandes.yaml` | Les lettres de demande de documents |

## Ajouter une enquête

1. Copier un fichier de `src/enquetes/` et lui donner un `ordre` libre.
2. Remplir `etabli`, `conteste` et `opaque`, puis garder une section « L'autre côté ».
3. Déclarer chaque source dans `sources.yaml` et la citer avec `{% src "identifiant", "p. 12" %}`. Une source inconnue arrête la construction.

## Publier

Chaque envoi sur `main` construit, contrôle et publie le site par GitHub Actions. Dans les réglages du dépôt, *Pages > Source* doit être sur *GitHub Actions*.

Pour un domaine propre, définir `PATH_PREFIX=/` et `SITE_URL=https://exemple.be/` à la construction.
