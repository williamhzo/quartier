/**
 * Draws the home page map: projects the arrondissements, the 80 quartiers and
 * the Seine to one small SVG-ready file, so the page needs no map library.
 *
 *   bun scripts/build-map.ts
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  MultiPolygon,
  Polygon,
} from "geojson";

type Point = [number, number];
type Shapes = FeatureCollection<Polygon | MultiPolygon>;

const ROOT = process.cwd();
const RAW = path.join(ROOT, "data/raw/map");
const OUT = path.join(ROOT, "data/paris-map.json");
const EXPORT = (dataset: string) =>
  `https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/${dataset}/exports/geojson?limit=-1`;

const WIDTH = 1000;
/** The Seine only: canals and ponds read as cracks at this size. */
const isSeine = (p: GeoJsonProperties) =>
  p?.st_area_shape > 4_000 &&
  p?.geo_point_2d.lat < 48.866 &&
  !NOT_SEINE.has(p?.objectid);
/** Bassin de l'Arsenal, the covered Canal Saint-Martin, a pond in Vincennes. */
const NOT_SEINE = new Set([424, 404, 408]);
/** Numerals stay in the city, clear of the Bois de Boulogne and de Vincennes. */
const CITY_LON = { west: 2.2555, east: 2.4125 };

async function load(dataset: string): Promise<Shapes> {
  const file = path.join(RAW, `${dataset}.geojson`);
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    const res = await fetch(EXPORT(dataset));
    if (!res.ok) throw new Error(`${dataset}: HTTP ${res.status}`);
    const text = await res.text();
    await mkdir(RAW, { recursive: true });
    await writeFile(file, text);
    return JSON.parse(text);
  }
}

const ringsOf = (f: Feature<Polygon | MultiPolygon>) =>
  (f.geometry.type === "Polygon"
    ? f.geometry.coordinates
    : f.geometry.coordinates.flat()) as Point[][];

const arrondissements: Shapes = JSON.parse(
  await readFile(path.join(ROOT, "data/arrondissements.geojson"), "utf8"),
);
const quartiers = await load("quartier_paris");
const water = await load("plan-de-voirie-voies-deau");

const lons = arrondissements.features.flatMap((f) =>
  ringsOf(f).flatMap((r) => r.map((p) => p[0])),
);
const lats = arrondissements.features.flatMap((f) =>
  ringsOf(f).flatMap((r) => r.map((p) => p[1])),
);
const [west, east] = [Math.min(...lons), Math.max(...lons)];
const [south, north] = [Math.min(...lats), Math.max(...lats)];
const kx = WIDTH / (east - west);
const ky = kx / Math.cos((((south + north) / 2) * Math.PI) / 180);
const height = Math.round((north - south) * ky * 10) / 10;

const project = ([lon, lat]: Point): Point => [
  Math.round((lon - west) * kx * 10) / 10,
  Math.round((north - lat) * ky * 10) / 10,
];
const key = (p: Point) => p.join();

function projectRing(ring: Point[]) {
  const out: Point[] = [];
  for (const p of ring.map(project))
    if (!out.length || key(p) !== key(out[out.length - 1])) out.push(p);
  if (key(out[0]) === key(out[out.length - 1])) out.pop();
  return out;
}

const areaOf = (a: Point, b: Point, c: Point) =>
  Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;

/**
 * Drops points that barely bend a line. A point goes only if every shape that
 * uses it agrees on its neighbours, so shared borders stay shared.
 */
