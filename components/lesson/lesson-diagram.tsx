"use client";

import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import type { LessonDiagramKind } from "@/content/lessons/lesson-types";

export type { LessonDiagramKind };

type NodeTone = "pc" | "switch" | "packet" | "table" | "check" | "warning";

type DiagramNodeData = {
  label: string;
  detail?: string;
  tone: NodeTone;
};

type DiagramModel = {
  title: string;
  description: string;
  nodes: Node<DiagramNodeData>[];
  edges: Edge[];
};

const toneStyles: Record<NodeTone, string> = {
  pc: "border-primary/60 bg-[#102b3e]",
  switch: "border-accent/70 bg-[#28243a]",
  packet: "border-accent/70 bg-[#3a2a19]",
  table: "border-sky-300/50 bg-[#142c40]",
  check: "border-primary/50 bg-[#18372f]",
  warning: "border-danger/60 bg-[#3b202b]",
};

function DiagramNode({ data }: NodeProps<Node<DiagramNodeData>>) {
  return (
    <div
      className={`min-w-[138px] rounded-2xl border px-4 py-3 text-center shadow-lg shadow-black/20 ${toneStyles[data.tone]}`}
    >
      <Handle
        className="!h-1 !w-1 !border-0 !bg-transparent"
        position={Position.Left}
        type="target"
      />
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-foreground">{data.label}</p>
      {data.detail ? <p className="mt-1 text-[11px] leading-4 text-muted">{data.detail}</p> : null}
      <Handle
        className="!h-1 !w-1 !border-0 !bg-transparent"
        position={Position.Right}
        type="source"
      />
    </div>
  );
}

const nodeTypes = { network: DiagramNode };

function node(id: string, x: number, y: number, data: DiagramNodeData): Node<DiagramNodeData> {
  return { id, position: { x, y }, data, type: "network" };
}

function edge(id: string, source: string, target: string, label: string, color = "#46e0a3"): Edge {
  return {
    id,
    source,
    target,
    label,
    markerEnd: { type: MarkerType.ArrowClosed, color },
    style: { stroke: color, strokeWidth: 2 },
    labelStyle: { fill: "#c9d8e3", fontSize: 11, fontWeight: 600 },
    labelBgStyle: { fill: "#07111f", fillOpacity: 0.94 },
  };
}

