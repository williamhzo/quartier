"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { DIMENSION_KEYS } from "@/lib/arrondissements";
import { cn } from "@/lib/utils";
import type { Board, Sort, SortKey } from "./use-board";

/** The direction in words, such as "Best first". */
export function directionKey({ key, reversed }: Sort) {
  if (key === "number") return reversed ? "descending" : "ascending";
  return reversed ? "worstFirst" : "bestFirst";
}

/** Sorting without column headings to press: a key, then a direction. */
export function SortControl({
  board,
  className,
}: {
  board: Board;
  className?: string;
}) {
  const t = useTranslations("leaderboard");
  const tExplore = useTranslations("explore");
  const tDimensions = useTranslations("dimensions");
  const id = useId();
  const { key, reversed } = board.sort;
  const Arrow = reversed ? ArrowUp : ArrowDown;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-3 text-base sm:text-sm",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-1">
        <label htmlFor={id} className="text-muted-foreground whitespace-nowrap">
          {tExplore("rankBy")}
        </label>
        <span className="inline-grid min-w-0 grid-cols-[minmax(0,1fr)_--spacing(6)] items-center">
          <select
            id={id}
            name="rank-by"
            value={key}
            onChange={(e) => board.setSortKey(e.target.value as SortKey)}
            className="hover:bg-foreground/5 focus-visible:outline-primary col-span-full row-start-1 [field-sizing:content] max-w-full cursor-pointer appearance-none rounded-md py-2 pr-7 pl-2 font-semibold focus-visible:outline-2 sm:py-1"
          >
            <option value="composite">{tExplore("overall")}</option>
            <option value="number">{t("number")}</option>
            {DIMENSION_KEYS.map((k) => (
              <option key={k} value={k}>
                {tDimensions(k)}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="stroke-muted-foreground pointer-events-none col-start-2 row-start-1 size-4"
          />
        </span>
      </div>
      <button
        type="button"
        onClick={board.flip}
        className="hover:bg-foreground/5 focus-visible:outline-primary -mr-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md py-2 pr-1.5 pl-2 font-semibold whitespace-nowrap focus-visible:outline-2 sm:py-1"
      >
        <span className="sr-only">{t("order")}: </span>
        {t(directionKey(board.sort))}
        <Arrow aria-hidden="true" className="size-4 shrink-0" />
      </button>
    </div>
  );
}

/** Points down while the best (or the 1st) is on top. */
export function SortArrow({
  board,
  sortKey,
  className,
}: {
  board: Board;
  sortKey: SortKey;
  className?: string;
}) {
  const active = board.sort.key === sortKey;
  const Arrow = active && board.sort.reversed ? ArrowUp : ArrowDown;
  return (
    <Arrow
      aria-hidden="true"
      className={cn(
        "stroke-primary size-3.5 shrink-0",
        !active &&
          "stroke-muted-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
        className,
      )}
    />
  );
}
