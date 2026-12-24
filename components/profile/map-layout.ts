import map from "@/data/paris-map.json";
import { NEIGHBORS } from "@/lib/neighbors";

export type Scope = "near" | "city";
export type Point = { x: number; y: number };
type View = { scale: number; x: number; y: number };

/**
 * Labels are wider than tall, so rings are stored squeezed sideways: the
 * deepest point then has more room left and right than above and below.
 */
const SQUEEZE = 1.7;

const ringsOf = (d: string) =>
  d
    .split("M")
    .filter(Boolean)
    .map((ring) =>
      ring
        .replace("Z", "")
        .split("L")
        .map((p): Point => {
          const [x, y] = p.trim().split(" ").map(Number);
          return { x: x / SQUEEZE, y };
        }),
    );

const RINGS = new Map(map.areas.map((a) => [a.number, ringsOf(a.d)]));
const SEINE = ringsOf(map.seine);

/**
 * The built-up city. The 16th and 12th also hold the Bois de Boulogne and de
 * Vincennes, which would shrink their streets, so those run off the edge.
 */
const CITY = { from: 120, to: 790 };

function boxOf(n: number) {
  const points = RINGS.get(n)!
    .flat()
    .map((p) => ({ x: p.x * SQUEEZE, y: p.y }))
    .filter((p) => p.x >= CITY.from && p.x <= CITY.to);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

/** How far a point sits inside an area, or a negative number outside it. */
function depth(p: Point, rings: Point[][]) {
  let inside = false;
  let nearest = Infinity;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i];
      const b = ring[j];
      if (
        a.y > p.y !== b.y > p.y &&
        p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
      )
        inside = !inside;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const k = Math.max(
        0,
        Math.min(
          1,
          ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
        ),
      );
      nearest = Math.min(
        nearest,
        Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy),
      );
    }
  return inside ? nearest : -nearest;
}

/**
 * Frames a place with its neighbors, or all of Paris, and finds room for each
 * label in the part of its area that is on screen.
 */
export function layoutMap(
  number: number,
  scope: Scope,
  W: number,
  H: number,
  pad: Point,
) {
  const box = boxOf(number);
  const near = scope === "near";
  const scale = near
    ? Math.min(6.5, W / (box.w * 2.2), H / (box.h * 1.9))
    : Math.min(W / (map.width + 40), H / (map.height + 20));
  const view: View = near
    ? { scale, x: W / 2 - box.cx * scale, y: H / 2 - box.cy * scale }
    : {
        scale,
        x: (W - map.width * scale) / 2,
        y: (H - map.height * scale) / 2,
      };

  const labels = new Map<number, Point & { shown: boolean; room: number }>();
  for (const { number: n, label } of map.areas) {
    let at: Point = label;
    let room = near ? 14 / scale : Infinity;
    let shown = !near;
    if (near && (n === number || NEIGHBORS[number].includes(n))) {
      const rings = RINGS.get(n)!;
      for (let i = 0; i <= 28; i++)
        for (let j = 0; j <= 28; j++) {
          const p = {
            x: (pad.x + ((W - 2 * pad.x) * i) / 28 - view.x) / scale,
            y: (pad.y + ((H - 2 * pad.y) * j) / 28 - view.y) / scale,
          };
          if (p.x < CITY.from || p.x > CITY.to) continue;
          const squeezed = { x: p.x / SQUEEZE, y: p.y };
          const d = Math.min(depth(squeezed, rings), -depth(squeezed, SEINE));
          if (d > room) {
            room = d;
            at = p;
            shown = true;
          }
        }
    }
    labels.set(n, {
      x: at.x * scale + view.x,
      y: at.y * scale + view.y,
      shown,
      room: room * scale,
    });
  }
  return { view, labels };
}
