import { describe, expect, it } from "vitest";

import { createDefaultTopology, createNetworkSimulation, type TopologyInput } from "../src/index";
import { errorOf, valueOf } from "./test-helpers";

function createSimulation(
  topology: unknown = createDefaultTopology(),
  limits?: Parameters<typeof createNetworkSimulation>[1],
) {
  return valueOf(createNetworkSimulation(topology, limits));
}

function eventTypes(events: readonly { readonly type: string }[]): readonly string[] {
  return events.map((event) => event.type);
}

function topologyWithPcPatch(
  patch: (
    pc: Extract<TopologyInput["devices"][number], { type: "pc" }>,
  ) => Extract<TopologyInput["devices"][number], { type: "pc" }>,
): TopologyInput {
  const topology = createDefaultTopology();
  return {
    ...topology,
    devices: topology.devices.map((device) =>
      device.type === "pc" && device.id === "pc-b" ? patch(device) : device,
    ),
  };
}

describe("two-PC/switch simulation", () => {
  it("runs a real first ping through ARP, switch learning, and ICMP", () => {
    const simulation = createSimulation();
    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );

    const run = valueOf(simulation.run());
    const types = eventTypes(run.events);

    expect(run.outcome).toBe("completed");
    expect(types).toContain("arp.requested");
    expect(types).toContain("frame.flooded");
    expect(types).toContain("mac.learned");
    expect(types).toContain("arp.replied");
    expect(types).toContain("arp.cache_updated");
    expect(types).toContain("icmp.echo_requested");
    expect(types).toContain("icmp.echo_replied");
    expect(run.finalState.pingResults).toEqual([
      expect.objectContaining({ source: "pc-a", destination: "192.168.10.20", status: "success" }),
    ]);

    const arpRequest = run.events.find((event) => event.type === "arp.requested");
    const arpReply = run.events.find((event) => event.type === "arp.replied");
    const icmpRequest = run.events.find((event) => event.type === "icmp.echo_requested");
    const icmpReply = run.events.find((event) => event.type === "icmp.echo_replied");
    expect(arpRequest).toMatchObject({ messageId: expect.stringMatching(/^arp-/) });
    expect(arpRequest?.frameId).toBeUndefined();
    expect(arpReply).toMatchObject({ messageId: expect.stringMatching(/^arp-/) });
    expect(arpReply?.frameId).toBeUndefined();
    expect(icmpRequest).toMatchObject({ messageId: expect.stringMatching(/^icmp-/) });
    expect(icmpRequest?.frameId).toBeUndefined();
    expect(icmpReply).toMatchObject({ messageId: expect.stringMatching(/^icmp-/) });
    expect(icmpReply?.frameId).toBeUndefined();

    const arpRequestIndex = types.indexOf("arp.requested");
    const arpReplyIndex = types.indexOf("arp.replied");
    const icmpRequestIndex = types.indexOf("icmp.echo_requested");
    const icmpReplyIndex = types.indexOf("icmp.echo_replied");
    expect(arpRequestIndex).toBeLessThan(arpReplyIndex);
    expect(arpReplyIndex).toBeLessThan(icmpRequestIndex);
    expect(icmpRequestIndex).toBeLessThan(icmpReplyIndex);
  });

  it("uses the ARP cache on a second ping instead of requesting ARP again", () => {
    const simulation = createSimulation();
    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );
    const firstRun = valueOf(simulation.run());
    const firstEventCount = firstRun.events.length;

    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );
    const secondRun = valueOf(simulation.run());
    const secondEvents = secondRun.events.slice(firstEventCount);
    const secondTypes = eventTypes(secondEvents);

    expect(secondTypes).toContain("arp.cache_hit");
    expect(secondTypes).not.toContain("arp.requested");
    expect(secondTypes).not.toContain("arp.replied");
    expect(secondTypes).toContain("icmp.echo_requested");
    expect(secondTypes).toContain("icmp.echo_replied");
    expect(secondRun.finalState.pingResults.at(-1)).toMatchObject({ status: "success" });
  });

  it("reports a no-gateway failure for a wrong IPv4 network", () => {
    const topology = topologyWithPcPatch((pc) => ({ ...pc, ipv4: "192.168.20.20" }));
    const simulation = createSimulation(topology);
    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.20.20" }),
    );
    const run = valueOf(simulation.run());

    expect(run.finalState.pingResults[0]).toMatchObject({ status: "failed", reason: "no_gateway" });
    expect(eventTypes(run.events)).toContain("ipv4.no_gateway");
    expect(eventTypes(run.events)).not.toContain("arp.requested");
  });

  it("fails without hanging when an interface or destination link is down", () => {
    const downInterface = createDefaultTopology();
    const interfaceDown: TopologyInput = {
      ...downInterface,
      devices: downInterface.devices.map((device) =>
        device.type === "pc" && device.id === "pc-a" ? { ...device, adminState: "down" } : device,
      ),
    };
    const interfaceSimulation = createSimulation(interfaceDown);
    valueOf(
      interfaceSimulation.dispatch({
        type: "send_ping",
        source: "pc-a",
        destination: "192.168.10.20",
      }),
    );
    const interfaceRun = valueOf(interfaceSimulation.run());
    expect(interfaceRun.finalState.pingResults[0]).toMatchObject({ status: "failed" });
    expect(eventTypes(interfaceRun.events)).toContain("arp.failed");

    const linkDown: TopologyInput = {
      ...downInterface,
      links: downInterface.links.map((link) =>
        link.id === "link-b" ? { ...link, state: "down" } : link,
      ),
    };
    const linkSimulation = createSimulation(linkDown);
    valueOf(
      linkSimulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );
    const linkRun = valueOf(linkSimulation.run());
    expect(linkRun.finalState.pingResults[0]).toMatchObject({ status: "failed" });
    expect(eventTypes(linkRun.events)).toContain("frame.flooded");
    expect(eventTypes(linkRun.events)).toContain("arp.failed");
  });

  it("produces the same canonical event trace for identical runs", () => {
    const first = createSimulation();
    const second = createSimulation();
    const command = { type: "send_ping" as const, source: "pc-a", destination: "192.168.10.20" };
    valueOf(first.dispatch(command));
    valueOf(second.dispatch(command));

    const firstRun = valueOf(first.run());
    const secondRun = valueOf(second.run());
    expect(firstRun.events).toEqual(secondRun.events);
    expect(firstRun.finalState).toEqual(secondRun.finalState);
  });

  it("exposes the emitted trace for read-only interface adapters", () => {
    const simulation = createSimulation();
    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );

    expect(simulation.trace().events[0]?.type).toBe("command.accepted");
    const firstTrace = simulation.trace();
    valueOf(simulation.step());
    expect(simulation.trace().events.length).toBeGreaterThan(firstTrace.events.length);
    expect(firstTrace.events).toHaveLength(1);
  });

  it("clones terminal error details for trace and snapshot adapters", () => {
    const simulation = createSimulation(createDefaultTopology(), {
      maxEvents: 8,
      maxVirtualTime: 100,
      maxPayloadBytes: 1500,
      maxCommands: 4,
      maxQueuedEvents: 32,
    });
    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );
    valueOf(simulation.run());

    const trace = simulation.trace();
    const details = trace.lastError?.details as
      Record<string, string | number | boolean> | undefined;
    if (!details) {
      throw new Error("The bounded run should expose terminal error details.");
    }
    details.limit = "mutated outside the engine";

    expect(simulation.trace().lastError?.details?.limit).toBe("maxEvents");
    expect(simulation.snapshot().lastError?.details?.limit).toBe("maxEvents");
  });

  it("supports step-by-step execution and reset", () => {
    const simulation = createSimulation();
    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );
    const firstStep = valueOf(simulation.step());
    expect(firstStep?.type).toBe("ipv4.configuration_validated");
    expect(simulation.snapshot().pendingWork).toBeGreaterThan(0);

    const run = valueOf(simulation.run());
    expect(run.finalState.pingResults[0]?.status).toBe("success");
    simulation.reset();
    expect(simulation.snapshot()).toMatchObject({
      virtualTime: 0,
      eventCount: 0,
      pendingWork: 0,
      outcome: "idle",
      macTable: [],
    });
  });

  it("stops at execution limits", () => {
    const simulation = createSimulation(createDefaultTopology(), {
      maxEvents: 8,
      maxVirtualTime: 100,
      maxPayloadBytes: 1500,
      maxCommands: 4,
      maxQueuedEvents: 32,
    });
    valueOf(
      simulation.dispatch({ type: "send_ping", source: "pc-a", destination: "192.168.10.20" }),
    );
    const run = valueOf(simulation.run());
    expect(run.outcome).toBe("limit_exceeded");
    expect(run.finalState.eventCount).toBeLessThanOrEqual(8);
    expect(eventTypes(run.events)).toContain("simulation.limit_exceeded");
  });

  it("rejects invalid commands without mutating the prior snapshot", () => {
    const simulation = createSimulation();
    const before = simulation.snapshot();
    const result = simulation.dispatch({
      type: "send_ping",
      source: "not-a-pc",
      destination: "192.168.10.20",
    });
    expect(errorOf(result)).toMatchObject({ code: "invalid_command" });
    expect(simulation.snapshot()).toEqual(before);
  });
});
