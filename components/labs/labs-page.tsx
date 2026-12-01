import Link from "next/link";
import { ArrowRight, CheckCircle2, FlaskConical, Network, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import type { Locale } from "@/lib/i18n";

const simulatorFacts = [
  "Fixed topology: PC A → Ethernet switch → PC B",
  "Real ARP, MAC learning, IPv4, and ICMP engine events",
  "Step, run, pause, reset, and read-only state inspection",
];

export function LabsPage({ locale }: { readonly locale: Locale }) {
  return (
    <main className="py-12 sm:py-20">
      <Container>
        <div className="max-w-4xl">
          <Badge>
            <FlaskConical aria-hidden="true" className="mr-2 size-3.5" />
            Labs · Milestone 4
          </Badge>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
            Make the first ping visible.
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-muted">
            The first interactive lab is now available. Configure the two endpoints, send a ping,
            and inspect the actual deterministic event trace instead of watching a scripted
            animation.
          </p>
        </div>

        <Card className="mt-12 overflow-hidden border-primary/25 bg-primary/[0.05]">
          <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="p-6 sm:p-10">
              <div className="flex items-center gap-3 text-primary">
                <Network aria-hidden="true" className="size-5" />
                <span className="text-xs font-bold uppercase tracking-[0.18em]">
                  Live engine interface
                </span>
              </div>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Two PCs through one Ethernet switch
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
                Start with an empty MAC table and ARP cache. The first ping performs address
                resolution; a second ping can reuse the cached mapping. Every displayed step comes
                from the framework-independent network engine.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  className={buttonVariants({ size: "lg" })}
                  href={`/${locale}/labs/network-simulator/`}
                >
                  Open simulator <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  className={buttonVariants({ variant: "secondary", size: "lg" })}
                  href={`/${locale}/lessons/how-do-two-computers-communicate/`}
                >
                  Read the lesson
                </Link>
              </div>
            </div>
            <div className="border-t border-border/70 bg-background/25 p-6 sm:p-10 lg:border-l lg:border-t-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                What you can inspect
              </p>
              <ul className="mt-5 grid gap-4">
                {simulatorFacts.map((fact) => (
                  <li className="flex items-start gap-3 text-sm leading-6 text-muted" key={fact}>
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-primary"
                    />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7 rounded-2xl border border-accent/25 bg-accent/[0.06] p-4">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent">
                  <ShieldAlert aria-hidden="true" className="size-4" />
                  Deliberate limits
                </p>
                <p className="mt-2 text-xs leading-5 text-muted">
                  Routers, VLANs, persistence, authentication, and real network access are not part
                  of this bounded experiment.
                </p>
              </div>
            </div>
          </div>
        </Card>
      </Container>
    </main>
  );
}
