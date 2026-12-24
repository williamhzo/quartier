import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function ExternalLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "decoration-foreground/25 hover:decoration-foreground focus-visible:outline-primary rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
    >
      {children}
      <span className="sr-only"> {t("newTab")}</span>
    </a>
  );
}
