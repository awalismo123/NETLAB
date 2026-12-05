"use client";

import { ChevronRight, ListOrdered, ScanSearch } from "lucide-react";

import type { SimulationEvent } from "@netlab/network-engine";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  deviceLabel,
  eventDestination,
  eventFrameId,
  eventMessageId,
  eventToneClasses,
  getEventPresentation,
} from "@/components/simulator/simulator-model";

export function EventTimeline({
  events,
  selectedEventId,
  onSelect,
  technical,
}: {
  readonly events: readonly SimulationEvent[];
  readonly selectedEventId: string | undefined;
  readonly onSelect: (event: SimulationEvent) => void;
  readonly technical: boolean;
}) {
  return (
    <Card className="border-border/80 bg-card/85">
      <CardHeader className="border-b border-border/70 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl border border-accent/25 bg-accent/[0.08] text-accent">
              <ListOrdered aria-hidden="true" className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Event timeline
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Only events emitted by the engine appear here
              </p>
            </div>
          </div>
          <Badge>{events.length} events</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-3 sm:p-4">
        {events.length > 0 ? (
          <ol
            aria-label="Simulation event timeline"
            className="grid max-h-[520px] gap-2 overflow-y-auto pr-1"
          >
            {events.map((event) => {
              const presentation = getEventPresentation(event);
              const selected = selectedEventId === event.id;
              const destination = eventDestination(event);
              return (
                <li key={event.id}>
                  <button
                    aria-current={selected ? "step" : undefined}
                    className={`group w-full rounded-2xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 ${
                      selected
                        ? "border-primary/60 bg-primary/[0.09]"
                        : "border-border bg-background/20 hover:border-border-strong hover:bg-surface/70"
                    }`}
                    onClick={() => onSelect(event)}
                    type="button"
                  >
                    <span className="flex items-start gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface font-mono text-[11px] font-bold text-foreground">
                        {String(event.sequence).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.11em] ${eventToneClasses(presentation.tone)}`}
                          >
                            {event.type}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            t={event.virtualTime}
                          </span>
                        </span>
                        <span className="mt-2 block text-sm font-semibold text-foreground">
                          {presentation.title}
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-muted">
                          {technical ? presentation.technical : presentation.beginner}
                        </span>
                        <span className="mt-2 block text-[11px] leading-5 text-muted-foreground">
                          Engine: {event.summary}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                          <span>From {deviceLabel(event.actor)}</span>
                          {destination ? (
                            <span>To {deviceLabel(destination.replace(/^port /, ""))}</span>
                          ) : null}
                          {eventFrameId(event) ? (
                            <span className="font-mono">{eventFrameId(event)}</span>
                          ) : eventMessageId(event) ? (
                            <span className="font-mono">{eventMessageId(event)}</span>
                          ) : null}
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong px-6 text-center">
            <ScanSearch aria-hidden="true" className="size-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-semibold text-foreground">No events yet</p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-muted">
              Configure a PC or send a ping. The timeline will show the engine&apos;s real causal
              steps in order.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
