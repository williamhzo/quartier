"use client";

import { useLocale } from "next-intl";
import { rankColor, rankIsDark } from "@/components/map/map-colors";
import map from "@/data/paris-map.json";
import { arrondissementSuffix } from "@/lib/arrondissements";
import { cn } from "@/lib/utils";
import type { Ranked } from "./use-explore";

const NAMES = new Map(map.areas.map((a) => [a.number, a.name]));
export const officialName = (n: number) => NAMES.get(n) ?? "";

type Props = {
  rows: Ranked[];
  selected: number | null;
  hovered: number | null;
  onHover: (n: number | null) => void;
  onSelect: (n: number) => void;
  className?: string;
};

/**
 * Paris drawn as a plate: each number fills its arrondissement and the river is
 * the page showing through. Hidden from assistive tech, since the ranked list
 * beside it carries the same content and actions.
 */
export function ParisPlate({
  rows,
  selected,
  hovered,
  onHover,
  onSelect,
  className,
}: Props) {
  const locale = useLocale();
  const byNumber = new Map(rows.map((r) => [r.number, r]));
  const outlined = [hovered, selected]
    .filter((n, i, all) => n != null && all.indexOf(n) === i)
    .flatMap((n) => map.areas.filter((a) => a.number === n));

  return (
    <svg
      viewBox={`-4 -4 ${map.width + 8} ${map.height + 8}`}
      aria-hidden="true"
      onPointerLeave={() => onHover(null)}
      className={cn("overflow-visible select-none", className)}
    >
      <g className="stroke-background stroke-[2.25] [stroke-linejoin:round]">
        {map.areas.map((a) => {
          const row = byNumber.get(a.number);
          return (
            <path
              key={a.number}
              d={a.d}
              style={{
                fill: row?.score == null ? undefined : rankColor(row.rank),
                transitionDelay: `${(row?.rank ?? 0) * 12}ms`,
              }}
              className="fill-muted cursor-pointer transition-[fill] duration-300 ease-out motion-reduce:transition-none"
              onClick={() => onSelect(a.number)}
              onPointerEnter={(e) =>
                e.pointerType === "mouse" && onHover(a.number)
              }
            />
          );
        })}
      </g>
      <g className="pointer-events-none [stroke-linejoin:round]">
        <path
          d={map.quartiers}
          className="fill-none stroke-white/30 stroke-[0.8]"
        />
        <path
          d={map.seine}
          className="fill-background stroke-background stroke-[2.5]"
        />
        {outlined.map((a) => (
          <g key={a.number} className="fill-none">
            {/* The pale edge keeps the dark line visible on navy areas. */}
            <path d={a.d} className="stroke-background stroke-[8]" />
            <path
              d={a.d}
              className={cn(
                "stroke-foreground",
                a.number === selected ? "stroke-4" : "stroke-[2.5]",
              )}
            />
          </g>
        ))}
        {map.areas.map(({ number, label }) => {
          const row = byNumber.get(number);
          return (
            <text
              key={number}
              x={label.x}
              y={label.y}
              dy="0.355em"
              textAnchor="middle"
              fontSize={Math.round(10 + label.size * 0.56)}
              className={cn(
                "font-semibold tracking-[-0.05em]",
                row && row.score != null && rankIsDark(row.rank)
                  ? "fill-white"
                  : "fill-blue-950",
              )}
            >
              {number}
              <tspan
                dx="0.12em"
                dy="-0.86em"
                className="text-[0.46em] tracking-normal"
              >
                {arrondissementSuffix(number, locale)}
              </tspan>
            </text>
          );
        })}
      </g>
    </svg>
  );
}
