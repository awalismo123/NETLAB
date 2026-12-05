import Link from "next/link";
import { ArrowRight, BookOpenCheck, FlaskConical, RotateCcw, Wrench } from "lucide-react";

import type { FinalAssessmentQuestionData } from "@/content/lessons/en/how-two-computers-communicate";

import { FinalAssessment } from "@/components/lesson/final-assessment";
import { NetworkSimulator } from "@/components/simulator/network-simulator";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import type { Locale } from "@/lib/i18n";

export function LessonJourney({
  locale,
  finalAssessment,
}: {
  readonly locale: Locale;
  readonly finalAssessment: readonly FinalAssessmentQuestionData[];
}) {
  return (
    <>
      <section
        aria-labelledby="experiment-heading"
        className="mt-16 scroll-mt-28 border-t border-border/80 pt-14"
        id="experiment"
      >
        <div className="max-w-3xl">
          <Badge>
            <FlaskConical aria-hidden="true" className="mr-2 size-3.5" />
            Interactive experiment
          </Badge>
          <h2
            className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            id="experiment-heading"
          >
            Watch one first ping, then run it yourself
          </h2>
          <p className="mt-4 text-base leading-8 text-muted">
            Before you troubleshoot, make a prediction: the first local ping should need ARP, the
            switch should learn source MAC addresses, and the ICMP Echo Request should come before
            the Echo Reply. Step through the existing simulator and compare your prediction with the
            engine&apos;s chronological trace.
          </p>
        </div>

        <ol className="mt-7 grid gap-4 md:grid-cols-3">
          <li className="rounded-2xl border border-border bg-surface/60 p-4 text-sm leading-6 text-muted">
            <span className="font-mono text-primary">01</span>
            <p className="mt-2 font-semibold text-foreground">Start with empty state</p>
            <p className="mt-1">Inspect the empty ARP cache and switch MAC table before sending.</p>
          </li>
          <li className="rounded-2xl border border-border bg-surface/60 p-4 text-sm leading-6 text-muted">
            <span className="font-mono text-primary">02</span>
            <p className="mt-2 font-semibold text-foreground">Observe cause and effect</p>
            <p className="mt-1">
              Use Step or Run and keep the event order visible instead of guessing.
            </p>
          </li>
          <li className="rounded-2xl border border-border bg-surface/60 p-4 text-sm leading-6 text-muted">
            <span className="font-mono text-primary">03</span>
            <p className="mt-2 font-semibold text-foreground">Repeat the ping</p>
            <p className="mt-1">
              The second local ping can use the ARP cache rather than asking again.
            </p>
          </li>
        </ol>

        <div className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-card/70">
          <NetworkSimulator
            description="This is the same deterministic two-PC/switch engine used by the standalone simulator. Try Step, Run, Pause, Reset, and the read-only inspectors while keeping the event order in view."
            embedded
            eyebrow="Lesson experiment · existing simulator"
            title="Run the first ping"
          />
        </div>
      </section>

      <section
        aria-labelledby="lab-heading"
        className="mt-16 scroll-mt-28 border-t border-border/80 pt-14"
        id="lab"
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.7fr)] lg:items-stretch">
          <Card className="border-accent/25 bg-accent/[0.05]">
            <CardHeader>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-accent">
                <Wrench aria-hidden="true" className="size-4" />
                Practical lab and troubleshooting
              </p>
              <h2
                className="mt-2 text-3xl font-semibold tracking-tight text-foreground"
                id="lab-heading"
              >
                Repair a real configuration fault
              </h2>
            </CardHeader>
            <CardContent>
              <p className="text-base leading-8 text-muted">
                The links are correct, but PC B starts on the wrong IPv4 network. Inspect both PCs,
                observe the no-gateway failure, repair the address, and run the ping again. The lab
                determines completion from the actual engine snapshot and trace; it never grants a
                pass because an animation finished.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  className={buttonVariants({ variant: "accent", size: "lg" })}
                  href={`/${locale}/labs/two-pc-switch-troubleshooting/`}
                >
                  Start the troubleshooting lab <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  className={buttonVariants({ variant: "secondary", size: "lg" })}
                  href={`/${locale}/labs/network-simulator/`}
                >
                  Open free experiment
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface/60">
            <CardHeader>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Evidence to use
              </p>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-3 text-sm leading-6 text-muted">
                <li>IPv4 address and subnet mask on each PC</li>
                <li>The `ipv4.no_gateway` event when the destination looks remote</li>
                <li>ARP request/reply and the switch&apos;s learned MAC entries after repair</li>
                <li>ICMP completion as the final success evidence</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      <section
        aria-labelledby="assessment-heading"
        className="mt-16 scroll-mt-28 border-t border-border/80 pt-14"
        id="assessment"
      >
        <div className="max-w-3xl">
          <Badge>
            <BookOpenCheck aria-hidden="true" className="mr-2 size-3.5" />
            Check your reasoning
          </Badge>
          <h2
            className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            id="assessment-heading"
          >
            Can you predict the next layer?
          </h2>
          <p className="mt-4 text-base leading-8 text-muted">
            The section checks asked about individual ideas. This checkpoint asks you to connect
            IPv4 local delivery, ARP, Ethernet switching, and ICMP before you repeat the lab.
          </p>
        </div>
        <FinalAssessment questions={finalAssessment} />
      </section>

      <section
        aria-labelledby="completion-heading"
        className="mt-16 scroll-mt-28 border-t border-border/80 pt-14"
        id="completion"
      >
        <Card className="border-primary/25 bg-primary/[0.05]">
          <CardHeader>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Completion summary
            </p>
            <h2
              className="mt-2 text-3xl font-semibold tracking-tight text-foreground"
              id="completion-heading"
            >
              You now have a repeatable way to explain the first ping
            </h2>
          </CardHeader>
          <CardContent>
            <div className="grid gap-5 text-sm leading-7 text-muted md:grid-cols-2">
              <p>
                Start with the IPv4 decision: are the endpoints in the same local network? For a
                local destination, ARP can discover the destination MAC when the cache is empty.
              </p>
              <p>
                Then follow the Ethernet frames. The switch learns source MAC addresses, looks up
                destinations, and forwards or floods only according to its actual table and ports.
              </p>
              <p>
                Finally, ICMP Echo Request and Echo Reply show that the lower layers delivered the
                exchange. A ping is evidence of this path, not proof that DNS, TCP, or a router
                works.
              </p>
              <p>
                If the result is a failure, return to the earliest layer with evidence. Reset the
                lab and practise the same diagnosis without relying on a memorized answer.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                  Recommended next step
                </p>
                <p className="mt-1 text-sm text-muted">
                  Practise the IPv4 repair once more, then use the simulator as a safe experiment
                  sandbox.
                </p>
              </div>
              <Link
                className={buttonVariants({ variant: "accent" })}
                href={`/${locale}/labs/two-pc-switch-troubleshooting/`}
              >
                Repeat the lab <RotateCcw aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      <Container className="mt-8 px-0 sm:px-0">
        <nav
          aria-label="Learning journey navigation"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
        >
          <Link className={buttonVariants({ variant: "secondary" })} href={`/${locale}/courses/`}>
            <ArrowRight aria-hidden="true" className="size-4 rotate-180" />
            Previous: course overview
          </Link>
          <Link
            className={buttonVariants({ variant: "accent" })}
            href={`/${locale}/labs/two-pc-switch-troubleshooting/`}
          >
            Next: troubleshooting lab <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </nav>
      </Container>
    </>
  );
}
