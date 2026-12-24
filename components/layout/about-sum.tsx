"use client";

import { use, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { useDimensionRanks } from "@/components/explore/use-explore";
import { rankColor } from "@/components/map/map-colors";
import { DIMENSION_KEYS, ordinalLabel } from "@/lib/arrondissements";
import { loadArrondissements } from "@/lib/data";
import { dimensionFact } from "@/lib/facts";
import { PERSONA_WEIGHTS } from "@/lib/personas";
import { computeComposite, rankByComposite } from "@/lib/scoring";
import { SOURCES } from "@/lib/sources";
import type { Arrondissement, DimensionKey, PersonaKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ExternalLink } from "./external-link";

const PERSONAS: PersonaKey[] = ["tourist", "youngPro", "family", "business"];
const MIN_ROWS = 4;

const loading = loadArrondissements();

type Row = {
  key: DimensionKey;
  score: number;
  rank: number;
  /** Part of the overall score, from 0 to 1. */
  share: number;
  points: number;
};

/** One arrondissement's overall score for one profile, worked out in full. */
export default function AboutSum() {
  const arrondissements = use(loading);
  const t = useTranslations("about");
  const locale = useLocale();
  const ranks = useDimensionRanks(arrondissements);
  const [persona, setPersona] = useState<PersonaKey>("tourist");
  const [picked, setPicked] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  const weights = PERSONA_WEIGHTS[persona];
  // Until someone picks a place, show whoever comes first for this profile.
  const number = picked ?? rankByComposite(arrondissements, weights)[0].number;
  const place = arrondissements.find((a) => a.number === number)!;
  const total = computeComposite(place.scores, weights);

  // Like computeComposite, leave out measures with no score.
  const keys = DIMENSION_KEYS.filter((k) => place.scores[k] != null).sort(
    (a, b) => weights[b] - weights[a],
  );
  const totalWeight = keys.reduce((sum, k) => sum + weights[k], 0);
  const shares = keys.map((k) => weights[k] / totalWeight);
  const points = tenthsThatAddUp(
    keys.map((k, i) => shares[i] * place.scores[k]!),
    total,
  );
  const rows = keys.map(
    (key, i): Row => ({
      key,
      score: place.scores[key]!,
      rank: ranks[key].get(number)!.rank,
      share: shares[i],
      points: points[i],
    }),
  );

  // The heaviest measures stay in view, and equal weights stay together.
  const cut = rows.findIndex(
    (r, i) => i >= MIN_ROWS && r.share < rows[i - 1].share,
  );
  const main = cut < 0 ? rows : rows.slice(0, cut);
  const rest = cut < 0 ? [] : rows.slice(cut);

  const tag = locale === "fr" ? "fr-FR" : "en-US";
  const percent = new Intl.NumberFormat(tag, { style: "percent" });
  const decimal = new Intl.NumberFormat(tag, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const sum = (key: "share" | "points") =>
    rest.reduce((acc, r) => acc + r[key], 0);

  const renderRow = (row: Row, className?: string) => (
    <MeasureRow
      key={row.key}
      row={row}
      place={place}
      weight={percent.format(row.share)}
      points={decimal.format(row.points)}
      className={className}
    />
  );

  return (
    <>
      <p className="text-xl font-semibold tracking-tight lg:pr-10">
        <span className="text-muted-foreground">
          {t("for")}{" "}
          <InlineSelect
            name="about-profile"
            label={t("profile")}
            value={persona}
            onChange={(v) => setPersona(v as PersonaKey)}
            options={PERSONAS.map((p) => [p, t(`personas.${p}`)])}
          />
        </span>
        <br />
        {t("the")}{" "}
        <InlineSelect
          name="about-arrondissement"
          label={t("arrondissement")}
          value={String(number)}
          onChange={(v) => setPicked(Number(v))}
          options={arrondissements.map((a) => [
            String(a.number),
            ordinalLabel(a.number, locale),
          ])}
        />{" "}
        <span aria-live="polite" className="tabular-nums">
          {t("scores", { score: Math.round(total) })}
        </span>
      </p>
      <p className="text-muted-foreground mt-2 max-w-[56ch] text-base text-pretty sm:text-sm">
        {t("explain")}
      </p>

      {/* One block per measure, in the order and colors of the rows. */}
      <div
        aria-hidden="true"
        className="bg-foreground/5 mt-4 flex h-3 overflow-hidden rounded-full"
      >
        {rows.map((r) => (
          <span
            key={r.key}
            style={
              {
                "--points": `${r.share * r.score}%`,
                "--color": rankColor(r.rank),
              } as React.CSSProperties
            }
            className="inset-ring-background w-(--points) shrink-0 bg-(--color) inset-ring-[0.5px] transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          />
        ))}
      </div>

      <table className="mt-2 w-full text-base sm:text-sm">
        <thead className="text-muted-foreground text-sm sm:text-xs">
          <tr className="border-foreground/10 border-b *:py-2 *:font-normal *:whitespace-nowrap">
            <th scope="col" className="text-left">
              {t("measure")}
            </th>
            {(["score", "weight", "points"] as const).map((key) => (
              <th key={key} scope="col" className="pl-2 text-right sm:pl-4">
                {t(key)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {main.map((row) => renderRow(row))}
          {rest.length > 0 && (
            <tr className="border-foreground/5 border-b">
              <th scope="row" colSpan={2} className="text-left font-normal">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                  className="text-muted-foreground hover:text-foreground focus-visible:outline-primary group flex w-full cursor-pointer items-center gap-2.5 rounded-sm py-2.5 text-left focus-visible:outline-2 sm:py-2"
                >
                  <ChevronDown
                    aria-hidden="true"
                    className="-mx-0.75 size-4 shrink-0 stroke-current transition-transform duration-200 ease-out group-aria-expanded:rotate-180 motion-reduce:transition-none"
                  />
                  {t(expanded ? "less" : "more")}
                </button>
              </th>
              {/* Open, the rows below carry these figures. */}
              <td className="text-muted-foreground pl-2 text-right font-mono tabular-nums sm:pl-4">
                {!expanded && percent.format(sum("share"))}
              </td>
              <td className="pl-2 text-right font-mono tabular-nums sm:pl-4">
                {!expanded && decimal.format(sum("points"))}
              </td>
            </tr>
          )}
          {expanded &&
            rest.map((row) =>
              renderRow(
                row,
                "animate-in fade-in-0 duration-200 ease-out motion-reduce:animate-none",
              ),
            )}
        </tbody>
        <tfoot>
          <tr className="*:pt-2.5">
            <th scope="row" colSpan={3} className="text-left font-semibold">
              {t("total")}
            </th>
            <td className="pl-2 text-right font-mono tabular-nums sm:pl-4">
              {decimal.format(total)}
            </td>
          </tr>
        </tfoot>
      </table>
    </>
  );
}

function MeasureRow({
  row,
  place,
  weight,
  points,
  className,
}: {
  row: Row;
  place: Arrondissement;
  weight: string;
  points: string;
  className?: string;
}) {
  const tDimensions = useTranslations("dimensions");
  const tUnits = useTranslations("explore.units");
  const locale = useLocale();
  const source = SOURCES[row.key];

  return (
    <tr
      className={cn(
        "border-foreground/5 border-b *:py-2 *:align-top sm:*:py-1.5",
        row.share === 0 && "text-muted-foreground",
        className,
      )}
    >
      <th scope="row" className="text-left font-normal">
        <div className="flex gap-2.5">
          <span
            aria-hidden="true"
            style={{ "--color": rankColor(row.rank) } as React.CSSProperties}
            className={cn(
              "mt-1.75 size-2.5 shrink-0 rounded-xs bg-(--color) sm:mt-1.25",
              row.share === 0 && "opacity-30",
            )}
          />
          <div>
            <p className="font-semibold">{tDimensions(row.key)}</p>
            {/* Zero width lets this line run under the figures on a phone. */}
            <div className="w-0">
              <p className="text-muted-foreground w-[calc(100vw-5.75rem)] text-sm tabular-nums sm:w-max sm:text-xs">
                {dimensionFact(place, row.key, locale)} {tUnits(row.key)}
                <span aria-hidden="true"> · </span>
                <ExternalLink href={source.url}>{source.short}</ExternalLink>
              </p>
            </div>
          </div>
        </div>
      </th>
      <td className="pl-2 text-right font-mono tabular-nums sm:pl-4">
        {Math.round(row.score)}
      </td>
      <td className="text-muted-foreground pl-2 text-right font-mono tabular-nums sm:pl-4">
        {weight}
      </td>
      <td className="pl-2 text-right font-mono tabular-nums sm:pl-4">
        {points}
      </td>
    </tr>
  );
}

/** Rounds to one decimal so that the rows add up to the total on show. */
function tenthsThatAddUp(values: number[], total: number) {
  const tenths = values.map((v) => Math.floor(v * 10));
  const missing = Math.round(total * 10) - tenths.reduce((a, b) => a + b, 0);
  values
    .map((v, i) => ({ i, rest: v * 10 - tenths[i] }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, Math.max(0, missing))
    .forEach(({ i }) => tenths[i]++);
  return tenths.map((n) => n / 10);
}

/** A native select that reads as part of the sentence around it. */
function InlineSelect({
  name,
  label,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  value: string;
  options: [value: string, label: string][];
  onChange: (value: string) => void;
}) {
  return (
    <span className="inline-grid max-w-full grid-cols-[minmax(0,1fr)_--spacing(5)] items-center align-bottom">
      <select
        name={name}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="text-primary decoration-primary/30 hover:decoration-primary focus-visible:outline-primary col-span-full row-start-1 [field-sizing:content] cursor-pointer appearance-none rounded-md bg-transparent pr-5 tracking-tight underline decoration-2 underline-offset-4 focus-visible:outline-2"
      >
        {options.map(([v, text]) => (
          <option key={v} value={v} className="text-foreground text-base">
            {text}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="stroke-primary pointer-events-none col-start-2 row-start-1 size-4 justify-self-end"
      />
    </span>
  );
}
