"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { rankColor, rankIsDark } from "@/components/map/map-colors";
import map from "@/data/paris-map.json";
import { useIsMobile } from "@/hooks/use-mobile";
import { arrondissementSuffix } from "@/lib/arrondissements";
import { NEIGHBORS } from "@/lib/neighbors";
import { cn } from "@/lib/utils";
import { layoutMap, type Scope } from "./map-layout";

export type Standing = { rank: number; score: number };

const GLIDE =
  "transition-[transform,opacity] duration-450 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none";

/** The home page map, zoomed to a place and the ones around it. */
export function StreetMap({
  number,
  scope,
  standings,
  factOf,
  hovered,
  onHover,
  onSelect,
  compact,
}: {
  number: number;
  scope: Scope;
  standings: Map<number, Standing>;
  factOf: (n: number) => string | null;
  hovered: number | null;
  onHover: (n: number | null) => void;
  onSelect: (n: number) => void;
  compact?: boolean;
}) {
  const locale = useLocale();
  const wide = !useIsMobile(640);
  // Opens on the whole city, then moves in, so it is clear where this is.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setArrived(true), 120);
    return () => clearTimeout(id);
  }, []);

  const shownScope = arrived ? scope : "city";
  const W = 1000;
  const H = compact ? (wide ? 560 : 760) : 1000;
  const { view, labels } = useMemo(
    () =>
      layoutMap(
        number,
        shownScope,
        W,
        H,
        compact ? { x: 75, y: 75 } : { x: 85, y: 60 },
      ),
    [number, shownScope, H, compact],
  );
  const near = shownScope === "near";
  const inScope = (n: number) =>
    !near || n === number || NEIGHBORS[number].includes(n);
  const [big, small] = compact ? (wide ? [38, 25] : [54, 36]) : [44, 24];
  const outlined = map.areas.filter(
    (a) => a.number === number || a.number === hovered,
  );

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      onPointerLeave={() => onHover(null)}
      className="size-full overflow-visible select-none"
    >
      <g
        style={
          {
            "--move": `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          } as React.CSSProperties
        }
        className={cn(
          "transform-(--move) [&_path]:[vector-effect:non-scaling-stroke]",
          GLIDE,
        )}
      >
        <g className="stroke-background stroke-2 [stroke-linejoin:round]">
          {map.areas.map((a) => {
            const standing = standings.get(a.number);
            const colour = standing && inScope(a.number);
            return (
              <path
                key={a.number}
                d={a.d}
                style={{
                  fill: colour
                    ? rankColor(standing.rank, standings.size)
                    : undefined,
                }}
                className="fill-foreground/6 cursor-pointer transition-[fill] duration-300 ease-out motion-reduce:transition-none"
                onClick={() => a.number !== number && onSelect(a.number)}
                onPointerEnter={(e) =>
                  e.pointerType === "mouse" &&
                  onHover(a.number === number ? null : a.number)
                }
              />
            );
          })}
        </g>
        <g className="pointer-events-none fill-none [stroke-linejoin:round]">
          <path d={map.quartiers} className="stroke-white/35 stroke-1" />
          <path
            d={map.seine}
            className="fill-background stroke-background stroke-3"
          />
          {outlined.map((a) => (
            <g key={a.number}>
              <path d={a.d} className="stroke-background stroke-6" />
              <path
                d={a.d}
                className={cn(
                  "stroke-foreground",
                  a.number === number ? "stroke-3" : "stroke-2",
                )}
              />
            </g>
          ))}
        </g>
      </g>
      <g className="pointer-events-none">
        {map.areas.map(({ number: n, label }) => {
          const at = labels.get(n)!;
          const standing = standings.get(n);
          // The place itself is set larger, as far as its shape allows.
          const lead =
            n === number && near
              ? Math.max(1, Math.min(1.5, at.room / (small * 1.9)))
              : 1;
          const size = near
            ? big * lead
            : (10 + label.size * 0.56) * view.scale;
          return (
            <g
              key={n}
              style={
                {
                  "--move": `translate(${at.x}px, ${at.y}px)`,
                  // Keeps a label readable where a small area can't hold it.
                  stroke:
                    near && standing
                      ? rankColor(standing.rank, standings.size)
                      : "none",
                } as React.CSSProperties
              }
              className={cn(
                "transform-(--move) stroke-10 font-semibold [paint-order:stroke] [stroke-linejoin:round]",
                GLIDE,
                !at.shown && "opacity-0",
                standing && rankIsDark(standing.rank, standings.size)
                  ? "fill-white"
                  : "fill-blue-950",
              )}
            >
              <text
                textAnchor="middle"
                dy={near ? "0" : "0.355em"}
                fontSize={size}
                className="tracking-[-0.04em]"
              >
                {n}
                <tspan
                  dx="0.12em"
                  dy="-0.86em"
                  className="text-[0.46em] tracking-normal"
                >
                  {arrondissementSuffix(n, locale)}
                </tspan>
              </text>
              {near && (
                <text
                  textAnchor="middle"
                  y={small * lead * 1.25}
                  fontSize={small * lead}
                  className="tabular-nums"
                >
                  {factOf(n) ?? "-"}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
