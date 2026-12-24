"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { officialName } from "@/components/explore/paris-plate";
import { Plaque } from "@/components/explore/place-panel";
import { DIMENSION_KEYS, ordinalLabel } from "@/lib/arrondissements";
import type { DimensionKey } from "@/lib/types";
import type { Board } from "./use-board";

/** The place being followed. Its plaque is also the control that changes it. */
export function PlaceBar({
  board,
  number,
  onChange,
}: {
  board: Board;
  number: number;
  onChange: (n: number) => void;
}) {
  const t = useTranslations("leaderboard");
  const tExplore = useTranslations("explore");
  const tDimensions = useTranslations("dimensions");
  const locale = useLocale();
  const place = board.byNumber.get(number)!;
  const nameOf = (key: DimensionKey) =>
    tDimensions(key).toLocaleLowerCase(locale);
  const known = DIMENSION_KEYS.flatMap((key) => {
    const rank = board.rankOf(number, key);
    return rank ? [{ key, rank }] : [];
  }).sort((a, b) => a.rank - b.rank);
  const best = known[0];
  const worst = known[known.length - 1];

  const step = (by: number) => {
    const list = board.ordered;
    const at = list.findIndex((r) => r.number === number);
    onChange(list[(at + by + list.length) % list.length].number);
  };

  return (
    <div className="gap-x-4 gap-y-3 max-lg:contents lg:flex lg:items-center">
      {/* Stays in reach on small screens, where what it changes runs past the fold. */}
      <div className="max-lg:bg-background -ml-2 flex items-center gap-1 max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:py-2">
        <StepButton label={t("previous")} onClick={() => step(-1)}>
          <ChevronLeft aria-hidden="true" className="size-5 shrink-0" />
        </StepButton>
        <div className="has-focus-visible:outline-primary relative rounded-md outline-offset-2 has-focus-visible:outline-2">
          <Plaque number={number} />
          <select
            aria-label={t("follow")}
            name="follow"
            value={number}
            onChange={(e) => onChange(Number(e.target.value))}
            className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
          >
            {Array.from({ length: 20 }, (_, i) => (
              <option key={i} value={i + 1}>
                {ordinalLabel(i + 1, locale)} {officialName(i + 1)}
              </option>
            ))}
          </select>
        </div>
        <StepButton label={t("next")} onClick={() => step(1)}>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
        </StepButton>
      </div>
      <div className="min-w-0 text-base text-pretty max-lg:mt-1 sm:text-sm lg:flex-1">
        <p className="font-semibold tabular-nums">
          {tExplore("standing", {
            rank: place.rank,
            total: board.byNumber.size,
            score: Math.round(place.score ?? 0),
          })}
        </p>
        <p className="text-muted-foreground tabular-nums">
          {tExplore("extremes", {
            best: nameOf(best.key),
            bestRank: best.rank,
            worst: nameOf(worst.key),
            worstRank: worst.rank,
          })}
        </p>
      </div>
      <Link
        href={`/paris/${number}`}
        className="text-primary hover:bg-primary/5 focus-visible:outline-primary -ml-3 inline-flex items-center gap-1 rounded-md py-2 pr-2 pl-3 text-base font-semibold focus-visible:outline-2 max-lg:mt-1 sm:py-1.5 sm:pr-1.5 sm:pl-2.5 sm:text-sm lg:ml-0"
      >
        {tExplore("fullProfile")}
        <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>
    </div>
  );
}

function StepButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="text-muted-foreground hover:bg-foreground/5 hover:text-foreground focus-visible:outline-primary relative cursor-pointer rounded-md p-2 focus-visible:outline-2 sm:p-1"
    >
      {children}
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 size-[max(100%,3rem)] -translate-1/2 pointer-fine:hidden"
      />
    </button>
  );
}
