"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  CircleHelp,
  Lightbulb,
  LockKeyhole,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import type { RuntimeSnapshot, SimulationEvent } from "@netlab/network-engine";

import {
  isTroubleshootingLabComplete,
  troubleshootingEvidence,
  troubleshootingProgress,
  twoPcSwitchTroubleshooting,
  type TroubleshootingLabProgress,
} from "@/content/labs/en/two-pc-switch-troubleshooting";
import { NetworkSimulator } from "@/components/simulator/network-simulator";
import { eventToneClasses } from "@/components/simulator/simulator-model";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import type { Locale } from "@/lib/i18n";

interface RuntimeEvidence {
  readonly snapshot: RuntimeSnapshot;
  readonly events: readonly SimulationEvent[];
}

const progressSteps: readonly {
  readonly id: TroubleshootingLabProgress;
  readonly label: string;
}[] = [
  { id: "investigate", label: "Investigate" },
  { id: "failure_observed", label: "Observe failure" },
  { id: "configuration_repaired", label: "Repair IPv4" },
  { id: "complete", label: "Verify ping" },
];

function progressIndex(progress: TroubleshootingLabProgress): number {
  return progressSteps.findIndex((step) => step.id === progress);
}

function progressLabel(progress: TroubleshootingLabProgress): string {
  if (progress === "failure_observed") {
    return "Failure observed";
  }
  if (progress === "configuration_repaired") {
    return "Configuration repaired";
  }
  if (progress === "complete") {
    return "Lab complete";
  }
  return "Investigation ready";
}

