"use client";

import {
  Activity,
  ArrowRight,
  CircleHelp,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Send,
  Settings2,
  StepForward,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  createDefaultTopology,
  createNetworkSimulation,
  type EngineError,
  type NetworkSimulation,
  type RuntimeSnapshot,
  type SimulationEvent,
  type TopologyInput,
} from "@netlab/network-engine";

import {
  DeviceInspector,
  draftsFromSnapshot,
  type PcDraft,
  type PcDraftField,
} from "@/components/simulator/device-inspector";
import { EventInspector } from "@/components/simulator/event-inspector";
import { EventTimeline } from "@/components/simulator/event-timeline";
import {
  deviceLabel,
  eventToneClasses,
  getEventPresentation,
  isRuntimePc,
} from "@/components/simulator/simulator-model";
import { SimulatorTopology } from "@/components/simulator/simulator-topology";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Container } from "@/components/ui/container";

interface SimulatorInstance {
  readonly simulation?: NetworkSimulation;
  readonly error?: EngineError;
}

type Feedback = {
  readonly tone: "success" | "info" | "error";
  readonly title: string;
  readonly message: string;
  readonly code?: string;
};

type PingSource = string;

export interface NetworkSimulatorProps {
  readonly initialTopology?: TopologyInput;
  readonly embedded?: boolean;
  readonly eyebrow?: string;
  readonly title?: string;
  readonly description?: string;
  readonly onRuntimeChange?: (
    snapshot: RuntimeSnapshot,
    events: readonly SimulationEvent[],
  ) => void;
}

function createInstance(topology: TopologyInput): SimulatorInstance {
  const result = createNetworkSimulation(topology);
  return result.ok ? { simulation: result.value } : { error: result.error };
}

export function NetworkSimulator({
  initialTopology = createDefaultTopology(),
  embedded = false,
  eyebrow = "Milestone 4 · interactive simulator",
  title = "See the first ping unfold.",
  description = "Configure two PCs, send a real engine-backed ping, and inspect every causal step from ARP broadcast to ICMP reply. The canvas presents the engine; it does not simulate a second network.",
  onRuntimeChange,
}: NetworkSimulatorProps = {}) {
  const [instance] = useState<SimulatorInstance>(() => createInstance(initialTopology));

  if (!instance.simulation) {
    return (
      <main className="py-16 sm:py-24">
        <Container>
          <Card className="border-danger/30 bg-danger/[0.06]">
            <CardHeader>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-danger">
                Engine unavailable
              </p>
              <h1 className="text-2xl font-semibold text-foreground">
                The simulator could not start
              </h1>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted">
                {instance.error?.message ??
                  "The deterministic engine returned no simulation instance."}
              </p>
              {instance.error?.code ? (
                <p className="mt-3 font-mono text-xs text-danger">{instance.error.code}</p>
              ) : null}
            </CardContent>
          </Card>
        </Container>
      </main>
    );
  }

  return (
    <SimulatorWorkspace
      description={description}
      embedded={embedded}
      eyebrow={eyebrow}
      onRuntimeChange={onRuntimeChange}
      simulation={instance.simulation}
      title={title}
    />
  );
}

