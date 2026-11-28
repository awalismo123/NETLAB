import Link from "next/link";
import { Network } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { Locale } from "@/lib/i18n";

const navigation = [
  { label: "Courses", href: "courses" },
  { label: "Learning paths", href: "paths" },
  { label: "Labs", href: "labs" },
] as const;

export function SiteHeader({ locale }: { locale: Locale }) {
  return (
    <header className="relative z-20 border-b border-border/80 bg-background/80 backdrop-blur-xl">
      <Container className="flex min-h-20 flex-wrap items-center justify-between gap-4 py-3">
        <Link
          aria-label="NETLAB home"
          className="group flex items-center gap-3"
          href={`/${locale}/`}
        >
          <span className="flex size-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
            <Network aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-base font-bold tracking-[0.18em] text-foreground">
              NETLAB
            </span>
            <span className="block text-[0.68rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              See the network
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full items-center gap-1 border-t border-border/70 pt-3 sm:order-2 sm:w-auto sm:border-0 sm:pt-0"
        >
          {navigation.map((item) => (
            <Link
              className="rounded-full px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground sm:px-4"
              href={`/${locale}/${item.href}/`}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          className={buttonVariants({
            variant: "secondary",
            size: "sm",
            className: "order-2 sm:order-3",
          })}
          href={`/${locale}/courses/`}
        >
          Start learning
        </Link>
      </Container>
    </header>
  );
}
