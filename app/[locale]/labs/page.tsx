import { notFound } from "next/navigation";

import { FoundationPlaceholder } from "@/components/content/foundation-placeholder";
import { isLocale, type Locale } from "@/lib/i18n";

export default async function LabsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <FoundationPlaceholder kind="labs" locale={locale as Locale} />;
}
