"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { topMeasures } from "@/components/explore/use-explore";
import { DIMENSION_KEYS, ordinalLabel } from "@/lib/arrondissements";
import type { Arrondissement, PersonaKey } from "@/lib/types";
import { Ladders, SidewaysLadders } from "./ladders";
import { PlaceBar } from "./place-bar";
import { PlaceList } from "./place-list";
import { SortControl } from "./sort-control";
import { useBoard, type Board } from "./use-board";

const PERSONAS: PersonaKey[] = ["tourist", "youngPro", "family", "business"];

/** Every place on every measure at once, with one place followed through them. */
export function Leaderboard({ data }: { data: Arrondissement[] }) {
  const board = useBoard(data);
  const [pinned, setPinned] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const main = pinned ?? board.leader.number;
  const second = hovered !== main ? hovered : null;

  return (
    <div className="isolate mx-auto max-w-[96rem] px-4 pt-6 pb-12 lg:px-6">
      <Intro board={board} />
      <div className="border-foreground/10 mt-6 border-t pt-3 lg:pt-5">
        <PlaceBar board={board} number={main} onChange={setPinned} />
        <Ladders
          board={board}
          main={main}
          second={second}
          onHover={setHovered}
          onPin={setPinned}
        />
        <SidewaysLadders board={board} main={main} onPin={setPinned} />
      </div>
      <div className="lg:hidden">
        <SortControl
          board={board}
          className="border-foreground/10 mt-8 border-t pt-4"
        />
        <PlaceList board={board} active={null} className="mt-1" />
      </div>
    </div>
  );
}

function Intro({ board }: { board: Board }) {
  const tPersonas = useTranslations("personas");
  const { lead, line, sub } = useHeadline(board);
  return (
    <div className="min-w-0">
      <p
        aria-live="polite"
        className="text-3xl font-semibold tracking-tight text-balance"
      >
        <span className="text-muted-foreground">{lead}</span>
        <br />
        {line}
      </p>
      <p className="text-muted-foreground mt-2 text-base text-pretty sm:text-sm">
        {sub}
      </p>
      <div
        role="group"
        aria-label={tPersonas("label")}
        className="bg-foreground/5 mt-4 grid grid-cols-2 gap-0.5 rounded-lg p-0.5 sm:flex sm:w-fit"
      >
        {PERSONAS.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={board.persona === key}
            onClick={() => board.setPersona(key)}
            className="text-muted-foreground hover:text-foreground focus-visible:outline-primary aria-pressed:bg-card aria-pressed:text-foreground cursor-pointer rounded-[calc(var(--radius-lg)-2px)] px-2.5 py-2 text-base whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:shadow-xs aria-pressed:ring-1 aria-pressed:ring-black/5 sm:py-1.5 sm:text-sm"
          >
            {tPersonas(key)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Who leads the chosen order, then how widely that lead holds. */
function useHeadline(board: Board) {
  const t = useTranslations("leaderboard");
  const tExplore = useTranslations("explore");
  const tDimensions = useTranslations("dimensions");
  const locale = useLocale();
  const { sort, lens, persona, ordered } = board;
  const { reversed } = sort;

  if (sort.key === "number")
    return {
      lead: t(reversed ? "byNumber.leadReversed" : "byNumber.lead"),
      line: t("byNumber.line"),
      sub: t("byNumber.sub"),
    };

  const first = ordered[0].number;
  const count = DIMENSION_KEYS.filter(
    (key) => (board.rankOf(first, key) ?? Infinity) <= 5,
  ).length;
  const list = new Intl.ListFormat(locale, { type: "conjunction" }).format(
    topMeasures(persona).map((k) => tDimensions(k).toLocaleLowerCase(locale)),
  );
  let sub: string;
  if (lens === "composite")
    sub = reversed ? t("overallWorst") : tExplore("countsMost", { list });
  else
    sub = tExplore("rankedBy", {
      measure: reversed ? t(`worst.${lens}`) : tExplore(`measures.${lens}`),
    });

  return {
    lead: t(reversed ? "last" : "first", {
      lead: tExplore(`for.${lens === "composite" ? persona : lens}`),
      ordinal: ordinalLabel(first, locale),
    }),
    line: t(reversed ? "topFiveLast" : "topFive", { count }),
    sub,
  };
}
