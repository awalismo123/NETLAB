import Link from "next/link";

import { Container } from "@/components/ui/container";
import type { Locale } from "@/lib/i18n";

export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="border-t border-border/80 bg-black/10">
      <Container className="flex flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold tracking-[0.14em] text-foreground">NETLAB</p>
          <p className="mt-1">Networking education built around visible behavior.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link className="hover:text-foreground" href={`/${locale}/paths/`}>
            Learning paths
          </Link>
          <Link className="hover:text-foreground" href={`/${locale}/labs/`}>
            Labs
          </Link>
          <span aria-label="Current language">English · /{locale}/</span>
        </div>
      </Container>
    </footer>
  );
}
