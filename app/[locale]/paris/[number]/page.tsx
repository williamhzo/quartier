import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { formatArrondissement, ordinalLabel } from "@/lib/arrondissements";
import { localeAlternates, localizeUrl, xDefaultUrl } from "@/lib/i18n-url";

const VALID_NUMBERS = Array.from({ length: 20 }, (_, i) => String(i + 1));

type Props = {
  params: Promise<{ locale: string; number: string }>;
};

export function generateStaticParams() {
  return VALID_NUMBERS.map((number) => ({ number }));
}

export async function generateMetadata({ params }: Props) {
  const { locale, number } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  const ordinal = ordinalLabel(Number(number), locale);
  const title = t("detailTitle", { ordinal });
  const description = t("detailDescription", { ordinal });
  const ogImage = `/api/og/${number}`;
  const pathname = `/paris/${number}`;
  const languages = localeAlternates(pathname);
  languages["x-default"] = xDefaultUrl(pathname);
  const canonicalUrl = localizeUrl(pathname, locale);

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    openGraph: {
      title: `${title} - Quartier`,
      description,
      url: canonicalUrl,
      locale: locale === "fr" ? "fr_FR" : "en_US",
      siteName: "Quartier",
      images: [{ url: ogImage, width: 1200, height: 630, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: `${title} - Quartier`,
      description,
      images: [ogImage],
    },
  };
}

/** The layout draws the profile. The page owns its metadata and breadcrumb. */
export default async function DetailPage({ params }: Props) {
  const { locale, number } = await params;
  if (!VALID_NUMBERS.includes(number)) {
    notFound();
  }
  setRequestLocale(locale);

  const label = formatArrondissement(Number(number), locale);
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Quartier",
        item: localizeUrl("/", locale),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: label,
        item: localizeUrl(`/paris/${number}`, locale),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
