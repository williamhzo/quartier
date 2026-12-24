"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { officialName } from "@/components/explore/paris-plate";
import { useFlip } from "@/components/explore/use-explore";
import { rankColor } from "@/components/map/map-colors";
import { ordinalLabel } from "@/lib/arrondissements";
import { cn } from "@/lib/utils";
import type { Board } from "./use-board";

/** The twenty places in the chosen order. Each row opens its profile. */
export function PlaceList({
  board,
  active,
  onActive,
  compact,
  className,
}: {
  board: Board;
  active: number | null;
  onActive?: (n: number | null) => void;
  /** Rows as tall as the ladders beside them, without figures. */
  compact?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("leaderboard");
  const register = useFlip(board.ordered.map((r) => r.number).join());
  return (
    <ol role="list" aria-label={t("title")} className={className}>
      {board.ordered.map(({ number, rank }) => (
        <li
          key={number}
          ref={register(number)}
          style={{ "--color": rankColor(rank) } as React.CSSProperties}
          className="bg-background relative"
        >
          <Link
            href={`/paris/${number}`}
            onPointerEnter={(e) =>
              e.pointerType === "mouse" && onActive?.(number)
            }
            onFocus={(e) =>
              e.currentTarget.matches(":focus-visible") && onActive?.(number)
            }
            onBlur={() => onActive?.(null)}
            className={cn(
              "focus-visible:outline-primary -mx-2 grid items-center gap-x-2 rounded-md px-2 focus-visible:outline-2 focus-visible:-outline-offset-2",
              compact
                ? "h-7 grid-cols-[1.25rem_2.25rem_minmax(0,1fr)] text-sm"
                : "grid-cols-[1.5rem_0.75rem_2.5rem_minmax(0,1fr)_auto] py-2.5 text-base sm:py-1.5 sm:text-sm lg:py-1.25",
              active === number ? "bg-foreground/5" : "hover:bg-foreground/5",
            )}
          >
            <span className="text-muted-foreground font-mono tabular-nums">
              {rank}
            </span>
            {!compact && (
              <span
                aria-hidden="true"
                className="size-3 rounded-[3px] bg-(--color)"
              />
            )}
            <span className="font-semibold tabular-nums">
              {ordinalLabel(number, locale)}
            </span>
            <span className="text-muted-foreground truncate">
              {officialName(number)}
            </span>
            {!compact && (
              <span className="text-right font-mono tabular-nums">
                {board.factOf(number, board.lens)}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ol>
  );
}