const diagrams: Record<LessonDiagramKind, DiagramModel> = {
  lan: {
    title: "One local Ethernet network",
    description:
      "A LAN keeps the two endpoints and their switch inside one local communication area.",
    nodes: [
      node("pc-a", 10, 100, { label: "PC A", detail: "endpoint", tone: "pc" }),
      node("switch", 250, 100, {
        label: "Ethernet switch",
        detail: "local frame forwarding",
        tone: "switch",
      }),
      node("pc-b", 510, 100, { label: "PC B", detail: "endpoint", tone: "pc" }),
    ],
    edges: [
      edge("a-switch", "pc-a", "switch", "local link"),
      edge("switch-b", "switch", "pc-b", "local link"),
    ],
  },
  devices: {
    title: "Three roles, one simple topology",
    description: "The PCs create and receive traffic; the switch joins their Ethernet links.",
    nodes: [
      node("pc-a", 10, 100, { label: "PC A", detail: "sends and receives", tone: "pc" }),
      node("switch", 250, 100, { label: "Switch", detail: "learns MAC → port", tone: "switch" }),
      node("pc-b", 510, 100, { label: "PC B", detail: "sends and receives", tone: "pc" }),
    ],
    edges: [
      edge("a-switch", "pc-a", "switch", "Ethernet"),
      edge("switch-b", "switch", "pc-b", "Ethernet"),
    ],
  },
  mac: {
    title: "An Ethernet frame carries MAC addresses",
    description: "The frame names its local sender and intended receiver at the Ethernet layer.",
    nodes: [
      node("pc-a", 10, 100, { label: "PC A", detail: "02:00:…:0A", tone: "pc" }),
      node("frame", 245, 100, { label: "Ethernet frame", detail: "src → dst MAC", tone: "packet" }),
      node("pc-b", 510, 100, { label: "PC B", detail: "02:00:…:0B", tone: "pc" }),
    ],
    edges: [
      edge("a-frame", "pc-a", "frame", "source MAC"),
      edge("frame-b", "frame", "pc-b", "destination MAC", "#ffb454"),
    ],
  },
  communication: {
    title: "PC A makes a local-delivery decision",
    description:
      "The subnet decision comes before ARP and before the IPv4 packet can travel in Ethernet.",
    nodes: [
      node("intent", 0, 100, { label: "IPv4 goal", detail: "PC A → 192.168.10.20", tone: "pc" }),
      node("local", 205, 100, {
        label: "Same subnet?",
        detail: "yes: local destination",
        tone: "check",
      }),
      node("arp", 410, 100, { label: "Need MAC", detail: "ARP if cache is empty", tone: "packet" }),
      node("frame", 615, 100, {
        label: "Ethernet frame",
        detail: "ready for the switch",
        tone: "switch",
      }),
    ],
    edges: [
      edge("intent-local", "intent", "local", "mask"),
      edge("local-arp", "local", "arp", "local"),
      edge("arp-frame", "arp", "frame", "resolve"),
    ],
  },
  learning: {
    title: "The switch builds a forwarding table",
    description: "Source MAC learning tells the switch which port can reach each interface.",
    nodes: [
      node("pc-a", 10, 100, { label: "PC A", detail: "source MAC enters port 1", tone: "pc" }),
      node("switch", 260, 100, { label: "Switch", detail: "learn source MAC", tone: "switch" }),
      node("pc-b", 510, 100, { label: "PC B", detail: "destination MAC", tone: "pc" }),
      node("table", 260, 230, {
        label: "MAC table",
        detail: "A → port 1 · B → port 2",
        tone: "table",
      }),
    ],
    edges: [
      edge("a-switch", "pc-a", "switch", "frame enters"),
      edge("switch-b", "switch", "pc-b", "known unicast"),
      edge("switch-table", "switch", "table", "learn", "#7dd3fc"),
    ],
  },
  arp: {
    title: "ARP turns a local IP into a MAC",
    description:
      "The request is broadcast; the reply identifies the interface that owns the IPv4 address.",
    nodes: [
      node("pc-a", 10, 100, { label: "PC A", detail: "192.168.10.10", tone: "pc" }),
      node("switch", 260, 100, { label: "Switch", detail: "forwards the request", tone: "switch" }),
      node("pc-b", 510, 100, { label: "PC B", detail: "192.168.10.20", tone: "pc" }),
      node("cache", 260, 230, {
        label: "ARP cache",
        detail: "192.168.10.20 → MAC B",
        tone: "table",
      }),
    ],
    edges: [
      edge("request", "pc-a", "switch", "broadcast: who has?", "#ffb454"),
      edge("request-to-b", "switch", "pc-b", "broadcast heard", "#ffb454"),
      edge("reply", "pc-b", "pc-a", "unicast reply", "#46e0a3"),
      edge("cache-update", "pc-a", "cache", "remember", "#7dd3fc"),
    ],
  },
  ping: {
    title: "The first ping is a layered sequence",
    description:
      "ARP prepares local delivery; ICMP then tests whether PC B can receive and answer the request.",
    nodes: [
      node("arp-step", 0, 100, { label: "1 · ARP", detail: "discover PC B's MAC", tone: "packet" }),
      node("request-step", 205, 100, {
        label: "2 · Echo Request",
        detail: "ICMP inside IPv4",
        tone: "check",
      }),
      node("switch-step", 410, 100, {
        label: "3 · Switch",
        detail: "forward the frame",
        tone: "switch",
      }),
      node("reply-step", 615, 100, { label: "4 · Echo Reply", detail: "PC B answers", tone: "pc" }),
    ],
    edges: [
      edge("arp-request", "arp-step", "request-step", "ready"),
      edge("request-switch", "request-step", "switch-step", "Ethernet"),
      edge("switch-reply", "switch-step", "reply-step", "return"),
    ],
  },
  troubleshooting: {
    title: "Check the path in layers",
    description: "A failure at an earlier layer can make a later ping symptom misleading.",
    nodes: [
      node("link", 0, 100, { label: "1 · Link", detail: "interface and cable", tone: "check" }),
      node("ipv4", 205, 100, { label: "2 · IPv4", detail: "address and mask", tone: "check" }),
      node("arp-check", 410, 100, {
        label: "3 · ARP/MAC",
        detail: "local resolution",
        tone: "packet",
      }),
      node("icmp-check", 615, 100, {
        label: "4 · ICMP",
        detail: "request and reply",
        tone: "warning",
      }),
    ],
    edges: [
      edge("link-ipv4", "link", "ipv4", "then"),
      edge("ipv4-arp", "ipv4", "arp-check", "then"),
      edge("arp-icmp", "arp-check", "icmp-check", "then"),
    ],
  },
};

export function LessonDiagram({
  kind,
  label,
  caption,
}: {
  kind: LessonDiagramKind;
  label: string;
  caption: string;
}) {
  const diagram = diagrams[kind];

  return (
    <figure
      aria-labelledby={`${kind}-diagram-title`}
      className="rounded-3xl border border-border bg-[#081827] p-3 shadow-xl shadow-black/20 sm:p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 px-2 pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
            Visual explanation · static
          </p>
          <h3 className="mt-1 text-lg font-semibold text-foreground" id={`${kind}-diagram-title`}>
            {label}
          </h3>
        </div>
        <span className="rounded-full border border-border bg-background/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          Zoom and pan only
        </span>
      </div>
      <div
        aria-label={label}
        className="h-[285px] overflow-hidden rounded-2xl border border-border bg-[#07111f]"
      >
        <ReactFlow
          aria-label={label}
          edges={diagram.edges}
          elementsSelectable={false}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          nodes={diagram.nodes}
          nodesConnectable={false}
          nodesDraggable={false}
          nodeTypes={nodeTypes}
          panOnDrag
          proOptions={{ hideAttribution: false }}
          zoomOnDoubleClick={false}
        >
          <Background color="rgba(133, 176, 204, 0.13)" gap={24} size={1} />
          <Controls aria-label={`${label} controls`} showInteractive={false} />
        </ReactFlow>
      </div>
      <figcaption className="px-2 pt-3 text-sm leading-6 text-muted">
        {diagram.description} {caption}
      </figcaption>
    </figure>
  );
}
