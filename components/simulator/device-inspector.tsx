"use client";

import { Cable, Database, Monitor, Network, RadioTower, Save, Server } from "lucide-react";

import type { RuntimeSnapshot } from "@netlab/network-engine";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  deviceLabel,
  isRuntimePc,
  isRuntimeSwitch,
  snapshotDevice,
} from "@/components/simulator/simulator-model";

export interface PcDraft {
  readonly ipv4: string;
  readonly subnetMask: string;
  readonly adminState: "up" | "down";
}

export type PcDraftField = keyof PcDraft;

export function draftsFromSnapshot(snapshot: RuntimeSnapshot): Record<string, PcDraft> {
  return Object.fromEntries(
    snapshot.topology.devices.filter(isRuntimePc).map((pc) => [
      pc.id,
      {
        ipv4: pc.ipv4,
        subnetMask: pc.subnetMask.value,
        adminState: pc.adminState,
      },
    ]),
  );
}

function StatusPill({ state }: { state: "up" | "down" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${
        state === "up"
          ? "border-primary/25 bg-primary/[0.08] text-primary"
          : "border-danger/25 bg-danger/[0.08] text-danger"
      }`}
    >
      <span className={`size-1.5 rounded-full ${state === "up" ? "bg-primary" : "bg-danger"}`} />
      {state}
    </span>
  );
}

function Field({
  label,
  value,
  onChange,
  disabled = false,
  hint,
}: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
  readonly hint?: string;
}) {
  return (
    <label className="grid gap-1.5 text-xs font-semibold text-muted">
      <span>{label}</span>
      <input
        className="min-h-10 rounded-xl border border-border-strong bg-background/70 px-3 text-sm font-normal text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
      {hint ? (
        <span className="text-[11px] font-normal leading-4 text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}

function KeyValue({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/70 py-2.5 last:border-b-0">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="max-w-[62%] break-all text-right font-mono text-xs text-foreground">
        {value}
      </dd>
    </div>
  );
}

function PcInspector({
  snapshot,
  pc,
  draft,
  onDraftChange,
  onSubmit,
}: {
  readonly snapshot: RuntimeSnapshot;
  readonly pc: Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "pc" }>;
  readonly draft: PcDraft;
  readonly onDraftChange: (field: PcDraftField, value: string) => void;
  readonly onSubmit: () => void;
}) {
  const link = snapshot.topology.links.find((candidate) => candidate.pcId === pc.id);
  const cache = snapshot.arpCaches.find((candidate) => candidate.pcId === pc.id);
  const interfaceUp = pc.adminState === "up" && link?.state === "up";

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">PC endpoint</p>
          <h2 className="mt-1 text-xl font-semibold text-foreground">{deviceLabel(pc.id)}</h2>
        </div>
        <StatusPill state={interfaceUp ? "up" : "down"} />
      </div>

      <dl className="rounded-2xl border border-border bg-background/25 px-4">
        <KeyValue label="Device ID" value={pc.id} />
        <KeyValue label="Interface" value={pc.interfaceId} />
        <KeyValue label="MAC address" value={pc.mac} />
        <KeyValue label="Link" value={`${link?.id ?? "not found"} · ${link?.state ?? "unknown"}`} />
      </dl>

      <form
        className="space-y-4 rounded-2xl border border-primary/20 bg-primary/[0.04] p-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Static IPv4</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            The engine validates this configuration before changing the runtime state.
          </p>
        </div>
        <Field
          hint="Example: 192.168.10.10"
          label="IPv4 address"
          onChange={(value) => onDraftChange("ipv4", value)}
          value={draft.ipv4}
        />
        <Field
          hint="Dotted mask or prefix length, such as 255.255.255.0 or 24"
          label="Subnet mask"
          onChange={(value) => onDraftChange("subnetMask", value)}
          value={draft.subnetMask}
        />
        <label className="grid gap-1.5 text-xs font-semibold text-muted">
          <span>Ethernet interface state</span>
          <select
            className="min-h-10 rounded-xl border border-border-strong bg-background/70 px-3 text-sm font-normal text-foreground outline-none focus:border-primary"
            onChange={(event) => onDraftChange("adminState", event.target.value)}
            value={draft.adminState}
          >
            <option value="up">Up</option>
            <option value="down">Down</option>
          </select>
        </label>
        <Button className="w-full" type="submit" variant="primary">
          <Save aria-hidden="true" className="size-4" />
          Apply configuration
        </Button>
      </form>

      <section aria-labelledby={`${pc.id}-arp-heading`}>
        <div className="flex items-center justify-between gap-3">
          <h3
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
            id={`${pc.id}-arp-heading`}
          >
            <Database aria-hidden="true" className="size-4 text-sky-300" />
            ARP cache
          </h3>
          <span className="text-[11px] text-muted-foreground">Read-only engine snapshot</span>
        </div>
        {cache && cache.entries.length > 0 ? (
          <div className="mt-3 overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">{deviceLabel(pc.id)} ARP cache</caption>
              <thead className="bg-surface text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">IPv4</th>
                  <th className="px-3 py-2 font-semibold">MAC</th>
                  <th className="px-3 py-2 text-right font-semibold">Expires</th>
                </tr>
              </thead>
              <tbody>
                {cache.entries.map((entry) => (
                  <tr className="border-t border-border/70" key={entry.protocolAddress}>
                    <td className="px-3 py-2 font-mono text-foreground">{entry.protocolAddress}</td>
                    <td className="px-3 py-2 font-mono text-muted">{entry.hardwareAddress}</td>
                    <td className="px-3 py-2 text-right text-muted">t={entry.expiresAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-border-strong px-4 py-4 text-xs leading-5 text-muted">
            Empty. A first local ping will populate this after a successful ARP reply.
          </div>
        )}
      </section>
    </div>
  );
}

function SwitchInspector({
  snapshot,
  device,
}: {
  readonly snapshot: RuntimeSnapshot;
  readonly device: Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "switch" }>;
}) {
  const table = snapshot.macTable;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
            Layer 2 device
          </p>
          <h2 className="mt-1 text-xl font-semibold text-foreground">Ethernet switch</h2>
        </div>
        <RadioTower aria-hidden="true" className="size-5 text-accent" />
      </div>

      <dl className="rounded-2xl border border-border bg-background/25 px-4">
        <KeyValue label="Device ID" value={device.id} />
        <KeyValue label="Ports" value={`${device.ports.length} modeled ports`} />
        <KeyValue
          label="MAC table"
          value={`${table.length} learned entr${table.length === 1 ? "y" : "ies"}`}
        />
      </dl>

      <section aria-labelledby="switch-ports-heading">
        <h3
          className="flex items-center gap-2 text-sm font-semibold text-foreground"
          id="switch-ports-heading"
        >
          <Cable aria-hidden="true" className="size-4 text-accent" />
          Switch ports
        </h3>
        <div className="mt-3 grid gap-2">
          {device.ports.map((port) => {
            const link = snapshot.topology.links.find(
              (candidate) => candidate.switchPortId === port.id,
            );
            const state = port.adminState === "up" && link?.state === "up" ? "up" : "down";
            return (
              <div
                className="flex items-center justify-between rounded-xl border border-border bg-background/25 px-3 py-2.5"
                key={port.id}
              >
                <span>
                  <span className="block font-mono text-xs text-foreground">{port.id}</span>
                  <span className="block text-[11px] text-muted">
                    {link?.pcId ? deviceLabel(link.pcId) : "No PC link"}
                  </span>
                </span>
                <StatusPill state={state} />
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="mac-table-heading">
        <div className="flex items-center justify-between gap-3">
          <h3
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
            id="mac-table-heading"
          >
            <Network aria-hidden="true" className="size-4 text-sky-300" />
            MAC address table
          </h3>
          <span className="text-[11px] text-muted-foreground">Read-only engine snapshot</span>
        </div>
        {table.length > 0 ? (
          <div className="mt-3 overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">Switch MAC address table</caption>
              <thead className="bg-surface text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Learned MAC</th>
                  <th className="px-3 py-2 font-semibold">Port</th>
                  <th className="px-3 py-2 text-right font-semibold">Time</th>
                </tr>
              </thead>
              <tbody>
                {table.map((entry) => (
                  <tr className="border-t border-border/70" key={entry.mac}>
                    <td className="px-3 py-2 font-mono text-foreground">{entry.mac}</td>
                    <td className="px-3 py-2 font-mono text-muted">{entry.portId}</td>
                    <td className="px-3 py-2 text-right text-muted">t={entry.learnedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-border-strong px-4 py-4 text-xs leading-5 text-muted">
            Empty. The switch learns source MAC addresses when the first frame enters a port.
          </div>
        )}
      </section>
    </div>
  );
}

export function DeviceInspector({
  snapshot,
  selectedDeviceId,
  drafts,
  onDraftChange,
  onConfigure,
}: {
  readonly snapshot: RuntimeSnapshot;
  readonly selectedDeviceId: string;
  readonly drafts: Readonly<Record<string, PcDraft>>;
  readonly onDraftChange: (pcId: string, field: PcDraftField, value: string) => void;
  readonly onConfigure: (pcId: string) => void;
}) {
  const selected = snapshotDevice(snapshot, selectedDeviceId) ?? snapshot.topology.devices[0];

  return (
    <Card className="h-full border-border/80 bg-card/85">
      <CardHeader className="border-b border-border/70 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/[0.08] text-primary">
            {selected?.type === "switch" ? (
              <Server aria-hidden="true" className="size-4" />
            ) : (
              <Monitor aria-hidden="true" className="size-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
              Device inspector
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Select a node to inspect engine state
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5">
        {selected && isRuntimePc(selected) ? (
          <PcInspector
            draft={
              drafts[selected.id] ?? {
                ipv4: selected.ipv4,
                subnetMask: selected.subnetMask.value,
                adminState: selected.adminState,
              }
            }
            onDraftChange={(field, value) => onDraftChange(selected.id, field, value)}
            onSubmit={() => onConfigure(selected.id)}
            pc={selected}
            snapshot={snapshot}
          />
        ) : selected && isRuntimeSwitch(selected) ? (
          <SwitchInspector device={selected} snapshot={snapshot} />
        ) : (
          <p className="text-sm leading-6 text-muted">
            No device is available in the validated topology.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
