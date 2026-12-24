"use client";

import { Suspense, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { officialName } from "@/components/explore/paris-plate";
import { Plaque } from "@/components/explore/place-panel";
import {
  useDimensionRanks,
  type DimensionRanks,
  type Lens,
} from "@/components/explore/use-explore";
import { rankColor } from "@/components/map/map-colors";
import { ShareButton } from "@/components/share-button";
import { Link, useRouter } from "@/i18n/navigation";
import { DIMENSION_KEYS, ordinalLabel } from "@/lib/arrondissements";
import { dimensionFact, medianFact } from "@/lib/facts";
import { NEIGHBORS } from "@/lib/neighbors";
import { EQUAL_WEIGHTS } from "@/lib/personas";
import { rankByComposite } from "@/lib/scoring";
import type { Arrondissement } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { Scope } from "./map-layout";
import { MeasureDetail } from "./measure-detail";
import { StreetMap, type Standing } from "./street-map";

const LENSES = ["composite", ...DIMENSION_KEYS] as const;

type Props = { arrondissements: Arrondissement[] };
type ViewProps = Props & {
  number: number;
  lens: Lens;
  onLens: (lens: Lens) => void;
};

/**
 * One arrondissement next to the ones around it. Lives in the layout so that
 * going to another place moves the map instead of starting the page over.
 */
export function Profile({ arrondissements }: Props) {
  const number = Number(useParams<{ number: string }>().number);
  if (!arrondissements.some((a) => a.number === number)) return null;

  const props = { arrondissements, number };
  // The query string is unknown at build time. The fallback puts the whole
  // profile in the static page all the same.
  return (
    <Suspense
      fallback={<ProfileView {...props} lens="composite" onLens={() => {}} />}
    >
      <ProfileWithLens {...props} />
    </Suspense>
  );
}

function ProfileWithLens(props: Props & { number: number }) {
  const [lens, setLens] = useQueryState(
    "by",
    parseAsStringLiteral(LENSES).withDefault("composite"),
  );
  return <ProfileView {...props} lens={lens} onLens={setLens} />;
}

const placeHref = (number: number, lens: Lens) => ({
  pathname: `/paris/${number}`,
  query: lens === "composite" ? {} : { by: lens },
});

function ProfileView({ arrondissements, number, lens, onLens }: ViewProps) {
  const t = useTranslations("detail");
  const tExplore = useTranslations("explore");
  const tDimensions = useTranslations("dimensions");
  const locale = useLocale();
  const router = useRouter();
  const [scope, setScope] = useState<Scope>("near");
  const [hovered, setHovered] = useState<number | null>(null);

  const ranks = useDimensionRanks(arrondissements);
  const overall = useMemo(
    () =>
      new Map(
        rankByComposite(arrondissements, EQUAL_WEIGHTS).map((a) => [
          a.number,
          { rank: a.rank, score: a.composite },
        ]),
      ),
    [arrondissements],
  );
  const byNumber = useMemo(
    () => new Map(arrondissements.map((a) => [a.number, a])),
    [arrondissements],
  );

  const place = byNumber.get(number)!;
  const standingsOf = (key: Lens) => standingsFor(key, ranks, overall);
  const factOf = (n: number, key: Lens) =>
    key === "composite"
      ? String(Math.round(overall.get(n)!.score))
      : dimensionFact(byNumber.get(n)!, key, locale);

  const others =
    scope === "near"
      ? NEIGHBORS[number]
      : arrondissements.map((a) => a.number).filter((n) => n !== number);
  const standings = standingsOf(lens);
  const mapProps = {
    number,
    scope,
    standings,
    factOf: (n: number) => factOf(n, lens),
    hovered,
    onHover: setHovered,
    onSelect: (n: number) => router.push(placeHref(n, lens), { scroll: false }),
  };

  return (
    <div className="isolate grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[28rem_minmax(0,1fr)] xl:grid-cols-[32rem_minmax(0,1fr)]">
      <div className="contents lg:block lg:pb-10">
        <header className="px-4 pt-5 pb-5 lg:px-6">
          <div className="flex items-center justify-between">
            <Link
              href={{ pathname: "/", query: { arr: number } }}
              className="text-muted-foreground hover:text-foreground focus-visible:outline-primary -ml-1 inline-flex items-center gap-1 rounded-md py-1 pr-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm"
            >
              <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
              {t("backToMap")}
            </Link>
            <ShareButton number={number} />
          </div>
          <div className="mt-5">
            <Plaque number={number} as="h1" />
          </div>
          <p
            aria-live="polite"
            className="mt-5 text-3xl font-semibold tracking-tight text-balance"
          >
            <span className="text-muted-foreground">
              {lens === "composite" ? t("overall") : tExplore(`for.${lens}`)},
            </span>
            <br />
            <Verdict
              number={number}
              others={others}
              scope={scope}
              standings={standings}
            />
          </p>
          <div
            role="group"
            aria-label={t("compareWith")}
            className="bg-foreground/5 mt-5 grid grid-cols-2 gap-0.5 rounded-lg p-0.5 sm:w-fit"
          >
            {(["near", "city"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={scope === key}
                onClick={() => setScope(key)}
                className="text-muted-foreground hover:text-foreground focus-visible:outline-primary aria-pressed:bg-card aria-pressed:text-foreground cursor-pointer rounded-[calc(var(--radius-lg)-2px)] px-3 py-2 text-base whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:shadow-xs aria-pressed:ring-1 aria-pressed:ring-black/5 sm:py-1.5 sm:text-sm"
              >
                {t(key)}
              </button>
            ))}
          </div>
        </header>

        <div className="bg-background sticky top-0 z-10 h-[min(72vw,38dvh)] overflow-clip lg:hidden">
          <StreetMap {...mapProps} compact />
        </div>

        <ul role="list" className="px-2 pt-3 max-lg:pb-10 lg:px-4 lg:pt-1">
          {LENSES.map((key) => {
            const open = lens === key;
            const standing = standingsOf(key).get(number);
            return (
              <li
                key={key}
                className="border-foreground/10 border-b last:border-b-0"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`panel-${key}`}
                  onClick={() => onLens(key)}
                  className={cn(
                    "focus-visible:outline-primary grid w-full grid-cols-[0.625rem_max-content_minmax(0,1fr)_2.25rem_1rem] items-center gap-x-2.5 rounded-md px-2 py-3 text-left text-base focus-visible:outline-2 focus-visible:-outline-offset-2 sm:text-sm",
                    !open && "hover:bg-foreground/3 cursor-pointer",
                  )}
                >
                  <span
                    aria-hidden="true"
                    style={
                      {
                        "--color": standing
                          ? rankColor(standing.rank, standingsOf(key).size)
                          : "transparent",
                      } as React.CSSProperties
                    }
                    className="inset-ring-foreground/10 size-2.5 bg-(--color) inset-ring"
                  />
                  <span className="font-semibold">
                    {key === "composite"
                      ? tExplore("overall")
                      : tDimensions(key)}
                  </span>
                  <span className="text-right text-balance tabular-nums">
                    {standing ? factOf(number, key) : "-"}{" "}
                    <span className="text-muted-foreground">
                      {key === "composite" ? "/ 100" : tExplore(`units.${key}`)}
                    </span>
                  </span>
                  <span className="text-muted-foreground text-right font-mono tabular-nums">
                    {standing ? `#${standing.rank}` : "-"}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "stroke-muted-foreground size-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                      open && "rotate-180",
                    )}
                  />
                </button>
                <div
                  id={`panel-${key}`}
                  inert={!open}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="px-2 pt-1 pb-7">
                      <p className="text-muted-foreground text-base text-pretty tabular-nums sm:text-sm">
                        {tExplore("rankedBy", {
                          measure:
                            key === "composite"
                              ? t("overallMeasure")
                              : tExplore(`measures.${key}`),
                        })}
                        {key !== "composite" &&
                          ` ${t("median", {
                            value:
                              medianFact(arrondissements, key, locale) ?? "-",
                          })}`}
                      </p>
                      <Standings
                        number={number}
                        others={others}
                        lens={key}
                        standings={standingsOf(key)}
                        factOf={(n) => factOf(n, key)}
                        hovered={hovered}
                        onHover={setHovered}
                      />
                      {key !== "composite" && (
                        <div className="mt-5">
                          {standing && (
                            <p className="mb-2 flex justify-between gap-4 text-base sm:text-sm">
                              {t("score")}
                              <span className="text-muted-foreground tabular-nums">
                                {t("scoreValue", {
                                  score: Math.round(standing.score),
                                })}
                              </span>
                            </p>
                          )}
                          <MeasureDetail place={place} measure={key} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sticky top-0 h-dvh overflow-clip max-lg:hidden">
        <StreetMap {...mapProps} />
      </div>
    </div>
  );
}

const standingsFor = (
  lens: Lens,
  ranks: DimensionRanks,
  overall: Map<number, Standing>,
) => (lens === "composite" ? overall : ranks[lens]);

/** "the 11th beats 2 of its 5 neighbors." */
function Verdict({
  number,
  others,
  scope,
  standings,
}: {
  number: number;
  others: number[];
  scope: Scope;
  standings: Map<number, Standing>;
}) {
  const t = useTranslations("detail.verdict");
  const place = ordinalLabel(number, useLocale());
  const mine = standings.get(number);
  if (!mine) return t("unknown", { place });

  // By score, not rank, so nobody is said to beat a place they tie with.
  const rivals = others.flatMap((n) => standings.get(n) ?? []);
  const won = rivals.filter((r) => r.score < mine.score).length;
  const extent = won === 0 ? "none" : won === rivals.length ? "all" : "some";
  return t(`${scope}.${extent}`, { place, won, of: rivals.length });
}

/** The place among the others, best first. */
function Standings({
  number,
  others,
  lens,
  standings,
  factOf,
  hovered,
  onHover,
}: {
  number: number;
  others: number[];
  lens: Lens;
  standings: Map<number, Standing>;
  factOf: (n: number) => string | null;
  hovered: number | null;
  onHover: (n: number | null) => void;
}) {
  const locale = useLocale();
  const rows = [number, ...others]
    .filter((n) => standings.has(n))
    .sort((a, b) => standings.get(a)!.rank - standings.get(b)!.rank);

  return (
    <ol
      role="list"
      onPointerLeave={() => onHover(null)}
      className="-mx-2 mt-3 text-base sm:text-sm"
    >
      {rows.map((n) => {
        const { rank, score } = standings.get(n)!;
        const row = (
          <>
            <span className="font-semibold tabular-nums">
              {ordinalLabel(n, locale)}
            </span>
            <span
              className={cn(
                "truncate",
                n !== number && "text-muted-foreground",
              )}
            >
              {officialName(n)}
            </span>
            <span
              aria-hidden="true"
              className="bg-foreground/5 h-1.5 overflow-hidden rounded-full"
            >
              <span
                style={
                  {
                    "--score": Math.max(score, 2) / 100,
                    "--color": rankColor(rank, standings.size),
                  } as React.CSSProperties
                }
                className="block size-full origin-left scale-x-(--score) rounded-full bg-(--color) transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
              />
            </span>
            <span className="text-right tabular-nums">{factOf(n)}</span>
          </>
        );
        const grid =
          "grid grid-cols-[2.25rem_minmax(0,1fr)_2.5rem_4.25rem] items-center gap-x-2 rounded-md px-2 py-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_7rem_4.25rem] sm:py-1.25";
        return (
          <li key={n}>
            {n === number ? (
              <p aria-current="true" className={cn(grid, "bg-primary/7")}>
                {row}
              </p>
            ) : (
              <Link
                href={placeHref(n, lens)}
                scroll={false}
                onPointerEnter={(e) => e.pointerType === "mouse" && onHover(n)}
                className={cn(
                  grid,
                  "focus-visible:outline-primary focus-visible:outline-2 focus-visible:-outline-offset-2",
                  hovered === n && "bg-foreground/5",
                )}
              >
                {row}
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}
