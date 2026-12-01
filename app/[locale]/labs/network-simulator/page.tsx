import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NetworkSimulator } from "@/components/simulator/network-simulator";
import { isLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Two-PC Network Simulator",
  description:
    "Run a deterministic first ping through two PCs and an Ethernet switch, then inspect ARP, MAC learning, and ICMP events.",
};

export default async function NetworkSimulatorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <NetworkSimulator />;
}
