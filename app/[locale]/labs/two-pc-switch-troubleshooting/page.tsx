import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TroubleshootingLab } from "@/components/labs/troubleshooting-lab";
import { isLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Repair the First Ping",
  description:
    "Troubleshoot a two-PC Ethernet switch lab by inspecting IPv4 configuration, ARP, MAC learning, and ICMP events.",
};

export default async function TroubleshootingLabPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <TroubleshootingLab locale={locale} />;
}
