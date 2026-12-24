import type { DimensionKey } from "./types";

/**
 * Dataset and year, from data/metadata.json and the README. `short` is for
 * places with no room for the full name.
 */
export const SOURCES: Record<
  DimensionKey,
  { name: string; short: string; url: string }
> = {
  housing: {
    name: "DVF, 2024",
    short: "DVF",
    url: "https://www.data.gouv.fr/fr/datasets/demandes-de-valeurs-foncieres/",
  },
  income: {
    name: "INSEE Filosofi",
    short: "Filosofi",
    url: "https://www.insee.fr/fr/statistiques/5359146",
  },
  safety: {
    name: "SSMSI, 2024",
    short: "SSMSI",
    url: "https://www.data.gouv.fr/fr/datasets/bases-statistiques-communale-departementale-et-regionale-de-la-delinquance-enregistree-par-la-police-et-la-gendarmerie-nationales/",
  },
  transport: {
    name: "Île-de-France Mobilités, 2026",
    short: "IDFM",
    url: "https://data.iledefrance-mobilites.fr/explore/dataset/emplacement-des-gares-idf/",
  },
  nightlife: {
    name: "INSEE SIRENE, 2026",
    short: "SIRENE",
    url: "https://www.data.gouv.fr/fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret/",
  },
  greenSpace: {
    name: "Ville de Paris, 2026",
    short: "Paris Open Data",
    url: "https://opendata.paris.fr/explore/dataset/espaces_verts/",
  },
  noise: {
    name: "Ville de Paris, 2022",
    short: "Bruitparif",
    url: "https://www.data.gouv.fr/fr/datasets/bruit-routier-exposition-des-parisien-ne-s-aux-depassements-des-seuils-nocturne-ou-journee-complete/",
  },
  amenities: {
    name: "INSEE BPE, 2016",
    short: "BPE",
    url: "https://public.opendatasoft.com/explore/dataset/buildingref-france-bpe-all-millesime/",
  },
  culture: {
    name: "Basilic, 2026",
    short: "Basilic",
    url: "https://data.culture.gouv.fr/explore/dataset/base-des-lieux-et-des-equipements-culturels/",
  },
  sports: {
    name: "Data ES",
    short: "Data ES",
    url: "https://equipements.sports.gouv.fr/explore/assets/data-es/",
  },
};
