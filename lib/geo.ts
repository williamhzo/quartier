import { readFile } from "fs/promises";
import { join } from "path";
import type { FeatureCollection, Geometry } from "geojson";

let cached: FeatureCollection<Geometry> | null = null;
let cachedSeine: FeatureCollection<Geometry> | null = null;

export async function loadBoundaries(): Promise<FeatureCollection<Geometry>> {
  if (cached) return cached;

  const raw = await readFile(
    join(process.cwd(), "data/arrondissements.geojson"),
    "utf-8",
  );
  cached = JSON.parse(raw) as FeatureCollection<Geometry>;
  return cached;
}

export async function loadSeine(): Promise<FeatureCollection<Geometry>> {
  if (cachedSeine) return cachedSeine;

  const raw = await readFile(
    join(process.cwd(), "data/seine.geojson"),
    "utf-8",
  );
  cachedSeine = JSON.parse(raw) as FeatureCollection<Geometry>;
  return cachedSeine;
}
