"use client";

import { Braces, FileBox, Info, Route, Tag } from "lucide-react";

import type { RuntimeSnapshot, SimulationEvent } from "@netlab/network-engine";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  deviceLabel,
  eventDetailEntries,
  eventDestination,
  eventFrameId,
  eventHasFrame,
  eventMessageId,
  eventToneClasses,
  getEventPresentation,
  snapshotDevice,
} from "@/components/simulator/simulator-model";

function Fact({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/25 px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-all font-mono text-xs text-foreground">{value}</p>
    </div>
  );
}

export function EventInspector({
  event,
  snapshot,
  technical,
}: {
  readonly event: SimulationEvent | undefined;
  readonly snapshot: RuntimeSnapshot;
  readonly technical: boolean;
}) {
  if (!event) {
    return (
      <Card className="border-border/80 bg-card/85">
        <CardContent className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
          <Info aria-hidden="true" className="size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            Select an event to inspect it
          </p>
          <p className="mt-1 max-w-sm text-xs leading-5 text-muted">
            The inspector will show only fields that the engine emitted for the selected event.
          </p>
        </CardContent>
      </Card>
    );
  }

  const presentation = getEventPresentation(event);
  const detailEntries = eventDetailEntries(event);
  const destination = eventDestination(event);
  const frameId = eventFrameId(event);
  const messageId = eventMessageId(event);
  const actor = snapshotDevice(snapshot, event.actor);

  return (
    <Card className="border-border/80 bg-card/85">
      <CardHeader className="border-b border-border/70 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-300/[0.08] text-sky-200">
              <FileBox aria-hidden="true" className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Event inspector
              </p>
              <h2 className="mt-1 text-lg font-semibold text-foreground">{presentation.title}</h2>
            </div>
          </div>
          <span
            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${eventToneClasses(presentation.tone)}`}
          >
            {event.type}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-5">
        <div className="rounded-2xl border border-primary/20 bg-primary/[0.05] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
            {technical ? "Technical explanation" : "Beginner explanation"}
          </p>
          <p className="mt-2 text-sm leading-6 text-foreground">
            {technical ? presentation.technical : presentation.beginner}
          </p>
        </div>

        <section aria-labelledby="event-facts-heading">
          <h3
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
            id="event-facts-heading"
          >
            <Tag aria-hidden="true" className="size-4 text-sky-300" />
            Recorded event facts
          </h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Fact label="Sequence" value={String(event.sequence)} />
            <Fact label="Virtual time" value={`t=${event.virtualTime}`} />
            <Fact label="Actor" value={deviceLabel(event.actor)} />
            <Fact label="Event ID" value={event.id} />
            <Fact label="Engine summary" value={event.summary} />
            {frameId ? <Fact label="Frame ID" value={frameId} /> : null}
            {messageId ? <Fact label="Message ID" value={messageId} /> : null}
            {event.portId ? <Fact label="Switch port" value={event.portId} /> : null}
            {destination ? <Fact label="Destination" value={destination} /> : null}
            {event.cause ? <Fact label="Cause" value={event.cause} /> : null}
          </div>
        </section>

        {detailEntries.length > 0 ? (
          <section aria-labelledby="event-details-heading">
            <h3
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
              id="event-details-heading"
            >
              <Braces aria-hidden="true" className="size-4 text-accent" />
              Engine details
            </h3>
            <dl className="mt-3 divide-y divide-border/70 rounded-2xl border border-border px-3">
              {detailEntries.map(([key, value]) => (
                <div className="flex items-start justify-between gap-4 py-2.5" key={key}>
                  <dt className="text-xs font-semibold text-muted">{key}</dt>
                  <dd className="max-w-[65%] break-all text-right font-mono text-xs text-foreground">
                    {String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {eventHasFrame(event) ? (
          <div className="rounded-2xl border border-border bg-surface/60 p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-muted">
              <Route aria-hidden="true" className="size-4 text-primary" />
              Frame inspection boundary
            </p>
            <p className="mt-2 text-xs leading-5 text-muted">
              This engine event exposes the frame ID and the fields above. Full source/destination
              MAC and packet payload fields are not included in the public event snapshot, so the
              interface does not invent them here. Inspect the current device and table snapshots
              for the addresses the engine exposes.
            </p>
            {actor?.type === "pc" ? (
              <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                Current {deviceLabel(actor.id)} interface MAC: {actor.mac}
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
