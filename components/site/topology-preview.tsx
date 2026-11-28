"use client";

import { Background, Controls, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

const nodes: Node[] = [
  {
    id: "pc-a",
    position: { x: 20, y: 120 },
    data: { label: "PC A · Ethernet" },
    style: {
      background: "#102b3e",
      border: "1px solid rgba(70, 224, 163, 0.55)",
      borderRadius: 14,
      color: "#e8f1f8",
      fontSize: 13,
      fontWeight: 700,
      padding: "14px 16px",
      width: 150,
    },
  },
  {
    id: "switch",
    position: { x: 240, y: 120 },
    data: { label: "Ethernet switch" },
    style: {
      background: "#1d2940",
      border: "1px solid rgba(255, 180, 84, 0.6)",
      borderRadius: 14,
      color: "#e8f1f8",
      fontSize: 13,
      fontWeight: 700,
      padding: "14px 16px",
      width: 160,
    },
  },
  {
    id: "pc-b",
    position: { x: 475, y: 120 },
    data: { label: "PC B · Ethernet" },
    style: {
      background: "#102b3e",
      border: "1px solid rgba(70, 224, 163, 0.55)",
      borderRadius: 14,
      color: "#e8f1f8",
      fontSize: 13,
      fontWeight: 700,
      padding: "14px 16px",
      width: 150,
    },
  },
];

const edges: Edge[] = [
  {
    id: "pc-a-switch",
    source: "pc-a",
    target: "switch",
    label: "Ethernet link",
    style: { stroke: "#46e0a3", strokeWidth: 2 },
    labelStyle: { fill: "#9bb0c1", fontSize: 11 },
    labelBgStyle: { fill: "#07111f", fillOpacity: 0.9 },
  },
  {
    id: "switch-pc-b",
    source: "switch",
    target: "pc-b",
    label: "Ethernet link",
    style: { stroke: "#46e0a3", strokeWidth: 2 },
    labelStyle: { fill: "#9bb0c1", fontSize: 11 },
    labelBgStyle: { fill: "#07111f", fillOpacity: 0.9 },
  },
];

export function TopologyPreview() {
  return (
    <div
      className="relative h-[330px] overflow-hidden rounded-2xl border border-border bg-[#081827]"
      aria-label="Preview of two PCs connected through an Ethernet switch"
    >
      <ReactFlow
        aria-label="Two PCs connected through one Ethernet switch"
        nodes={nodes}
        edges={edges}
        fitView
        fitViewOptions={{ padding: 0.24 }}
        nodesConnectable={false}
        nodesDraggable={false}
        panOnDrag
        proOptions={{ hideAttribution: false }}
        zoomOnDoubleClick={false}
      >
        <Background color="rgba(133, 176, 204, 0.14)" gap={24} size={1} />
        <Controls aria-label="Topology preview controls" showInteractive={false} />
      </ReactFlow>
      <div className="pointer-events-none absolute bottom-4 left-4 rounded-full border border-border bg-background/85 px-3 py-1.5 text-xs text-muted backdrop-blur">
        Foundation preview · simulation arrives next
      </div>
    </div>
  );
}
