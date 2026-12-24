"use client";

import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { DIMENSION_KEYS } from "@/lib/arrondissements";
import { PERSONA_WEIGHTS } from "@/lib/personas";
import { rankByComposite, rankByDimension } from "@/lib/scoring";
import type { Arrondissement, DimensionKey, PersonaKey } from "@/lib/types";

/** What the page is ranked by: a persona's weighted total, or one measure. */
export type Lens = DimensionKey | "composite";

export type Ranked = {
  a: Arrondissement;
  number: number;
  rank: number;
  score: number | null;
};

export type DimensionRanks = Record<
  DimensionKey,
  Map<number, { rank: number; score: number }>
>;

export function useRanking(
  arrondissements: Arrondissement[],
  persona: PersonaKey,
  lens: Lens,
) {
  return useMemo(() => {
    const byTotal = rankByComposite(arrondissements, PERSONA_WEIGHTS[persona]);
    return byTotal
      .map((a) => ({
        a: a as Arrondissement,
        number: a.number,
        score: lens === "composite" ? a.composite : a.scores[lens],
      }))
      .sort((x, y) => (y.score ?? -1) - (x.score ?? -1))
      .map((row, i): Ranked => ({ ...row, rank: i + 1 }));
  }, [arrondissements, persona, lens]);
}

export function useDimensionRanks(arrondissements: Arrondissement[]) {
  return useMemo(
    () =>
      Object.fromEntries(
        DIMENSION_KEYS.map((key) => [
          key,
          rankByDimension(arrondissements, key),
        ]),
      ) as DimensionRanks,
    [arrondissements],
  );
}

/** The measures a persona weighs most, never splitting a tie. */
export function topMeasures(persona: PersonaKey): DimensionKey[] {
  const weights = PERSONA_WEIGHTS[persona];
  const top: DimensionKey[] = [];
  for (const w of [...new Set(Object.values(weights))].sort((a, b) => b - a)) {
    const group = DIMENSION_KEYS.filter((k) => weights[k] === w);
    if (top.length && top.length + group.length > 3) break;
    top.push(...group);
  }
  return top;
}

/** Slides keyed rows to their new place when the order changes. */
export function useFlip(order: string) {
  const nodes = useRef(new Map<number, HTMLElement>());
  const tops = useRef(new Map<number, number>());
  const last = useRef(order);

  const register = useCallback(
    (n: number) => (el: HTMLElement | null) => {
      if (el) nodes.current.set(n, el);
      else nodes.current.delete(n);
    },
    [],
  );

  useLayoutEffect(() => {
    const changed = last.current !== order;
    last.current = order;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    nodes.current.forEach((el, n) => {
      const before = tops.current.get(n);
      const now = el.offsetTop;
      tops.current.set(n, now);
      if (!changed || before == null || before === now || still) return;
      // Start from wherever the row is on screen, so quick switches don't jump.
      const live = new DOMMatrix(getComputedStyle(el).transform).m42;
      el.getAnimations()
        .filter((a) => a.id === "flip")
        .forEach((a) => a.cancel());
      el.animate(
        [
          { transform: `translateY(${before - now + live}px)` },
          { transform: "none" },
        ],
        { duration: 320, easing: "cubic-bezier(0.23, 1, 0.32, 1)", id: "flip" },
      );
    });
  });

  return register;
}
