import { setRequestLocale, getTranslations } from "next-intl/server";
import { localeAlternates, localizeUrl, xDefaultUrl } from "@/lib/i18n-url";
import { Leaderboard } from "@/components/leaderboard/leaderboard";
import { loadArrondissements } from "@/lib/data";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "leaderboard" });
  const mt = await getTranslations({ locale, namespace: "metadata" });
  const description = mt("leaderboardDescription");
  const pathname = "/leaderboard";
  const languages = localeAlternates(pathname);
  languages["x-default"] = xDefaultUrl(pathname);
  const canonicalUrl = localizeUrl(pathname, locale);

  return {
    title: mt("leaderboardTitle"),
    description,
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    openGraph: {
      title: `${t("title")} - Quartier`,
      description,
      url: canonicalUrl,
      locale: locale === "fr" ? "fr_FR" : "en_US",
      siteName: "Quartier",
      images: [{ url: "/api/og", width: 1200, height: 630, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: `${t("title")} - Quartier`,
      description,
      images: ["/api/og"],
    },
  };
}

export default async function LeaderboardPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "leaderboard" });
  const data = await loadArrondissements();

  return (
    <>
      <h1 className="sr-only">{t("title")}</h1>
      <Leaderboard data={data} />
    </>
  );
}
