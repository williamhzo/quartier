const CHOROPLETH_STOPS = [
  { value: 0, color: "#eff6ff" },
  { value: 20, color: "#bfdbfe" },
  { value: 40, color: "#60a5fa" },
  { value: 60, color: "#2563eb" },
  { value: 80, color: "#1e40af" },
  { value: 100, color: "#172554" },
] as const;

function toRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function rampAt(value: number) {
  const hi = Math.max(
    1,
    CHOROPLETH_STOPS.findIndex((s) => s.value >= value),
  );
  const a = CHOROPLETH_STOPS[hi - 1];
  const b = CHOROPLETH_STOPS[hi];
  const k = (value - a.value) / (b.value - a.value);
  const to = toRgb(b.color);
  const mixed = toRgb(a.color).map((c, i) => Math.round(c + (to[i] - c) * k));
  return `rgb(${mixed.join(" ")})`;
}

// Stops short of both ends: near-white vanishes on the page, near-black hides
// the outline of a selected area.
const position = (rank: number, total: number) =>
  90 - ((rank - 1) / Math.max(1, total - 1)) * 76;

/**
 * Colour by rank, not by score. Totals bunch between about 35 and 70 and green
 * space has two extreme outliers, so score colours paint most of Paris alike.
 */
export const rankColor = (rank: number, total = 20) =>
  rampAt(position(rank, total));

/** Whether white text reads better than navy on a rank's colour. */
export const rankIsDark = (rank: number, total = 20) =>
  position(rank, total) > 52;
