"use client";

import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import type { RuntimeSnapshot, SimulationEvent } from "@netlab/network-engine";

import {
  deviceLabel,
  eventTouchesDevice,
  eventTouchesLink,
  isRuntimePc,
  isRuntimeSwitch,
} from "@/components/simulator/simulator-model";

interface SimulatorNodeData extends Record<string, unknown> {
  readonly deviceId: string;
  readonly label: string;
  readonly detail: string;
  readonly state: "up" | "down" | "active" | "selected";
  readonly kind: "pc" | "switch";
  readonly onSelect: (deviceId: string) => void;
}

const nodeTypes = { simulatorDevice: SimulatorDeviceNode };

function SimulatorDeviceNode({ data }: NodeProps<Node<SimulatorNodeData>>) {
  const stateClasses = {
    up: "border-primary/35 bg-[#102b3e]",
    down: "border-danger/45 bg-danger/[0.08] opacity-70",
    active:
      "border-accent bg-accent/[0.14] shadow-[0_0_0_4px_rgba(255,180,84,0.14),0_0_32px_rgba(255,180,84,0.18)]",
    selected:
      "border-primary bg-primary/[0.12] shadow-[0_0_0_4px_rgba(70,224,163,0.12),0_0_28px_rgba(70,224,163,0.14)]",
  } as const;

  return (
    <div
      className={`relative min-w-[174px] rounded-2xl border p-1 transition-all ${stateClasses[data.state]}`}
    >
      <Handle
        className="!h-1 !w-1 !border-0 !bg-transparent"
        position={Position.Left}
        type="target"
      />
      <Handle
        className="!h-1 !w-1 !border-0 !bg-transparent"
        position={Position.Right}
        type="source"
      />
      <button
        aria-label={`Inspect ${data.label}`}
        className="w-full rounded-xl px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
        onClick={() => data.onSelect(data.deviceId)}
        type="button"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-foreground">
            {data.label}
          </span>
          <span
            aria-label={data.state === "down" ? "Down" : data.state === "active" ? "Active" : "Up"}
            className={`size-2.5 rounded-full ${
              data.state === "down"
                ? "bg-danger"
                : data.state === "active"
                  ? "bg-accent shadow-[0_0_12px_rgba(255,180,84,0.75)]"
                  : "bg-primary shadow-[0_0_10px_rgba(70,224,163,0.6)]"
            }`}
          />
        </span>
        <span className="mt-2 block text-xs leading-5 text-muted">{data.detail}</span>
        <span className="mt-2 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {data.state === "down"
            ? "Unavailable"
            : data.state === "active"
              ? "Event active"
              : "Select to inspect"}
        </span>
      </button>
    </div>
  );
}

function pcDetail(
  device: Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "pc" }>,
  snapshot: RuntimeSnapshot,
): string {
  const link = snapshot.topology.links.find((candidate) => candidate.pcId === device.id);
  return `${device.ipv4} · ${device.adminState === "up" && link?.state === "up" ? "interface up" : "link down"}`;
}

function switchDetail(
  device: Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "switch" }>,
): string {
  const availablePorts = device.ports.filter((port) => port.adminState === "up").length;
  return `${availablePorts}/${device.ports.length} ports administratively up`;
}

