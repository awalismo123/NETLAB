import { notFound } from "next/navigation";

import { LabsPage } from "@/components/labs/labs-page";
import { isLocale, type Locale } from "@/lib/i18n";

export default async function LabsRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <LabsPage locale={locale as Locale} />;
}
