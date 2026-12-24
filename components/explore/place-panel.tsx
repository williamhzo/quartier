"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ShareButton } from "@/components/share-button";
import { DIMENSION_KEYS, ordinalLabel } from "@/lib/arrondissements";
import { dimensionFact } from "@/lib/facts";
import type { DimensionKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { officialName } from "./paris-plate";
import type { DimensionRanks, Lens, Ranked } from "./use-explore";

type Props = {
  place: Ranked;
  total: number;
  ranks: DimensionRanks;
  /** Measures the current persona gives no weight to. */
  ignored: DimensionKey[];
  lens: Lens;
  onLens: (lens: Lens) => void;
};

/** One place across all ten measures. Each measure also re-ranks the page. */
export function PlacePanel({
  place,
  total,
  ranks,
  ignored,
  lens,
  onLens,
}: Props) {
  const t = useTranslations("explore");
  const tDimensions = useTranslations("dimensions");
  const locale = useLocale();

  const known = DIMENSION_KEYS.flatMap((key) => {
    const entry = ranks[key].get(place.number);
    return entry ? [{ key, rank: entry.rank }] : [];
  }).sort((a, b) => a.rank - b.rank);
  const best = known[0];
  const worst = known[known.length - 1];
  const nameOf = (key: DimensionKey) =>
    tDimensions(key).toLocaleLowerCase(locale);

  return (
    <section className="@container" aria-label={t("place")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Plaque number={place.number} />
        <div className="min-w-0 flex-1 basis-56 text-base text-pretty sm:text-sm">
          <p className="font-semibold tabular-nums">
            {t("standing", {
              rank: place.rank,
              total,
              score: Math.round(place.score ?? 0),
            })}
          </p>
          {best && worst && (
            <p className="text-muted-foreground tabular-nums">
              {t("extremes", {
                best: nameOf(best.key),
                bestRank: best.rank,
                worst: nameOf(worst.key),
                worstRank: worst.rank,
              })}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <ShareButton number={place.number} />
          <Link
            href={`/paris/${place.number}`}
            className="text-primary hover:bg-primary/5 focus-visible:outline-primary inline-flex items-center gap-1 rounded-md py-2 pr-2 pl-3 text-base font-semibold focus-visible:outline-2 sm:py-1.5 sm:pr-1.5 sm:pl-2.5 sm:text-sm"
          >
            {t("fullProfile")}
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        </div>
      </div>

      <ul
        role="list"
        className="-mx-2 mt-3 grid grid-cols-2 @3xl:-mx-3 @3xl:grid-cols-5"
      >
        {DIMENSION_KEYS.map((key) => {
          const mine = ranks[key].get(place.number);
          return (
            <li key={key}>
              <button
                type="button"
                aria-pressed={lens === key}
                onClick={() => onLens(lens === key ? "composite" : key)}
                className="hover:bg-foreground/3 focus-visible:outline-primary aria-pressed:bg-primary/7 grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-lg p-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 lg:@max-3xl:grid-cols-[minmax(0,1fr)_auto_3.5rem_1.75rem] lg:@max-3xl:gap-x-2.5 lg:@max-3xl:py-1.5 @3xl:px-3"
              >
                <span className="truncate text-base font-semibold sm:text-sm">
                  {tDimensions(key)}
                </span>
                <span className="order-3 col-span-2 truncate text-sm tabular-nums lg:@max-3xl:order-none lg:@max-3xl:col-span-1">
                  {dimensionFact(place.a, key, locale) ?? "-"}{" "}
                  <span className="text-muted-foreground lg:@max-3xl:sr-only">
                    {t(`units.${key}`)}
                  </span>
                </span>
                <Strip
                  scores={ranks[key]}
                  number={place.number}
                  muted={lens === "composite" && ignored.includes(key)}
                />
                <span
                  className={cn(
                    "order-2 text-right font-mono text-sm tabular-nums sm:text-xs lg:@max-3xl:order-none",
                    mine && mine.rank <= 3
                      ? "text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {mine ? `#${mine.rank}` : "-"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Named like the enamel plaques on Paris street corners. */
export function Plaque({
  number,
  as: Tag = "h2",
}: {
  number: number;
  as?: "h1" | "h2";
}) {
  const t = useTranslations("explore");
  const locale = useLocale();
  return (
    <Tag className="w-fit rounded-md bg-emerald-900 p-0.75 text-center text-white">
      <span className="flex flex-col rounded-[calc(var(--radius-md)-3px)] bg-blue-900 px-3.5 py-1.5 inset-ring inset-ring-white/60">
        <span className="text-xs text-white/85">
          {t("plaque", { ordinal: ordinalLabel(number, locale) })}
        </span>{" "}
        <span className="text-lg leading-5 font-semibold whitespace-nowrap">
          {officialName(number)}
        </span>
      </span>
    </Tag>
  );
}

/** Every arrondissement's score as a tick, with this one standing out. */
function Strip({
  scores,
  number,
  muted,
}: {
  scores: Map<number, { score: number }>;
  number: number;
  muted: boolean;
}) {
  const mine = scores.get(number);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative order-4 col-span-2 mt-1 h-4 lg:@max-3xl:order-none lg:@max-3xl:col-span-1 lg:@max-3xl:mt-0",
        muted && "opacity-40",
      )}
    >
      {[...scores].map(([n, { score }]) => (
        <span
          key={n}
          style={{ "--at": `${score}%` } as React.CSSProperties}
          className="bg-foreground/25 absolute top-1 left-(--at) h-2 w-px"
        />
      ))}
      {mine && (
        <span
          style={{ "--at": `${mine.score}%` } as React.CSSProperties}
          className="absolute inset-0 translate-x-(--at) transition-transform duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        >
          <span className="bg-primary ring-background absolute inset-y-0 -left-0.5 w-1 rounded-full ring-2" />
        </span>
      )}
    </span>
  );
}
