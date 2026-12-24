"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { parseAsInteger, useQueryState } from "nuqs";
import { ChevronDown } from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { rankColor } from "@/components/map/map-colors";
import { useIsMobile } from "@/hooks/use-mobile";
import { DIMENSION_KEYS, ordinalLabel } from "@/lib/arrondissements";
import { dimensionFact } from "@/lib/facts";
import { PERSONA_WEIGHTS } from "@/lib/personas";
import type { Arrondissement, PersonaKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ParisPlate, officialName } from "./paris-plate";
import { PlacePanel } from "./place-panel";
import {
  topMeasures,
  useDimensionRanks,
  useFlip,
  useRanking,
  type Lens,
  type Ranked,
} from "./use-explore";

const PERSONAS: PersonaKey[] = ["tourist", "youngPro", "family", "business"];

/** The ranking, the map and the measures are one instrument: touch any, all respond. */
export function Explore({
  arrondissements,
}: {
  arrondissements: Arrondissement[];
}) {
  const [persona, setPersona] = useState<PersonaKey>("tourist");
  const [lens, setLens] = useState<Lens>("composite");
  const [hovered, setHovered] = useState<number | null>(null);
  const [arr, setArr] = useQueryState(
    "arr",
    parseAsInteger.withOptions({ history: "push", shallow: true }),
  );
  const stacked = useIsMobile(1024);

  const rows = useRanking(arrondissements, persona, lens);
  const ranks = useDimensionRanks(arrondissements);
  const selectedRow = rows.find((r) => r.number === arr) ?? null;
  const selected = selectedRow?.number ?? null;
  const place =
    rows.find((r) => r.number === hovered) ?? selectedRow ?? rows[0];

  // A sheet keeps its last place while it slides away.
  const [lastSelected, setLastSelected] = useState(selected);
  if (selected != null && selected !== lastSelected) setLastSelected(selected);
  const sheetPlace = rows.find((r) => r.number === lastSelected);

  useEffect(() => {
    if (selected == null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setArr(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, setArr]);

  const select = (n: number) => setArr(n === selected ? null : n);
  const panel = {
    total: rows.length,
    ranks,
    ignored: DIMENSION_KEYS.filter((k) => PERSONA_WEIGHTS[persona][k] === 0),
    lens,
    onLens: setLens,
  };

  return (
    <div className="isolate grid grid-cols-[minmax(0,1fr)] overflow-x-clip lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[26rem_minmax(0,1fr)] xl:grid-cols-[28rem_minmax(0,1fr)]">
      <div className="contents lg:flex lg:min-h-0 lg:flex-col">
        <Intro
          persona={persona}
          lens={lens}
          winner={rows[0].number}
          onPersona={(p) => {
            setPersona(p);
            setLens("composite");
          }}
        />
        <Ranking
          rows={rows}
          lens={lens}
          onLens={setLens}
          selected={selected}
          active={hovered ?? selected}
          onHover={setHovered}
          onSelect={select}
        />
      </div>

      <div className="order-2 flex min-w-0 flex-col lg:order-none lg:min-h-0 lg:pr-8 lg:pl-2">
        {/* On small screens the woods run off both edges so the city can fill it. */}
        <div className="relative overflow-x-clip lg:min-h-0 lg:flex-1 lg:py-5">
          <Legend active={place.rank} total={rows.length} />
          <ParisPlate
            rows={rows}
            selected={selected}
            hovered={hovered}
            onHover={setHovered}
            onSelect={select}
            className="max-sm:-ml-[14%] max-sm:w-[143%] sm:w-full sm:px-4 lg:h-full lg:px-0"
          />
        </div>
        <div className="pt-1 pb-4 max-lg:hidden">
          <PlacePanel place={place} {...panel} />
        </div>
      </div>

      {stacked && sheetPlace && (
        <Drawer
          open={selected != null}
          onOpenChange={(open) => !open && setArr(null)}
          modal={false}
        >
          <DrawerContent
            aria-describedby={undefined}
            className="shadow-2xl lg:hidden"
          >
            <DrawerTitle className="sr-only">
              {officialName(sheetPlace.number)}
            </DrawerTitle>
            <div className="overflow-x-hidden overflow-y-auto overscroll-contain px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <PlacePanel place={sheetPlace} {...panel} />
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}

function Intro({
  persona,
  lens,
  winner,
  onPersona,
}: {
  persona: PersonaKey;
  lens: Lens;
  winner: number;
  onPersona: (p: PersonaKey) => void;
}) {
  const t = useTranslations("explore");
  const tPersonas = useTranslations("personas");
  const tDimensions = useTranslations("dimensions");
  const locale = useLocale();

  const list = new Intl.ListFormat(locale, { type: "conjunction" }).format(
    topMeasures(persona).map((k) => tDimensions(k).toLocaleLowerCase(locale)),
  );

  return (
    <div className="order-1 px-4 pt-6 pb-4 lg:order-none lg:px-6 lg:pb-3">
      <p
        aria-live="polite"
        className="text-3xl font-semibold tracking-tight text-balance"
      >
        <span className="text-muted-foreground">
          {t(`for.${lens === "composite" ? persona : lens}`)},
        </span>
        <br />
        {t("winner", { ordinal: ordinalLabel(winner, locale) })}
      </p>
      <p className="text-muted-foreground mt-2 text-base text-pretty sm:text-sm">
        {lens === "composite"
          ? t("countsMost", { list })
          : t("rankedBy", { measure: t(`measures.${lens}`) })}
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
            aria-pressed={lens === "composite" && persona === key}
            onClick={() => onPersona(key)}
            className="text-muted-foreground hover:text-foreground focus-visible:outline-primary aria-pressed:bg-card aria-pressed:text-foreground cursor-pointer rounded-[calc(var(--radius-lg)-2px)] px-2.5 py-2 text-base whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:shadow-xs aria-pressed:ring-1 aria-pressed:ring-black/5 sm:py-1.5 sm:text-sm lg:max-xl:px-2"
          >
            {tPersonas(key)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Ranking({
  rows,
  lens,
  onLens,
  selected,
  active,
  onHover,
  onSelect,
}: {
  rows: Ranked[];
  lens: Lens;
  onLens: (lens: Lens) => void;
  selected: number | null;
  active: number | null;
  onHover: (n: number | null) => void;
  onSelect: (n: number) => void;
}) {
  const t = useTranslations("explore");
  const tDimensions = useTranslations("dimensions");
  const locale = useLocale();
  const listRef = useRef<HTMLOListElement>(null);
  const register = useFlip(rows.map((r) => r.number).join());

  // Picking on the map may choose a row that is scrolled out of view.
  useEffect(() => {
    if (selected == null || window.innerWidth < 1024) return;
    listRef.current
      ?.querySelector(`[data-number="${selected}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <div className="order-3 flex min-h-0 flex-col max-lg:pt-4 lg:order-none lg:flex-1">
      <div className="flex items-center justify-between px-4 pb-1 text-base sm:text-sm lg:px-6">
        <label htmlFor="rank-by" className="text-muted-foreground">
          {t("rankBy")}
        </label>
        <span className="-mr-1.5 inline-grid grid-cols-[1fr_--spacing(6)] items-center">
          <select
            id="rank-by"
            name="rank-by"
            value={lens}
            onChange={(e) => onLens(e.target.value as Lens)}
            className="hover:bg-foreground/5 focus-visible:outline-primary col-span-full row-start-1 [field-sizing:content] cursor-pointer appearance-none rounded-md py-1 pr-7 pl-2 text-right font-semibold focus-visible:outline-2"
          >
            <option value="composite">{t("overall")}</option>
            {DIMENSION_KEYS.map((key) => (
              <option key={key} value={key}>
                {tDimensions(key)}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="stroke-muted-foreground pointer-events-none col-start-2 row-start-1 size-4"
          />
        </span>
      </div>
      <ol
        ref={listRef}
        role="list"
        onPointerLeave={() => onHover(null)}
        className="min-h-0 flex-1 px-2 pb-8 lg:overflow-y-auto lg:px-4 lg:pb-3"
      >
        {rows.map((row) => (
          <li
            key={row.number}
            ref={register(row.number)}
            className="bg-background relative"
          >
            <button
              type="button"
              data-number={row.number}
              aria-pressed={selected === row.number}
              onClick={() => onSelect(row.number)}
              onPointerEnter={(e) =>
                e.pointerType === "mouse" && onHover(row.number)
              }
              onFocus={(e) =>
                e.currentTarget.matches(":focus-visible") && onHover(row.number)
              }
              onBlur={() => onHover(null)}
              className={cn(
                "focus-visible:outline-primary grid w-full cursor-pointer items-center gap-x-2 rounded-md px-2 py-2.5 text-left text-base focus-visible:outline-2 focus-visible:-outline-offset-2 sm:py-1.5 sm:text-sm lg:py-1.25",
                lens === "composite"
                  ? "grid-cols-[1.5rem_2.5rem_minmax(0,1fr)_7rem_1.75rem] lg:max-xl:grid-cols-[1.5rem_2.5rem_minmax(0,1fr)_5rem_1.75rem]"
                  : "grid-cols-[1.5rem_2.5rem_minmax(0,1fr)_4rem_4.25rem]",
                active === row.number && "bg-foreground/5",
              )}
            >
              <span className="text-muted-foreground font-mono tabular-nums">
                {row.rank}
              </span>
              <span className="font-semibold tabular-nums">
                {ordinalLabel(row.number, locale)}
              </span>
              <span className="text-muted-foreground truncate">
                {officialName(row.number)}
              </span>
              <span
                aria-hidden="true"
                className="bg-foreground/5 h-1.5 overflow-hidden rounded-full"
              >
                <span
                  style={
                    {
                      "--score": (row.score ?? 0) / 100,
                      "--color": rankColor(row.rank),
                    } as React.CSSProperties
                  }
                  className="block size-full origin-left scale-x-(--score) rounded-full bg-(--color) transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                />
              </span>
              <span className="text-right font-mono tabular-nums">
                {row.score == null
                  ? "-"
                  : lens === "composite"
                    ? Math.round(row.score)
                    : dimensionFact(row.a, lens, locale)}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Twenty steps, first to last, with the place in focus marked. */
function Legend({ active, total }: { active: number; total: number }) {
  const t = useTranslations("explore");
  return (
    <div className="text-muted-foreground absolute top-6 left-0 text-sm max-lg:hidden">
      <p>{t("legend")}</p>
      <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs tabular-nums">
        1
        <span aria-hidden="true" className="flex">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              style={
                { "--color": rankColor(i + 1, total) } as React.CSSProperties
              }
              className={cn(
                "h-2.5 w-1.5 bg-(--color)",
                active === i + 1 && "outline-foreground z-10 outline-2",
              )}
            />
          ))}
        </span>
        {total}
      </div>
    </div>
  );
}