function EvidenceRow({ label, complete }: { readonly label: string; readonly complete: boolean }) {
  return (
    <li className="flex items-start gap-3 text-sm leading-6 text-muted">
      <span
        aria-hidden="true"
        className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border ${
          complete
            ? "border-primary/50 bg-primary/15 text-primary"
            : "border-border-strong text-muted-foreground"
        }`}
      >
        {complete ? (
          <Check className="size-3.5" />
        ) : (
          <span className="size-1.5 rounded-full bg-current" />
        )}
      </span>
      <span>{label}</span>
    </li>
  );
}

export function TroubleshootingLab({ locale }: { readonly locale: Locale }) {
  const [runtime, setRuntime] = useState<RuntimeEvidence>();
  const [revealedHints, setRevealedHints] = useState(0);
  const scenario = twoPcSwitchTroubleshooting;

  const handleRuntimeChange = useCallback(
    (snapshot: RuntimeSnapshot, events: readonly SimulationEvent[]) => {
      setRuntime({ snapshot, events });
    },
    [],
  );

  const progress = runtime
    ? troubleshootingProgress(runtime.snapshot, runtime.events, scenario)
    : "investigate";
  const evidence = useMemo(
    () =>
      runtime
        ? troubleshootingEvidence(runtime.snapshot, runtime.events, scenario)
        : {
            failureObserved: false,
            noGatewayObserved: false,
            arpObserved: false,
            switchLearningObserved: false,
            icmpSuccessObserved: false,
          },
    [runtime, scenario],
  );
  const completed = runtime
    ? isTroubleshootingLabComplete(runtime.snapshot, runtime.events, scenario)
    : false;
  const currentProgressIndex = progressIndex(progress);

  return (
    <main className="min-h-screen py-10 sm:py-14">
      <Container>
        <header className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{scenario.eyebrow}</Badge>
            <Badge className="border-accent/25 bg-accent/[0.08] text-accent">
              Local browser result
            </Badge>
          </div>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-foreground sm:text-6xl">
            {scenario.title}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-muted sm:text-lg">
            {scenario.description}
          </p>
        </header>

        <section aria-labelledby="lab-progress-heading" className="mt-8">
          <Card className="border-primary/20 bg-primary/[0.04]">
            <CardHeader className="border-b border-border/70 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                    Learning journey
                  </p>
                  <h2
                    className="mt-1 text-xl font-semibold text-foreground"
                    id="lab-progress-heading"
                  >
                    {progressLabel(progress)}
                  </h2>
                </div>
                <p className="text-xs text-muted">
                  Step {Math.max(currentProgressIndex + 1, 1)} of {progressSteps.length}
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-5">
              <ol className="grid gap-3 sm:grid-cols-4" aria-label="Troubleshooting lab progress">
                {progressSteps.map((step, index) => {
                  const isCurrent = index === currentProgressIndex;
                  const isDone = completed || index < currentProgressIndex;
                  return (
                    <li
                      className={`rounded-xl border px-3 py-3 text-xs ${
                        isCurrent
                          ? "border-primary/50 bg-primary/10 text-foreground"
                          : isDone
                            ? "border-primary/25 bg-primary/[0.05] text-primary"
                            : "border-border bg-background/20 text-muted"
                      }`}
                      key={step.id}
                    >
                      <span className="font-mono text-[10px] font-bold">0{index + 1}</span>
                      <span className="mt-1 block font-semibold">{step.label}</span>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        </section>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
            <Card className="border-accent/25 bg-accent/[0.05]">
              <CardHeader className="pb-3">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-accent">
                  <CircleAlert aria-hidden="true" className="size-4" />
                  Your task
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-foreground">{scenario.goal}</h2>
              </CardHeader>
              <CardContent>
                <ol className="grid gap-3 text-sm leading-6 text-muted">
                  <li className="flex gap-3">
                    <span className="font-mono text-primary">01</span>
                    <span>Inspect both PC configurations and the physical links.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono text-primary">02</span>
                    <span>
                      Send the first ping and read the failure event before changing anything.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono text-primary">03</span>
                    <span>
                      Repair the IPv4 setting, then run the ping again and inspect the successful
                      trace.
                    </span>
                  </li>
                </ol>
                <p className="mt-5 rounded-xl border border-border bg-background/25 px-3 py-3 text-xs leading-5 text-muted">
                  The links are intentionally correct. One PC begins with a faulty IPv4 address; the
                  inspector and engine timeline provide the evidence.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/80 bg-card/85">
              <CardHeader className="pb-3">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  <Lightbulb aria-hidden="true" className="size-4" />
                  Progressive hints
                </p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Reveal one hint at a time. The first hint points to the evidence; the last one
                  states the repair only after you have investigated.
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {scenario.hints.map((hint, index) => {
                  const visible = index < revealedHints;
                  const available = index === revealedHints;
                  return (
                    <div
                      className="rounded-xl border border-border bg-background/20 p-3"
                      key={hint.id}
                    >
                      {visible ? (
                        <>
                          <p className="text-xs font-bold uppercase tracking-[0.12em] text-accent">
                            Hint {index + 1} · {hint.label}
                          </p>
                          <p className="mt-2 text-sm leading-6 text-muted">{hint.text}</p>
                        </>
                      ) : (
                        <button
                          className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-muted-foreground"
                          disabled={!available}
                          onClick={() =>
                            setRevealedHints((current) => Math.max(current, index + 1))
                          }
                          type="button"
                        >
                          <span>Reveal hint {index + 1}</span>
                          <ArrowRight aria-hidden="true" className="size-4 text-primary" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <div className="rounded-2xl border border-border bg-surface/60 p-4 text-xs leading-5 text-muted">
              <p className="flex items-center gap-2 font-semibold text-foreground">
                <LockKeyhole aria-hidden="true" className="size-4 text-primary" />
                Educational local result
              </p>
              <p className="mt-2">
                This browser-only lab does not submit a score or claim an official assessment. The
                completion state is derived from the engine snapshot and chronological events in
                this tab.
              </p>
            </div>
          </aside>

          <div className="min-w-0">
            <NetworkSimulator
              description="Inspect the faulty configuration, send the ping, and use the engine evidence to repair the endpoint. Reset returns this lab to the original fault."
              embedded
              eyebrow="Engine-backed troubleshooting workspace"
              initialTopology={scenario.initialTopology}
              onRuntimeChange={handleRuntimeChange}
              title="Investigate the failed ping"
            />

            <Card className="mt-6 border-border/80 bg-card/85">
              <CardHeader className="border-b border-border/70 pb-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                  Evidence summary
                </p>
                <h2 className="mt-1 text-xl font-semibold text-foreground">
                  {completed ? "You repaired the path" : "What the engine has shown so far"}
                </h2>
              </CardHeader>
              <CardContent className="p-5">
                <ul className="grid gap-3 sm:grid-cols-2">
                  <EvidenceRow
                    label="A ping failure was observed"
                    complete={evidence.failureObserved}
                  />
                  <EvidenceRow
                    label="IPv4 explained the no-gateway failure"
                    complete={evidence.noGatewayObserved}
                  />
                  <EvidenceRow
                    label="The switch learned a source MAC"
                    complete={evidence.switchLearningObserved}
                  />
                  <EvidenceRow
                    label="ARP request and reply were observed"
                    complete={evidence.arpObserved}
                  />
                  <EvidenceRow
                    label="ICMP completed successfully"
                    complete={evidence.icmpSuccessObserved}
                  />
                </ul>

                {completed ? (
                  <div
                    aria-live="polite"
                    className={`mt-5 rounded-2xl border p-4 ${eventToneClasses("success")}`}
                    role="status"
                  >
                    <p className="text-sm font-semibold">
                      Lab complete · the engine reports a successful ping.
                    </p>
                    <p className="mt-2 text-xs leading-5 opacity-90">
                      PC B began outside PC A&apos;s `/24` network, so the engine classified the
                      destination as remote and had no gateway to use. You repaired PC B to{" "}
                      {scenario.correctAddress}/{24}; the successful trace then shows ARP resolving
                      the local MAC, the switch learning and forwarding frames, and ICMP completing.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl border border-border bg-background/20 p-4 text-sm leading-6 text-muted">
                    Completion requires both parts of the task: the expected IPv4 configuration and
                    a successful ICMP completion from the engine. A changed input or decorative
                    animation alone cannot complete the lab.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <nav
          aria-label="Lab navigation"
          className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
        >
          <Link
            className={buttonVariants({ variant: "secondary" })}
            href={`/${locale}/lessons/how-do-two-computers-communicate/`}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to lesson
          </Link>
          <Link className={buttonVariants({ variant: "ghost" })} href={`/${locale}/labs/`}>
            More labs <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </nav>

        <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
          <CircleHelp aria-hidden="true" className="size-3.5 text-primary" />
          If you reset, the initial faulty address returns so you can practice the investigation
          again.
        </p>
      </Container>
    </main>
  );
}
