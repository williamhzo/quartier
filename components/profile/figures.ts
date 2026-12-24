import type { useTranslations } from "next-intl";
import type { Arrondissement, DimensionKey } from "@/lib/types";

type Row = { label: string; value: string };
type Count = { label: string; count: number };

/** The figures behind a measure: single facts, then counts by type. */
export function measureFigures(
  { dimensions }: Arrondissement,
  key: DimensionKey,
  locale: string,
  t: ReturnType<typeof useTranslations<"detail">>,
): { facts: Row[]; counts: Count[] } {
  const tag = locale === "fr" ? "fr-FR" : "en-US";
  const one = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  const whole = (v: number) => v.toLocaleString(tag);
  const decimal = (v: number) => v.toLocaleString(tag, one);
  const percent = (v: number, options?: Intl.NumberFormatOptions) =>
    (v / 100).toLocaleString(tag, { style: "percent", ...one, ...options });

  const facts: Row[] = [];
  const counts: Count[] = [];
  const fact = (label: string, v: number, as: (v: number) => string) =>
    facts.push({ label, value: v == null ? "-" : as(v) });
  const count = (label: string, v: number) =>
    counts.push({ label, count: v ?? 0 });

  switch (key) {
    case "housing": {
      const d = dimensions.housing;
      if (!d) break;
      fact(t("housing.yoyChange"), d.yoy_change, (v) =>
        percent(v, { signDisplay: "exceptZero" }),
      );
      fact(t("housing.transactions"), d.transaction_count, whole);
      break;
    }
    case "income": {
      const d = dimensions.income;
      if (d) fact(t("income.povertyRate"), d.poverty_rate, percent);
      break;
    }
    case "safety":
      for (const [name, v] of Object.entries(
        dimensions.safety?.categories ?? {},
      )) {
        const id = `crime.${name}` as Parameters<typeof t>[0];
        count(t.has(id) ? t(id) : name, v);
      }
      break;
    case "nightlife": {
      const d = dimensions.nightlife;
      if (!d) break;
      fact(t("nightlife.restaurantsPerKm2"), d.restaurants_per_km2, decimal);
      // SIRENE counts bars and cafés together, so both columns hold one figure.
      fact(t("nightlife.barsAndCafes"), d.bars_per_km2, decimal);
      break;
    }
    case "greenSpace": {
      const d = dimensions.greenSpace;
      if (d) fact(t("greenSpace.parkCount"), d.park_count, whole);
      break;
    }
    case "noise": {
      const d = dimensions.noise;
      if (d)
        fact(t("noise.nightExposure"), d.pct_above_night_threshold, percent);
      break;
    }
    case "amenities": {
      const d = dimensions.amenities;
      if (!d) break;
      count(t("amenities.pharmacies"), d.pharmacies);
      count(t("amenities.doctors"), d.doctors);
      count(t("amenities.schools"), d.schools);
      count(t("amenities.gyms"), d.gyms);
      count(t("amenities.cinemas"), d.cinemas);
      break;
    }
    case "culture": {
      const d = dimensions.culture;
      if (!d) break;
      fact(t("culture.total"), d.cultural_buildings_total, whole);
      fact(
        t("culture.per10k"),
        d.cultural_buildings_per_10k_residents,
        decimal,
      );
      count(t("culture.cinemas"), d.by_type.cinemas);
      count(t("culture.libraries"), d.by_type.libraries);
      count(t("culture.heritage"), d.by_type.heritage);
      count(
        t("culture.livePerformanceVenues"),
        d.by_type.livePerformanceVenues,
      );
      count(t("culture.archives"), d.by_type.archives);
      count(t("culture.museums"), d.by_type.museums);
      break;
    }
    case "sports": {
      const d = dimensions.sports;
      if (!d) break;
      fact(t("sports.total"), d.facilities_total, whole);
      fact(t("sports.per10k"), d.facilities_per_10k_residents, decimal);
      count(t("sports.fitness"), d.by_type.fitness);
      count(t("sports.tennis"), d.by_type.tennis);
      count(t("sports.swimming"), d.by_type.swimming);
      count(t("sports.multisport"), d.by_type.multisport);
      count(t("sports.combat"), d.by_type.combat);
      count(t("sports.athletics"), d.by_type.athletics);
      count(t("sports.teamSports"), d.by_type.team_sports);
    }
  }
  return { facts, counts: counts.sort((a, b) => b.count - a.count) };
}
