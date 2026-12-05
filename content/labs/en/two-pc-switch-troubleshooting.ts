import {
  createDefaultTopology,
  type RuntimeSnapshot,
  type SimulationEvent,
  type TopologyInput,
} from "@netlab/network-engine";

export interface TroubleshootingHint {
  readonly id: string;
  readonly label: string;
  readonly text: string;
}

export interface TroubleshootingLabScenario {
  readonly key: "two-pc-switch-troubleshooting";
  readonly title: string;
  readonly eyebrow: string;
  readonly description: string;
  readonly goal: string;
  readonly sourcePcId: "pc-a";
  readonly destinationPcId: "pc-b";
  readonly sourceAddress: string;
  readonly faultyAddress: string;
  readonly correctAddress: string;
  readonly intendedSubnetMask: string;
  readonly initialTopology: TopologyInput;
  readonly hints: readonly TroubleshootingHint[];
}

export type TroubleshootingLabProgress =
  "investigate" | "failure_observed" | "configuration_repaired" | "complete";

export interface TroubleshootingEvidence {
  readonly failureObserved: boolean;
  readonly noGatewayObserved: boolean;
  readonly arpObserved: boolean;
  readonly switchLearningObserved: boolean;
  readonly icmpSuccessObserved: boolean;
}

const defaultTopology = createDefaultTopology();

export const twoPcSwitchTroubleshooting: TroubleshootingLabScenario = {
  key: "two-pc-switch-troubleshooting",
  title: "Repair PC B's IPv4 configuration",
  eyebrow: "Milestone 5 · guided troubleshooting lab",
  description:
    "The links are connected, but PC A cannot reach PC B. Use the engine's configuration, timeline, ARP, and MAC evidence to find and repair the fault.",
  goal: "Repair the IPv4 configuration, then complete a real engine-backed ping from PC A to PC B.",
  sourcePcId: "pc-a",
  destinationPcId: "pc-b",
  sourceAddress: "192.168.10.10",
  faultyAddress: "192.168.20.20",
  correctAddress: "192.168.10.20",
  intendedSubnetMask: "255.255.255.0",
  initialTopology: {
    ...defaultTopology,
    devices: defaultTopology.devices.map((device) =>
      device.type === "pc" && device.id === "pc-b" ? { ...device, ipv4: "192.168.20.20" } : device,
    ),
  },
  hints: [
    {
      id: "compare-addresses",
      label: "Compare the IPv4 addresses",
      text: "Inspect both PCs. Compare the network portions of their IPv4 addresses using the subnet mask.",
    },
    {
      id: "read-the-failure",
      label: "Read the engine failure",
      text: "A no-gateway event means the destination looks remote under the current mask. This lab has no router to reach a different network.",
    },
    {
      id: "repair-pc-b",
      label: "Choose the repair",
      text: "Keep PC A at 192.168.10.10/24 and change PC B to 192.168.10.20/24, then apply the configuration before sending another ping.",
    },
  ],
};

function runtimePc(
  snapshot: RuntimeSnapshot,
  id: string,
): Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "pc" }> | undefined {
  return snapshot.topology.devices.find(
    (device): device is Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "pc" }> =>
      device.type === "pc" && device.id === id,
  );
}

export function hasExpectedTroubleshootingConfiguration(
  snapshot: RuntimeSnapshot,
  scenario: TroubleshootingLabScenario = twoPcSwitchTroubleshooting,
): boolean {
  const source = runtimePc(snapshot, scenario.sourcePcId);
  const destination = runtimePc(snapshot, scenario.destinationPcId);

  return Boolean(
    source &&
    destination &&
    source.ipv4 === scenario.sourceAddress &&
    source.subnetMask.value === scenario.intendedSubnetMask &&
    source.adminState === "up" &&
    destination.ipv4 === scenario.correctAddress &&
    destination.subnetMask.value === scenario.intendedSubnetMask &&
    destination.adminState === "up",
  );
}

export function troubleshootingEvidence(
  snapshot: RuntimeSnapshot,
  events: readonly SimulationEvent[],
  scenario: TroubleshootingLabScenario = twoPcSwitchTroubleshooting,
): TroubleshootingEvidence {
  return {
    failureObserved: snapshot.pingResults.some((result) => result.status === "failed"),
    noGatewayObserved: events.some((event) => event.type === "ipv4.no_gateway"),
    arpObserved:
      events.some((event) => event.type === "arp.requested") &&
      events.some((event) => event.type === "arp.replied"),
    switchLearningObserved: events.some((event) => event.type === "mac.learned"),
    icmpSuccessObserved:
      snapshot.pingResults.some(
        (result) =>
          result.status === "success" &&
          result.source === scenario.sourcePcId &&
          result.destination === scenario.correctAddress,
      ) && events.some((event) => event.type === "icmp.completed"),
  };
}

export function isTroubleshootingLabComplete(
  snapshot: RuntimeSnapshot,
  events: readonly SimulationEvent[],
  scenario: TroubleshootingLabScenario = twoPcSwitchTroubleshooting,
): boolean {
  return (
    hasExpectedTroubleshootingConfiguration(snapshot, scenario) &&
    troubleshootingEvidence(snapshot, events, scenario).icmpSuccessObserved
  );
}

export function troubleshootingProgress(
  snapshot: RuntimeSnapshot,
  events: readonly SimulationEvent[],
  scenario: TroubleshootingLabScenario = twoPcSwitchTroubleshooting,
): TroubleshootingLabProgress {
  if (isTroubleshootingLabComplete(snapshot, events, scenario)) {
    return "complete";
  }
  if (hasExpectedTroubleshootingConfiguration(snapshot, scenario)) {
    return "configuration_repaired";
  }
  if (troubleshootingEvidence(snapshot, events, scenario).failureObserved) {
    return "failure_observed";
  }
  return "investigate";
}
