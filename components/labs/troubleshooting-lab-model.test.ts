import {
  createNetworkSimulation,
  type NetworkSimulation,
  type SimulationRun,
} from "@netlab/network-engine";
import { describe, expect, it } from "vitest";

import {
  hasExpectedTroubleshootingConfiguration,
  isTroubleshootingLabComplete,
  troubleshootingProgress,
  twoPcSwitchTroubleshooting,
} from "@/content/labs/en/two-pc-switch-troubleshooting";

function simulationOrThrow(): NetworkSimulation {
  const result = createNetworkSimulation(twoPcSwitchTroubleshooting.initialTopology);
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

function runPing(simulation: NetworkSimulation): SimulationRun {
  const destination = simulation
    .snapshot()
    .topology.devices.find(
      (device): device is Extract<typeof device, { type: "pc" }> =>
        device.type === "pc" && device.id === twoPcSwitchTroubleshooting.destinationPcId,
    )?.ipv4;
  if (!destination) {
    throw new Error("The troubleshooting scenario has no destination PC.");
  }
  const dispatch = simulation.dispatch({
    type: "send_ping",
    source: twoPcSwitchTroubleshooting.sourcePcId,
    destination,
  });
  if (!dispatch.ok) {
    throw new Error(dispatch.error.message);
  }
  const run = simulation.run();
  if (!run.ok) {
    throw new Error(run.error.message);
  }
  return run.value;
}

describe("two-PC switch troubleshooting scenario", () => {
  it("starts with a valid topology and an intentionally faulty PC B address", () => {
    const simulation = simulationOrThrow();
    const snapshot = simulation.snapshot();
    const pcB = snapshot.topology.devices.find(
      (device): device is Extract<typeof device, { type: "pc" }> =>
        device.type === "pc" && device.id === "pc-b",
    );

    expect(pcB?.ipv4).toBe(twoPcSwitchTroubleshooting.faultyAddress);
    expect(pcB?.subnetMask.value).toBe(twoPcSwitchTroubleshooting.intendedSubnetMask);
    expect(snapshot.topology.links.every((link) => link.state === "up")).toBe(true);
    expect(snapshot.macTable).toHaveLength(0);
    expect(snapshot.arpCaches.every((cache) => cache.entries.length === 0)).toBe(true);
  });

  it("fails before repair with an engine no-gateway event", () => {
    const simulation = simulationOrThrow();
    const run = runPing(simulation);

    expect(run.outcome).toBe("completed");
    expect(run.finalState.pingResults).toEqual([
      expect.objectContaining({ status: "failed", reason: "no_gateway" }),
    ]);
    expect(run.events.map((event) => event.type)).toEqual([
      "command.accepted",
      "ipv4.no_gateway",
      "icmp.failed",
      "simulation.completed",
    ]);
    expect(troubleshootingProgress(run.finalState, run.events)).toBe("failure_observed");
    expect(isTroubleshootingLabComplete(run.finalState, run.events)).toBe(false);
  });

  it("requires the repaired configuration and a successful engine ping", () => {
    const simulation = simulationOrThrow();
    const failedRun = runPing(simulation);
    expect(isTroubleshootingLabComplete(failedRun.finalState, failedRun.events)).toBe(false);

    const configure = simulation.dispatch({
      type: "configure_pc",
      pc: twoPcSwitchTroubleshooting.destinationPcId,
      patch: {
        ipv4: twoPcSwitchTroubleshooting.correctAddress,
        subnetMask: twoPcSwitchTroubleshooting.intendedSubnetMask,
      },
    });
    expect(configure.ok).toBe(true);
    const repairedSnapshot = simulation.snapshot();
    expect(hasExpectedTroubleshootingConfiguration(repairedSnapshot)).toBe(true);
    expect(isTroubleshootingLabComplete(repairedSnapshot, simulation.trace().events)).toBe(false);
    expect(troubleshootingProgress(repairedSnapshot, simulation.trace().events)).toBe(
      "configuration_repaired",
    );

    const reverseDispatch = simulation.dispatch({
      type: "send_ping",
      source: "pc-b",
      destination: "192.168.10.10",
    });
    expect(reverseDispatch.ok).toBe(true);
    const reverseRun = simulation.run();
    expect(reverseRun.ok).toBe(true);
    if (!reverseRun.ok) {
      throw new Error(reverseRun.error.message);
    }
    expect(isTroubleshootingLabComplete(reverseRun.value.finalState, reverseRun.value.events)).toBe(
      false,
    );

    const successfulRun = runPing(simulation);
    const types = successfulRun.events.map((event) => event.type);
    expect(successfulRun.finalState.pingResults.at(-1)).toMatchObject({ status: "success" });
    expect(types).toContain("arp.requested");
    expect(types).toContain("mac.learned");
    expect(types).toContain("icmp.completed");
    expect(isTroubleshootingLabComplete(successfulRun.finalState, successfulRun.events)).toBe(true);
    expect(troubleshootingProgress(successfulRun.finalState, successfulRun.events)).toBe(
      "complete",
    );
  });

  it("reset restores the original faulty scenario and clears evidence", () => {
    const simulation = simulationOrThrow();
    const configure = simulation.dispatch({
      type: "configure_pc",
      pc: "pc-b",
      patch: { ipv4: twoPcSwitchTroubleshooting.correctAddress },
    });
    expect(configure.ok).toBe(true);
    runPing(simulation);
    expect(hasExpectedTroubleshootingConfiguration(simulation.snapshot())).toBe(true);

    simulation.reset();
    const resetSnapshot = simulation.snapshot();
    const pcB = resetSnapshot.topology.devices.find(
      (device): device is Extract<typeof device, { type: "pc" }> =>
        device.type === "pc" && device.id === "pc-b",
    );
    expect(pcB?.ipv4).toBe(twoPcSwitchTroubleshooting.faultyAddress);
    expect(resetSnapshot.eventCount).toBe(0);
    expect(resetSnapshot.pingResults).toHaveLength(0);
    expect(isTroubleshootingLabComplete(resetSnapshot, simulation.trace().events)).toBe(false);
    expect(troubleshootingProgress(resetSnapshot, simulation.trace().events)).toBe("investigate");
  });
});
