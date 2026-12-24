"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { SOURCES } from "@/lib/sources";
import { LINE_COLORS } from "@/lib/transit-lines";
import type { Arrondissement, DimensionKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { measureFigures } from "./figures";

const LIMIT = 6;
const focusRing =
  "focus-visible:outline-primary focus-visible:outline-2 focus-visible:outline-offset-2";

/** The supporting figures, split by type and source of one measure. */
export function MeasureDetail({
  place,
  measure,
}: {
  place: Arrondissement;
  measure: DimensionKey;
}) {
  const t = useTranslations("detail");
  const locale = useLocale();
  const [open, setOpen] = useState(false);

  if (!place.dimensions[measure])
    return (
      <p className="text-muted-foreground text-base sm:text-sm">
        {t("noFigure")}
      </p>
    );

  const { facts, counts } = measureFigures(place, measure, locale, t);
  const max = Math.max(1, ...counts.map((c) => c.count));
  // Never hides a single row behind the button.
  const long = counts.length > LIMIT + 1;

  return (
    <div className="flex flex-col gap-4 text-base sm:text-sm">
      {(facts.length > 0 || measure === "transport") && (
        <dl className="flex flex-col gap-2">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex items-start justify-between gap-4">
              <dt>{label}</dt>
              <dd className="text-muted-foreground tabular-nums">{value}</dd>
            </div>
          ))}
          {measure === "transport" && (
            <div className="flex items-start justify-between gap-4">
              <dt>{t("transport.lines")}</dt>
              <dd>
                <Lines names={place.dimensions.transport!.metro_lines} />
              </dd>
            </div>
          )}
        </dl>
      )}
      {counts.length > 0 && (
        <div>
          <ul role="list">
            {(open || !long ? counts : counts.slice(0, LIMIT)).map(
              ({ label, count }) => (
                <li
                  key={label}
                  className="grid grid-cols-[minmax(0,1fr)_4.5rem_3.5rem] items-center gap-x-3 py-0.75"
                >
                  <span className="text-pretty">{label}</span>
                  <span
                    aria-hidden="true"
                    style={{ "--share": count / max } as React.CSSProperties}
                    className="bg-foreground/20 h-1.5 origin-left scale-x-(--share)"
                  />
                  <span className="text-muted-foreground text-right tabular-nums">
                    {count.toLocaleString(locale === "fr" ? "fr-FR" : "en-US")}
                  </span>
                </li>
              ),
            )}
          </ul>
          {long && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className={cn(
                "text-primary mt-1 cursor-pointer rounded-md py-1 font-semibold hover:underline",
                focusRing,
              )}
            >
              {open ? t("showLess") : t("showAll", { count: counts.length })}
            </button>
          )}
        </div>
      )}
      <p className="text-muted-foreground">
        {t.rich("source", {
          name: SOURCES[measure].name,
          link: (name) => (
            <a
              href={SOURCES[measure].url}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "decoration-foreground/20 hover:text-foreground rounded-xs underline underline-offset-3",
                focusRing,
              )}
            >
              {name}
            </a>
          ),
        })}
      </p>
    </div>
  );
}

/** Round signs for the metro and square ones for the RER, as in stations. */
function Lines({ names }: { names: string[] }) {
  const lines = names
    .map((name) => {
      const [mode, id] = name.split(" ");
      return { name, id, rer: mode === "RER" };
    })
    .sort(
      (a, b) =>
        Number(a.rer) - Number(b.rer) ||
        a.id.localeCompare(b.id, "en", { numeric: true }),
    );
  return (
    <ul role="list" className="flex flex-wrap justify-end gap-1">
      {lines.map(({ name, id, rer }) => (
        <li
          key={name}
          style={
            {
              "--line": LINE_COLORS[name]?.background,
              "--sign": LINE_COLORS[name]?.text,
            } as React.CSSProperties
          }
          className={cn(
            "flex size-6 items-center justify-center bg-(--line,var(--muted)) text-sm font-semibold tracking-tight text-(--sign,var(--foreground)) tabular-nums",
            rer ? "rounded-sm" : "rounded-full",
          )}
        >
          <span className="sr-only">{rer ? "RER " : "Métro "}</span>
          {id.replace("bis", "b")}
        </li>
      ))}
    </ul>
  );
}