function SimulatorWorkspace({
  simulation,
  embedded,
  eyebrow,
  title,
  description,
  onRuntimeChange,
}: {
  readonly simulation: NetworkSimulation;
  readonly embedded: boolean;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly onRuntimeChange?: (
    snapshot: RuntimeSnapshot,
    events: readonly SimulationEvent[],
  ) => void;
}) {
  const [snapshot, setSnapshot] = useState<RuntimeSnapshot>(() => simulation.snapshot());
  const [events, setEvents] = useState<readonly SimulationEvent[]>(() => simulation.trace().events);
  const [selectedDeviceId, setSelectedDeviceId] = useState("pc-a");
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>();
  const [drafts, setDrafts] = useState<Readonly<Record<string, PcDraft>>>(() =>
    draftsFromSnapshot(simulation.snapshot()),
  );
  const [pingSource, setPingSource] = useState<PingSource>("pc-a");
  const [technical, setTechnical] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | undefined>();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playingRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const pausePlayback = useCallback(() => {
    playingRef.current = false;
    clearTimer();
    setIsPlaying(false);
  }, [clearTimer]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(
    () => () => {
      playingRef.current = false;
      clearTimer();
    },
    [clearTimer],
  );

  const syncRuntime = useCallback(
    (selectLatest = false) => {
      const nextSnapshot = simulation.snapshot();
      const nextEvents = simulation.trace().events;
      setSnapshot(nextSnapshot);
      setEvents(nextEvents);
      onRuntimeChange?.(nextSnapshot, nextEvents);
      if (selectLatest) {
        const latest = nextEvents.at(-1);
        if (latest) {
          setSelectedEventId(latest.id);
        }
      }
      return { nextSnapshot, nextEvents };
    },
    [onRuntimeChange, simulation],
  );

  const finishPlaybackIfIdle = useCallback(
    (nextSnapshot: RuntimeSnapshot) => {
      if (nextSnapshot.pendingWork === 0 && nextSnapshot.outcome !== "running") {
        playingRef.current = false;
        clearTimer();
        setIsPlaying(false);
        return true;
      }
      return false;
    },
    [clearTimer],
  );

  const tickRef = useRef<() => void>(() => undefined);

  const tick = useCallback(() => {
    if (!playingRef.current) {
      return;
    }

    const result = simulation.step();
    const { nextSnapshot } = syncRuntime(true);
    if (!result.ok) {
      playingRef.current = false;
      clearTimer();
      setIsPlaying(false);
      setFeedback({
        tone: "error",
        title: "Engine step failed",
        message: result.error.message,
        code: result.error.code,
      });
      return;
    }
    if (finishPlaybackIfIdle(nextSnapshot)) {
      return;
    }
    timerRef.current = setTimeout(() => tickRef.current(), reducedMotion ? 70 : 430);
  }, [clearTimer, finishPlaybackIfIdle, reducedMotion, simulation, syncRuntime]);

  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const startPlayback = useCallback(() => {
    const current = simulation.snapshot();
    if (current.pendingWork === 0 && current.outcome !== "running") {
      setFeedback({
        tone: "info",
        title: "Nothing is queued",
        message: "Send a ping or apply a valid PC configuration before running the engine.",
      });
      return;
    }
    clearTimer();
    playingRef.current = true;
    setIsPlaying(true);
    timerRef.current = setTimeout(tick, reducedMotion ? 20 : 220);
  }, [clearTimer, reducedMotion, simulation, tick]);

  const handleStep = useCallback(() => {
    pausePlayback();
    const result = simulation.step();
    const { nextSnapshot } = syncRuntime(true);
    if (!result.ok) {
      setFeedback({
        tone: "error",
        title: "Engine step failed",
        message: result.error.message,
        code: result.error.code,
      });
      return;
    }
    if (nextSnapshot.pendingWork === 0 && nextSnapshot.outcome === "completed") {
      setFeedback({
        tone: "success",
        title: "Simulation completed",
        message: "There is no more scheduled work for this experiment.",
      });
    } else if (result.value) {
      const presentation = getEventPresentation(result.value);
      setFeedback({
        tone: "info",
        title: "One engine event processed",
        message: presentation.beginner,
      });
    }
  }, [pausePlayback, simulation, syncRuntime]);

  const handleReset = useCallback(() => {
    pausePlayback();
    simulation.reset();
    const nextSnapshot = simulation.snapshot();
    const nextEvents = simulation.trace().events;
    setSnapshot(nextSnapshot);
    setEvents(nextEvents);
    setDrafts(draftsFromSnapshot(nextSnapshot));
    onRuntimeChange?.(nextSnapshot, nextEvents);
    setSelectedEventId(undefined);
    setSelectedDeviceId("pc-a");
    setPingSource("pc-a");
    setFeedback({
      tone: "info",
      title: "Experiment reset",
      message:
        "The topology, switch table, ARP caches, and event trace are back to their initial state.",
    });
  }, [onRuntimeChange, pausePlayback, simulation]);

  const handleDraftChange = useCallback((pcId: string, field: PcDraftField, value: string) => {
    setDrafts((current) => {
      const previous = current[pcId];
      if (!previous) {
        return current;
      }
      const next: PcDraft =
        field === "adminState"
          ? { ...previous, adminState: value === "down" ? "down" : "up" }
          : { ...previous, [field]: value };
      return { ...current, [pcId]: next };
    });
  }, []);

  const handleConfigure = useCallback(
    (pcId: string) => {
      pausePlayback();
      const draft = drafts[pcId];
      if (!draft) {
        return;
      }
      const result = simulation.dispatch({
        type: "configure_pc",
        pc: pcId,
        patch: {
          ipv4: draft.ipv4,
          subnetMask: draft.subnetMask,
          adminState: draft.adminState,
        },
      });
      if (!result.ok) {
        setFeedback({
          tone: "error",
          title: "Configuration rejected",
          message: result.error.message,
          code: result.error.code,
        });
        syncRuntime(true);
        return;
      }
      const { nextSnapshot } = syncRuntime(true);
      setFeedback({
        tone: "success",
        title: `${deviceLabel(pcId)} configuration accepted`,
        message:
          "The engine validated the change and cleared learned MAC/ARP state so the next experiment reflects the new configuration.",
      });
      setDrafts((current) => ({ ...current, ...draftsFromSnapshot(nextSnapshot) }));
    },
    [drafts, pausePlayback, simulation, syncRuntime],
  );

  const pcDevices = useMemo(
    () =>
      snapshot.topology.devices
        .filter(isRuntimePc)
        .sort((left, right) => left.id.localeCompare(right.id)),
    [snapshot.topology.devices],
  );

  const destinationPc = pcDevices.find((pc) => pc.id !== pingSource) ?? pcDevices[1];
  const selectedEvent = selectedEventId
    ? events.find((event) => event.id === selectedEventId)
    : undefined;
  const activeEvent = isPlaying ? events.at(-1) : undefined;
  const outcomeLabel = {
    idle: "Ready",
    running: "Running",
    completed: "Completed",
    stopped: "Paused",
    limit_exceeded: "Limited",
    error: "Error",
  }[snapshot.outcome];

  const handleSendPing = () => {
    pausePlayback();
    if (!destinationPc) {
      setFeedback({
        tone: "error",
        title: "No destination PC",
        message: "The validated topology does not contain a second PC.",
      });
      return;
    }
    const result = simulation.dispatch({
      type: "send_ping",
      source: pingSource,
      destination: destinationPc.ipv4,
    });
    if (!result.ok) {
      setFeedback({
        tone: "error",
        title: "Ping rejected",
        message: result.error.message,
        code: result.error.code,
      });
      syncRuntime(true);
      return;
    }
    syncRuntime(true);
    setFeedback({
      tone: "success",
      title: "Ping accepted",
      message: `${deviceLabel(pingSource)} will use the engine's current IPv4 and ARP state to reach ${destinationPc.ipv4}.`,
    });
    startPlayback();
  };

  const Root = embedded ? "section" : "main";

  return (
    <Root className={embedded ? "space-y-6" : "min-h-screen py-10 sm:py-14"}>
      <Container>
        <header className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{eyebrow}</Badge>
            <Badge className="border-primary/25 bg-primary/[0.08] text-primary">
              Local deterministic engine
            </Badge>
          </div>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-foreground sm:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-muted sm:text-lg">{description}</p>
        </header>

        <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.75fr)]">
          <div className="space-y-6">
            <Card className="border-border/80 bg-card/85">
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/[0.08] text-primary">
                      <Activity aria-hidden="true" className="size-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                        Topology canvas
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Two PCs · one Ethernet switch · one local broadcast domain
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span className="font-mono">t={snapshot.virtualTime}</span>
                    <span aria-hidden="true">·</span>
                    <span>{outcomeLabel}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-3 sm:p-4">
                <SimulatorTopology
                  activeEvent={activeEvent}
                  onSelect={setSelectedDeviceId}
                  reducedMotion={reducedMotion}
                  selectedDeviceId={selectedDeviceId}
                  snapshot={snapshot}
                />
              </CardContent>
            </Card>

            <Card className="border-border/80 bg-card/85">
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl border border-accent/25 bg-accent/[0.08] text-accent">
                      <Settings2 aria-hidden="true" className="size-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                        Simulation controls
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Commands are validated by the engine before mutation
                      </p>
                    </div>
                  </div>
                  <button
                    aria-pressed={technical}
                    className="rounded-full border border-border-strong bg-surface px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted transition-colors hover:bg-surface-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                    onClick={() => setTechnical((current) => !current)}
                    type="button"
                  >
                    {technical ? "Technical details" : "Beginner explanations"}
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 p-5">
                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
                  <label className="grid gap-1.5 text-xs font-semibold text-muted">
                    <span>Ping source</span>
                    <select
                      className="min-h-10 rounded-xl border border-border-strong bg-background/70 px-3 text-sm font-normal text-foreground outline-none focus:border-primary"
                      onChange={(event) => setPingSource(event.target.value)}
                      value={pingSource}
                    >
                      {pcDevices.map((pc) => (
                        <option key={pc.id} value={pc.id}>
                          {deviceLabel(pc.id)} · {pc.ipv4}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="min-h-10 rounded-xl border border-border bg-background/25 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      Destination
                    </p>
                    <p className="mt-1 font-mono text-xs text-foreground">
                      {destinationPc
                        ? `${deviceLabel(destinationPc.id)} · ${destinationPc.ipv4}`
                        : "Unavailable"}
                    </p>
                  </div>
                  <Button className="min-h-10" onClick={handleSendPing} variant="accent">
                    <Send aria-hidden="true" className="size-4" />
                    Send ping
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
                  <Button disabled={isPlaying} onClick={handleStep} variant="secondary">
                    <StepForward aria-hidden="true" className="size-4" />
                    Step
                  </Button>
                  <Button disabled={isPlaying} onClick={startPlayback} variant="primary">
                    <Play aria-hidden="true" className="size-4" />
                    Run / continue
                  </Button>
                  <Button disabled={!isPlaying} onClick={pausePlayback} variant="secondary">
                    <Pause aria-hidden="true" className="size-4" />
                    Pause
                  </Button>
                  <Button onClick={handleReset} variant="ghost">
                    <RotateCcw aria-hidden="true" className="size-4" />
                    Reset
                  </Button>
                  <span className="ml-auto inline-flex items-center gap-2 text-xs text-muted">
                    <Gauge aria-hidden="true" className="size-4 text-primary" />
                    {snapshot.pendingWork} queued engine step{snapshot.pendingWork === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface/60 px-4 py-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-2">
                    <Zap aria-hidden="true" className="size-4 text-accent" />
                    Frame motion follows the selected engine event.
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      checked={reducedMotion}
                      className="size-4 accent-primary"
                      onChange={(event) => setReducedMotion(event.target.checked)}
                      type="checkbox"
                    />
                    Reduced motion
                  </label>
                </div>

                {feedback ? (
                  <div
                    aria-live="polite"
                    className={`flex items-start gap-3 rounded-2xl border p-4 ${eventToneClasses(feedback.tone === "error" ? "danger" : feedback.tone)}`}
                  >
                    <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{feedback.title}</p>
                      <p className="mt-1 text-xs leading-5 opacity-90">{feedback.message}</p>
                      {feedback.code ? (
                        <p className="mt-2 font-mono text-[11px] opacity-80">{feedback.code}</p>
                      ) : null}
                    </div>
                    <button
                      className="text-xs font-semibold underline underline-offset-2"
                      onClick={() => setFeedback(undefined)}
                      type="button"
                    >
                      Clear
                    </button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>

          <DeviceInspector
            drafts={drafts}
            onConfigure={handleConfigure}
            onDraftChange={handleDraftChange}
            selectedDeviceId={selectedDeviceId}
            snapshot={snapshot}
          />
        </div>

        <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <EventTimeline
            events={events}
            onSelect={(event) => setSelectedEventId(event.id)}
            selectedEventId={selectedEventId}
            technical={technical}
          />
          <EventInspector event={selectedEvent} snapshot={snapshot} technical={technical} />
        </section>

        <section className="mt-6 grid gap-4 border-t border-border/70 pt-6 text-xs leading-6 text-muted sm:grid-cols-3">
          <div className="flex gap-3">
            <span className="font-mono text-primary">01</span>
            <p>
              <strong className="text-foreground">First ping:</strong> empty ARP state causes a
              broadcast request before ICMP.
            </p>
          </div>
          <div className="flex gap-3">
            <span className="font-mono text-primary">02</span>
            <p>
              <strong className="text-foreground">Second ping:</strong> a valid cache entry produces
              an `arp.cache_hit` and skips ARP.
            </p>
          </div>
          <div className="flex gap-3">
            <span className="font-mono text-primary">03</span>
            <p>
              <strong className="text-foreground">Bounded:</strong> the engine&apos;s limits stop
              excessive work safely and visibly.
            </p>
          </div>
        </section>

        <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
          <ArrowRight aria-hidden="true" className="size-3.5 text-primary" />
          This interface is presentation only. Ethernet, MAC learning, ARP, IPv4, and ICMP behavior
          comes from the framework-independent engine.
        </p>
      </Container>
    </Root>
  );
}
