import { setRequestLocale } from "next-intl/server";
import { Profile } from "@/components/profile/profile";
import { loadArrondissements } from "@/lib/data";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function ParisLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <Profile arrondissements={await loadArrondissements()} />
      {children}
    </>
  );
}