function simplify(rings: Point[][], minArea: number) {
  let current = rings;
  for (let pass = 0; pass < 12; pass++) {
    const neighbours = new Map<string, Set<string>>();
    const size = new Map<string, number>();
    const each = (
      fn: (prev: Point, p: Point, next: Point, ring: Point[]) => void,
    ) =>
      current.forEach((r) =>
        r.forEach((p, i) => fn(r.at(i - 1)!, p, r[(i + 1) % r.length], r)),
      );
    each((prev, p, next) => {
      const set = neighbours.get(key(p)) ?? new Set();
      set.add([key(prev), key(next)].sort().join("|"));
      neighbours.set(key(p), set);
      size.set(key(p), areaOf(prev, p, next));
    });
    const drop = new Set<string>();
    each((prev, p, next, ring) => {
      const mine = size.get(key(p))!;
      if (
        ring.length > 8 &&
        neighbours.get(key(p))!.size === 1 &&
        mine < minArea &&
        mine <= size.get(key(prev))! &&
        mine <= size.get(key(next))! &&
        !drop.has(key(prev)) &&
        !drop.has(key(next))
      )
        drop.add(key(p));
    });
    if (!drop.size) break;
    current = current.map((r) => r.filter((p) => !drop.has(key(p))));
  }
  return current;
}

const toPath = (rings: Point[][]) =>
  rings.map((r) => `M${r.map((p) => `${p[0]} ${p[1]}`).join("L")}Z`).join("");

function inside([x, y]: Point, ring: Point[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      hit = !hit;
  }
  return hit;
}

const seineRings = water.features
  .filter((f) => isSeine(f.properties))
  .flatMap((f) => ringsOf(f).map(projectRing));

/** The largest numeral that fits a shape without touching a border or the river. */
function fitNumeral(n: number, rings: Point[][]) {
  // Digits plus the raised "th", the widest suffix in either language.
  const wide = (n > 9 ? 1.16 : 0.58) + 0.5;
  const minX = (CITY_LON.west - west) * kx;
  const maxX = (CITY_LON.east - west) * kx;
  const free = (p: Point) =>
    p[0] > minX &&
    p[0] < maxX &&
    rings.some((r) => inside(p, r)) &&
    !seineRings.some((r) => inside(p, r));
  const fits = (cx: number, cy: number, size: number) => {
    const w = (wide * size) / 2 + size * 0.1;
    const h = (0.72 * size) / 2 + size * 0.1;
    for (let i = -4; i <= 4; i++)
      if (
        !free([cx + (w * i) / 4, cy - h]) ||
        !free([cx + (w * i) / 4, cy + h]) ||
        !free([cx - w, cy + (h * i) / 4]) ||
        !free([cx + w, cy + (h * i) / 4])
      )
        return false;
    return free([cx, cy]);
  };
  const xs = rings.flatMap((r) => r.map((p) => p[0]));
  const ys = rings.flatMap((r) => r.map((p) => p[1]));
  let best = { x: 0, y: 0, size: 0 };
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 2)
    for (let y = Math.min(...ys); y < Math.max(...ys); y += 2)
      while (fits(x, y, best.size + 1)) best = { x, y, size: best.size + 1 };
  return {
    x: Math.round(best.x * 10) / 10,
    y: Math.round(best.y * 10) / 10,
    size: best.size,
  };
}

const shapes = arrondissements.features
  .map((f) => ({
    number: f.properties!.number as number,
    name: f.properties!.l_aroff as string,
    rings: ringsOf(f).map(projectRing),
  }))
  .sort((a, b) => a.number - b.number);
const thinned = simplify(
  shapes.flatMap((s) => s.rings),
  0.35,
);

let at = 0;
const areas = shapes.map(({ number, name, rings }) => {
  const mine = thinned.slice(at, (at += rings.length));
  return { number, name, d: toPath(mine), label: fitNumeral(number, mine) };
});

const map = {
  width: WIDTH,
  height,
  areas,
  quartiers: toPath(
    simplify(
      quartiers.features.flatMap((f) => ringsOf(f).map(projectRing)),
      0.6,
    ),
  ),
  seine: toPath(simplify(seineRings, 0.35)),
};

await writeFile(OUT, JSON.stringify(map) + "\n");
console.log(
  `[map] ${path.relative(ROOT, OUT)}: ${Math.round(JSON.stringify(map).length / 1024)} KB, ${areas.length} areas`,
);
console.log(areas.map((a) => `${a.number}:${a.label.size}`).join(" "));