function buildNodes(
  snapshot: RuntimeSnapshot,
  selectedDeviceId: string,
  activeEvent: SimulationEvent | undefined,
  onSelect: (deviceId: string) => void,
): Node<SimulatorNodeData>[] {
  const pcs = snapshot.topology.devices
    .filter(isRuntimePc)
    .sort((left, right) => left.id.localeCompare(right.id));
  const switchDevice = snapshot.topology.devices.find(isRuntimeSwitch);
  const positions = [
    { x: 28, y: 124 },
    { x: 370, y: 124 },
    { x: 712, y: 124 },
  ];
  const devices = [pcs[0], switchDevice, pcs[1]].filter(
    (device): device is NonNullable<typeof device> => Boolean(device),
  );

  return devices.map((device, index) => {
    const selected = selectedDeviceId === device.id;
    const active = activeEvent ? eventTouchesDevice(activeEvent, device.id) : false;
    const down =
      device.type === "pc"
        ? device.adminState === "down" ||
          snapshot.topology.links.find((link) => link.pcId === device.id)?.state === "down"
        : device.ports.every((port) => {
            const link = snapshot.topology.links.find(
              (candidate) => candidate.switchPortId === port.id,
            );
            return port.adminState === "down" || link?.state === "down";
          });

    return {
      id: device.id,
      position: positions[index] ?? positions[1],
      data: {
        deviceId: device.id,
        label: device.type === "switch" ? "Ethernet switch" : deviceLabel(device.id),
        detail: device.type === "switch" ? switchDetail(device) : pcDetail(device, snapshot),
        kind: device.type,
        state: down ? "down" : active ? "active" : selected ? "selected" : "up",
        onSelect,
      },
      type: "simulatorDevice",
    };
  });
}

function buildEdges(
  snapshot: RuntimeSnapshot,
  activeEvent: SimulationEvent | undefined,
  reducedMotion: boolean,
): Edge[] {
  const switchDevice = snapshot.topology.devices.find(isRuntimeSwitch);
  if (!switchDevice) {
    return [];
  }

  return snapshot.topology.links
    .slice()
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((link) => {
      const active = activeEvent ? eventTouchesLink(activeEvent, link) : false;
      const available = link.state === "up";
      const color = active ? "#ffb454" : available ? "#46e0a3" : "#fb7185";
      const label = `${link.switchPortId}${available ? " · up" : " · down"}`;

      return {
        id: link.id,
        source: link.pcId === "pc-b" ? link.switchId : link.pcId,
        target: link.pcId === "pc-b" ? link.pcId : link.switchId,
        label,
        animated: active && !reducedMotion,
        className: active ? "simulator-edge-active" : undefined,
        style: {
          stroke: color,
          strokeWidth: active ? 4 : 2,
          strokeDasharray: available ? undefined : "7 5",
        },
        labelStyle: { fill: active ? "#ffdb9d" : "#9bb0c1", fontSize: 10, fontWeight: 700 },
        labelBgStyle: { fill: "#07111f", fillOpacity: 0.94 },
      };
    });
}

export function SimulatorTopology({
  snapshot,
  selectedDeviceId,
  activeEvent,
  reducedMotion,
  onSelect,
}: {
  readonly snapshot: RuntimeSnapshot;
  readonly selectedDeviceId: string;
  readonly activeEvent?: SimulationEvent;
  readonly reducedMotion: boolean;
  readonly onSelect: (deviceId: string) => void;
}) {
  const nodes = buildNodes(snapshot, selectedDeviceId, activeEvent, onSelect);
  const edges = buildEdges(snapshot, activeEvent, reducedMotion);

  return (
    <div className="relative h-[390px] overflow-hidden rounded-2xl border border-border bg-[#07111f] sm:h-[440px]">
      <ReactFlow
        aria-label="Interactive topology: PC A connected to an Ethernet switch connected to PC B"
        edges={edges}
        elementsSelectable={false}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        nodes={nodes}
        nodesConnectable={false}
        nodesDraggable={false}
        nodeTypes={nodeTypes}
        panOnDrag
        proOptions={{ hideAttribution: false }}
        zoomOnDoubleClick={false}
      >
        <Background color="rgba(133, 176, 204, 0.13)" gap={24} size={1} />
        <Controls aria-label="Topology zoom controls" showInteractive={false} />
      </ReactFlow>
      <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-border bg-background/85 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted backdrop-blur">
        Click a device to inspect it
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap gap-2 text-[11px] font-semibold text-muted">
        <span className="rounded-full border border-primary/25 bg-primary/[0.08] px-2.5 py-1">
          Up
        </span>
        <span className="rounded-full border border-accent/25 bg-accent/[0.08] px-2.5 py-1">
          Event active
        </span>
        <span className="rounded-full border border-danger/25 bg-danger/[0.08] px-2.5 py-1">
          Down
        </span>
      </div>
    </div>
  );
}
