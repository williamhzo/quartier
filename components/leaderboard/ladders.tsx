"use client";

import { useLocale, useTranslations } from "next-intl";
import { useFlip, type Lens } from "@/components/explore/use-explore";
import { rankColor } from "@/components/map/map-colors";
import { DIMENSION_KEYS, ordinalLabel } from "@/lib/arrondissements";
import { cn } from "@/lib/utils";
import { PlaceList } from "./place-list";
import { directionKey, SortArrow } from "./sort-control";
import type { Board, SortKey } from "./use-board";

const COLUMNS: Lens[] = ["composite", ...DIMENSION_KEYS];
const SIZE = 20;

type TraceProps = {
  board: Board;
  main: number;
  second: number | null;
  onHover: (n: number | null) => void;
  onPin: (n: number) => void;
};

/** Eleven rankings side by side, best on top, with one place traced through them. */
export function Ladders({ board, main, second, onHover, onPin }: TraceProps) {
  const t = useTranslations("leaderboard");
  const tDimensions = useTranslations("dimensions");
  const focus = second ?? main;
  const flipped = board.sort.reversed && board.sort.key !== "number";
  const columns = COLUMNS.map((key) => ({
    key,
    list: flipped ? [...board.ladders[key]].reverse() : board.ladders[key],
  }));
  const trace = (n: number) => {
    const start = board.ordered.findIndex((r) => r.number === n);
    return tracePath(
      columns.map(({ list }) => list.findIndex((p) => p.number === n)),
      start,
    );
  };

  return (
    <div
      onPointerLeave={() => onHover(null)}
      className="mt-5 grid grid-cols-[13.5rem_minmax(0,1fr)] max-lg:hidden"
    >
      <div>
        <div className="flex h-14 items-end pb-2 text-sm">
          <button
            type="button"
            aria-pressed={board.sort.key === "number"}
            onClick={() => board.toggleSort("number")}
            className="group aria-pressed:text-foreground text-foreground/70 hover:text-foreground focus-visible:outline-primary flex cursor-pointer items-center gap-0.5 rounded-sm font-semibold focus-visible:outline-2"
          >
            {t("number")}
            <SortState board={board} sortKey="number" />
            <SortArrow board={board} sortKey="number" />
          </button>
        </div>
        <PlaceList board={board} active={focus} onActive={onHover} compact />
      </div>

      <section aria-label={t("allRankings")} className="relative isolate">
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${COLUMNS.length} ${SIZE}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-14 bottom-0 -z-10 h-140 w-full fill-none"
        >
          {second && (
            <path
              d={trace(second)}
              className="stroke-foreground/50 stroke-[1.5] [vector-effect:non-scaling-stroke]"
            />
          )}
          <path
            key={`${main}-${board.persona}-${board.sort.key}-${flipped}`}
            d={trace(main)}
            className="stroke-primary animate-in fade-in stroke-2 duration-300 ease-out [vector-effect:non-scaling-stroke] motion-reduce:animate-none"
          />
        </svg>
        <div className="grid grid-cols-11">
          {columns.map(({ key, list }) => (
            <div key={key} className="min-w-0 px-1">
              <div className="flex h-14 flex-col justify-end pb-2">
                <button
                  type="button"
                  aria-pressed={board.sort.key === key}
                  onClick={() => board.toggleSort(key)}
                  className="group aria-pressed:text-foreground text-foreground/70 hover:text-foreground focus-visible:outline-primary relative flex cursor-pointer items-center gap-0.5 rounded-sm text-left text-[0.6875rem] font-semibold tracking-tighter focus-visible:outline-2 xl:text-xs xl:tracking-normal min-[88rem]:text-[0.8125rem]"
                >
                  {key === "composite" ? t("total") : tDimensions(key)}
                  <SortState board={board} sortKey={key} />
                  <SortArrow
                    board={board}
                    sortKey={key}
                    className="max-[88rem]:hidden"
                  />
                </button>
                <p
                  aria-hidden="true"
                  className="text-primary flex items-center gap-0.5 text-xs whitespace-nowrap tabular-nums"
                >
                  {board.factOf(focus, key)}
                  {/* Long names leave no room for the arrow on small laptops. */}
                  {board.sort.key === key && (
                    <SortArrow
                      board={board}
                      sortKey={key}
                      className="size-3 min-[88rem]:hidden"
                    />
                  )}
                </p>
              </div>
              <Ladder
                board={board}
                name={key}
                list={list}
                main={main}
                second={second}
                onHover={onHover}
                onPin={onPin}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/** Says which way the pressed heading sorts, where the arrow can't be seen. */
function SortState({ board, sortKey }: { board: Board; sortKey: SortKey }) {
  const t = useTranslations("leaderboard");
  if (board.sort.key !== sortKey) return null;
  return <span className="sr-only">, {t(directionKey(board.sort))}</span>;
}

function Ladder({
  board,
  name,
  list,
  main,
  second,
  onHover,
  onPin,
}: TraceProps & { name: Lens; list: { number: number; rank: number }[] }) {
  const locale = useLocale();
  const register = useFlip(list.map((p) => p.number).join());
  return (
    // The list of places beside it carries the same actions for the keyboard.
    <ol role="list">
      {list.map(({ number, rank }) => {
        const lit = number === main || number === second;
        return (
          <li
            key={number}
            ref={register(number)}
            onClick={() => onPin(number)}
            onPointerEnter={(e) => e.pointerType === "mouse" && onHover(number)}
            style={{ "--color": rankColor(rank) } as React.CSSProperties}
            className="group flex h-7 cursor-pointer items-center text-[0.8125rem]"
          >
            <span
              className={cn(
                "flex h-6 w-full items-center justify-between gap-1 rounded-sm px-1.5 max-[88rem]:justify-center",
                lit
                  ? cn("bg-(--color)", rankInk(rank))
                  : "group-hover:bg-foreground/5",
                number === second && "outline-foreground outline-2",
              )}
            >
              <span className="font-semibold tabular-nums">
                {ordinalLabel(number, locale)}
              </span>
              <span
                className={cn(
                  "tabular-nums max-[88rem]:sr-only",
                  !lit && "text-muted-foreground",
                )}
              >
                {board.factOf(number, name)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** White or near-black, whichever reads better at small sizes on a rank colour. */
function rankInk(rank: number) {
  const [r, g, b] = rankColor(rank)
    .match(/\d+/g)!
    .map((v) => {
      const c = Number(v) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) > (l + 0.05) / 0.053
    ? "text-white"
    : "text-foreground";
}

/** A line that rests on each column's slot and eases across the gap to the next. */
function tracePath(slots: number[], start: number) {
  const y = (i: number) => i + 0.5;
  let d = `M0 ${y(start)}`;
  let from = { x: 0, y: y(start) };
  slots.forEach((slot, i) => {
    const x = i + 0.1;
    const mid = (from.x + x) / 2;
    d += ` C${mid} ${from.y} ${mid} ${y(slot)} ${x} ${y(slot)} H${i + 0.9}`;
    from = { x: i + 0.9, y: y(slot) };
  });
  return d;
}

/** The same rankings turned on their side: first on the left, last on the right. */
export function SidewaysLadders({
  board,
  main,
  onPin,
}: {
  board: Board;
  main: number;
  onPin: (n: number) => void;
}) {
  const t = useTranslations("leaderboard");
  const tDimensions = useTranslations("dimensions");
  const tUnits = useTranslations("explore.units");
  const slots = COLUMNS.map((key) =>
    board.ladders[key].findIndex((p) => p.number === main),
  );
  // Each row is 16 units tall: a line of text, then the strip from 9 to 15.
  const line = slots
    .map((s, i) => `${i ? "L" : "M"}${s + 0.5} ${i * 16 + 9}V${i * 16 + 15}`)
    .join("");

  return (
    <section
      aria-label={t("allRankings")}
      className="relative isolate mt-3 lg:hidden"
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${SIZE} ${COLUMNS.length * 16}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 -z-10 size-full fill-none"
      >
        <path
          d={line}
          className="stroke-primary/40 stroke-[1.5] [vector-effect:non-scaling-stroke]"
        />
      </svg>
      <ul role="list">
        {COLUMNS.map((key) => {
          const rank = board.rankOf(main, key);
          return (
            <li key={key} className="flex h-16 flex-col justify-end pb-1">
              <p className="flex justify-between gap-2 pb-1 text-base/6 sm:text-sm/6">
                <span className="bg-background pr-1.5 font-semibold">
                  {key === "composite" ? t("total") : tDimensions(key)}
                </span>
                <span className="bg-background pl-1.5 tabular-nums">
                  {board.factOf(main, key)}{" "}
                  <span className="text-muted-foreground">
                    {key === "composite" ? t("outOf100") : tUnits(key)}
                  </span>
                  <span className="sr-only">, #{rank}</span>
                </span>
              </p>
              <div aria-hidden="true" className="grid h-6 grid-cols-20">
                {board.ladders[key].map(({ number, rank: at }) => (
                  <span
                    key={number}
                    onClick={() => onPin(number)}
                    style={{ "--color": rankColor(at) } as React.CSSProperties}
                    className={cn(
                      "flex cursor-pointer items-center justify-center text-[0.6875rem] tabular-nums sm:text-[0.8125rem]",
                      number === main
                        ? cn(
                            "rounded-sm bg-(--color) font-semibold",
                            rankInk(at),
                          )
                        : "text-muted-foreground",
                    )}
                  >
                    {number}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
