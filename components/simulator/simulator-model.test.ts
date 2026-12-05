import { describe, expect, it } from "vitest";

import { createDefaultTopology, createNetworkSimulation } from "@netlab/network-engine";

import {
  deviceLabel,
  eventFrameId,
  eventMessageId,
  eventTouchesLink,
  getEventPresentation,
  snapshotDevice,
} from "@/components/simulator/simulator-model";

function createSimulation() {
  const result = createNetworkSimulation(createDefaultTopology());
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

describe("simulator presentation adapter", () => {
  it("exposes the fixed topology and device labels from the engine snapshot", () => {
    const simulation = createSimulation();
    const snapshot = simulation.snapshot();

    expect(snapshot.topology.devices).toHaveLength(3);
    expect(snapshot.topology.links).toHaveLength(2);
    expect(snapshotDevice(snapshot, "pc-a")?.type).toBe("pc");
    expect(snapshotDevice(snapshot, "switch-1")?.type).toBe("switch");
    expect(deviceLabel("pc-a")).toBe("PC A");
    expect(deviceLabel("pc-b")).toBe("PC B");
  });

  it("maps actual first-ping events to beginner explanations and active links", () => {
    const simulation = createSimulation();
    const accepted = simulation.dispatch({
      type: "send_ping",
      source: "pc-a",
      destination: "192.168.10.20",
    });
    expect(accepted.ok).toBe(true);
    const run = simulation.run();
    if (!run.ok) {
      throw new Error("The deterministic first ping should return a run result.");
    }

    const request = run.value.events.find((event) => event.type === "arp.requested");
    const linkA = snapshotDevice(simulation.snapshot(), "pc-a");
    const ethernetLink = simulation.snapshot().topology.links.find((link) => link.pcId === "pc-a");
    expect(request).toBeDefined();
    expect(linkA?.type).toBe("pc");
    expect(ethernetLink).toBeDefined();
    expect(getEventPresentation(request!).beginner).toContain("asking");
    expect(eventFrameId(request!)).toBeUndefined();
    expect(eventMessageId(request!)).toMatch(/^arp-/);
    expect(eventTouchesLink(request!, ethernetLink!)).toBe(false);

    const entered = run.value.events.find((event) => event.type === "frame.entered_switch");
    expect(entered).toBeDefined();
    expect(eventTouchesLink(entered!, ethernetLink!)).toBe(true);

    const flood = run.value.events.find((event) => event.type === "frame.flooded");
    const otherLink = simulation.snapshot().topology.links.find((link) => link.pcId === "pc-b");
    expect(flood).toBeDefined();
    expect(otherLink).toBeDefined();
    expect(eventTouchesLink(flood!, ethernetLink!)).toBe(false);
    expect(eventTouchesLink(flood!, otherLink!)).toBe(true);
  });

  it("keeps the second-ping cache-hit explanation tied to the engine trace", () => {
    const simulation = createSimulation();
    const command = { type: "send_ping" as const, source: "pc-a", destination: "192.168.10.20" };
    expect(simulation.dispatch(command).ok).toBe(true);
    const first = simulation.run();
    if (!first.ok) {
      throw new Error("The first ping should complete.");
    }
    expect(simulation.dispatch(command).ok).toBe(true);
    const second = simulation.run();
    if (!second.ok) {
      throw new Error("The second ping should complete.");
    }

    const cacheHit = second.value.events.find((event) => event.type === "arp.cache_hit");
    expect(cacheHit).toBeDefined();
    expect(getEventPresentation(cacheHit!).beginner).toContain("does not need to ask again");
    expect(second.value.events.filter((event) => event.type === "arp.requested")).toHaveLength(1);
  });
});
