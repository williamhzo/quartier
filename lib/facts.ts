import type { Arrondissement, DimensionKey } from "./types";

/** The raw figure behind a score, formatted for the reader's language. */
export function dimensionFact(
  a: Arrondissement,
  key: DimensionKey,
  locale: string,
): string | null {
  const v = rawValue(a, key);
  return v == null ? null : formatFact(v, key, locale);
}

/** The middle arrondissement's figure, formatted the same way. */
export function medianFact(
  all: Arrondissement[],
  key: DimensionKey,
  locale: string,
): string | null {
  const values = all
    .map((a) => rawValue(a, key))
    .filter((v): v is number => v != null)
    .sort((a, b) => a - b);
  if (values.length === 0) return null;
  const mid = Math.floor(values.length / 2);
  return formatFact(
    values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2,
    key,
    locale,
  );
}

function formatFact(v: number, key: DimensionKey, locale: string) {
  const tag = locale === "fr" ? "fr-FR" : "en-US";
  if (key === "housing" || key === "income")
    return v.toLocaleString(tag, {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    });
  if (key === "noise")
    return (v / 100).toLocaleString(tag, {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  const digits = key === "nightlife" || key === "amenities" ? 0 : 1;
  return v.toLocaleString(tag, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function rawValue(
  { dimensions: d, area_km2 }: Arrondissement,
  key: DimensionKey,
) {
  switch (key) {
    case "housing":
      return d.housing?.median_price_m2;
    case "income":
      return d.income?.median_household;
    case "safety":
      return d.safety?.crime_rate_per_1k;
    case "transport":
      return d.transport?.stations_per_km2;
    case "nightlife":
      return (
        d.nightlife &&
        d.nightlife.restaurants_per_km2 + d.nightlife.bars_per_km2
      );
    case "greenSpace":
      return d.greenSpace?.m2_per_resident;
    case "noise":
      return d.noise?.pct_above_lden_threshold;
    case "amenities": {
      if (!d.amenities) return null;
      const { pharmacies, doctors, schools, gyms, cinemas } = d.amenities;
      return (pharmacies + doctors + schools + gyms + cinemas) / area_km2;
    }
    case "culture":
      return d.culture?.cultural_buildings_per_km2;
    case "sports":
      return d.sports?.facilities_per_km2;
  }
}
