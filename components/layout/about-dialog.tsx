"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Info, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ExternalLink } from "./external-link";

const REPO_URL = "https://github.com/williamhzo/quartier";
const X_URL = "https://x.com/williamhzo";

// The nav is on every page, so the sum and its data wait until they're wanted.
const loadSum = () => import("./about-sum");
const AboutSum = dynamic(loadSum, {
  loading: () => <div className="h-128 sm:h-109" />,
});

export function AboutDialog({ className }: { className?: string }) {
  const t = useTranslations("about");
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const content = useRef<HTMLDivElement>(null);

  return (
    <Dialog>
      <DialogTrigger
        onPointerEnter={loadSum}
        onFocus={loadSum}
        className={className}
      >
        {/* The word doesn't fit beside the French links on the narrowest phones. */}
        <Info aria-hidden="true" className="size-4 min-[375px]:hidden" />
        <span className="max-[375px]:sr-only">{tNav("about")}</span>
      </DialogTrigger>
      <DialogContent
        ref={content}
        showCloseButton={false}
        // Start at the top of the text, not on the first link in it.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          content.current?.focus();
        }}
        // The home page also listens for Escape, to clear its selection.
        onEscapeKeyDown={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 shadow-2xl duration-200 ease-out motion-reduce:animate-none sm:max-w-xl lg:max-w-4xl"
      >
        <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] overflow-y-auto overscroll-contain lg:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="flex flex-col gap-3 p-5 sm:p-6">
            <DialogTitle className="pr-10 text-base leading-6 font-semibold lg:pr-0">
              {t("title")}
            </DialogTitle>
            <DialogDescription className="text-base text-pretty sm:text-sm">
              {t("opinions")}{" "}
              <span className="text-foreground">{t("data")}</span>
            </DialogDescription>
            <Details className="flex-1 max-lg:hidden" />
          </div>
          <div className="border-foreground/10 p-5 max-lg:border-t sm:p-6 lg:border-l">
            <AboutSum />
          </div>
          <Details className="border-foreground/10 border-t p-5 sm:p-6 lg:hidden" />
        </div>
        <DialogClose className="text-muted-foreground hover:text-foreground hover:bg-foreground/5 bg-background focus-visible:outline-primary absolute top-3 right-3 cursor-pointer rounded-md p-2 focus-visible:outline-2">
          <X aria-hidden="true" className="size-4" />
          <span className="sr-only">{tCommon("close")}</span>
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 size-12 -translate-1/2 pointer-fine:hidden"
          />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

/** Beside the sum on wide screens, after it on small ones. */
function Details({ className }: { className?: string }) {
  const t = useTranslations("about");
  return (
    <div
      className={cn(
        "text-muted-foreground flex flex-col gap-3 text-base text-pretty sm:text-sm",
        className,
      )}
    >
      <p className="lg:mt-auto lg:pt-6">
        {t("openSource")}{" "}
        <ExternalLink href={REPO_URL} className="text-foreground">
          GitHub
        </ExternalLink>
        .
      </p>
      <p>
        <ExternalLink href={X_URL} className="text-foreground">
          {t("author")}
        </ExternalLink>
      </p>
    </div>
  );
}
