"use client";

import { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import {
  useDimensionRanks,
  useRanking,
  type Lens,
} from "@/components/explore/use-explore";
import { DIMENSION_KEYS } from "@/lib/arrondissements";
import { dimensionFact } from "@/lib/facts";
import type { Arrondissement, PersonaKey } from "@/lib/types";

export type SortKey = Lens | "number";
export type Sort = { key: SortKey; reversed: boolean };
type Placed = { number: number; rank: number };

export function useBoard(data: Arrondissement[]) {
  const locale = useLocale();
  const [persona, setPersonaKey] = useState<PersonaKey>("tourist");
  const [sort, setSort] = useState<Sort>({ key: "composite", reversed: false });

  const lens: Lens = sort.key === "number" ? "composite" : sort.key;
  const rows = useRanking(data, persona, lens);
  const totals = useRanking(data, persona, "composite");
  const ranks = useDimensionRanks(data);

  // Places in the chosen order. Missing figures stay at the end either way.
  const ordered = useMemo(() => {
    const list =
      sort.key === "number"
        ? [...rows].sort((a, b) => a.number - b.number)
        : rows.filter((r) => r.score != null);
    if (sort.reversed) list.reverse();
    return sort.key === "number"
      ? list
      : [...list, ...rows.filter((r) => r.score == null)];
  }, [rows, sort]);

  /** Every place in rank order for the total or one measure. */
  const ladders = useMemo(() => {
    const out = {} as Record<Lens, Placed[]>;
    out.composite = totals.map(({ number, rank }) => ({ number, rank }));
    for (const key of DIMENSION_KEYS)
      out[key] = [...ranks[key]].map(([number, { rank }]) => ({
        number,
        rank,
      }));
    return out;
  }, [totals, ranks]);

  const byNumber = useMemo(
    () => new Map(totals.map((r) => [r.number, r])),
    [totals],
  );
  const rankOf = (n: number, key: Lens) =>
    key === "composite" ? byNumber.get(n)?.rank : ranks[key].get(n)?.rank;
  const factOf = (n: number, key: Lens) => {
    const row = byNumber.get(n);
    if (!row) return null;
    return key === "composite"
      ? String(Math.round(row.score ?? 0))
      : dimensionFact(row.a, key, locale);
  };

  return {
    persona,
    /** Asking about a person is asking for their ranking, as on the home page. */
    setPersona: (p: PersonaKey) => {
      setPersonaKey(p);
      setSort({ key: "composite", reversed: false });
    },
    sort,
    lens,
    toggleSort: (key: SortKey) =>
      setSort((s) => ({ key, reversed: s.key === key && !s.reversed })),
    setSortKey: (key: SortKey) => setSort({ key, reversed: false }),
    flip: () => setSort((s) => ({ ...s, reversed: !s.reversed })),
    ordered,
    ladders,
    byNumber,
    rankOf,
    factOf,
    leader: rows[0],
  };
}

export type Board = ReturnType<typeof useBoard>;
