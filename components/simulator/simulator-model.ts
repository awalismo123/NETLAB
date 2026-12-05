import type { RuntimeSnapshot, SimulationEvent, SimulationEventType } from "@netlab/network-engine";

export type SimulatorTone = "success" | "info" | "warning" | "danger" | "neutral";

export interface SimulatorLinkReference {
  readonly pcId: string;
  readonly switchId: string;
  readonly switchPortId: string;
  readonly state: "up" | "down";
}

export interface EventPresentation {
  readonly title: string;
  readonly beginner: string;
  readonly technical: string;
  readonly tone: SimulatorTone;
}

const EVENT_PRESENTATIONS: Record<SimulationEventType, EventPresentation> = {
  "command.accepted": {
    title: "Command accepted",
    beginner: "The engine accepted the action and is ready to process it step by step.",
    technical: "The validated command was accepted and its deterministic work was queued.",
    tone: "success",
  },
  "frame.created": {
    title: "Ethernet frame created",
    beginner: "A real Ethernet frame has been built for the next part of the exchange.",
    technical:
      "The engine created a bounded Ethernet frame with a supported EtherType and payload size.",
    tone: "info",
  },
  "frame.entered_switch": {
    title: "Frame entered the switch",
    beginner: "The frame arrived at the switch through the shown ingress port.",
    technical:
      "The frame crossed the modeled PC-to-switch link and reached the switch ingress port.",
    tone: "info",
  },
  "frame.forwarded": {
    title: "Known-unicast frame forwarded",
    beginner: "The switch knows the destination port and sent the frame only there.",
    technical:
      "The switch lookup hit a learned destination MAC and selected one eligible egress port.",
    tone: "success",
  },
  "frame.flooded": {
    title: "Frame flooded",
    beginner: "The switch sent the frame to every eligible port except the port where it arrived.",
    technical: "The switch used broadcast or unknown-unicast flooding with ingress-port exclusion.",
    tone: "warning",
  },
  "frame.delivered": {
    title: "Frame delivered",
    beginner: "The frame reached the destination PC through the selected switch link.",
    technical:
      "The frame crossed the selected switch egress link and was delivered to the target interface.",
    tone: "success",
  },
  "frame.dropped": {
    title: "Frame dropped",
    beginner:
      "The frame could not continue because an interface, link, port, or frame rule rejected it.",
    technical: "The engine recorded a frame drop with the causal reason in the event details.",
    tone: "danger",
  },
  "mac.learned": {
    title: "MAC address learned",
    beginner: "The switch has learned which port this source computer is connected to.",
    technical:
      "Source-MAC learning updated the switch forwarding table with the ingress port and virtual time.",
    tone: "success",
  },
  "mac.lookup_hit": {
    title: "MAC lookup hit",
    beginner: "The switch found a learned destination port for this frame.",
    technical: "The destination-MAC lookup returned a learned forwarding-table entry.",
    tone: "success",
  },
  "mac.lookup_miss": {
    title: "MAC lookup miss",
    beginner: "The switch does not know the destination port yet, so it will flood the frame.",
    technical:
      "The destination-MAC lookup missed or identified broadcast behavior, so the frame uses flooding.",
    tone: "warning",
  },
  "arp.requested": {
    title: "ARP request broadcast",
    beginner:
      "The source PC is asking which device owns the local IP address before sending the ping.",
    technical:
      "The source emitted an ARP request with an Ethernet broadcast destination for the local IPv4 target.",
    tone: "warning",
  },
  "arp.replied": {
    title: "ARP reply generated",
    beginner: "The destination PC answered with the MAC address for its IPv4 address.",
    technical: "The target generated an ARP reply addressed to the requesting interface MAC.",
    tone: "success",
  },
  "arp.cache_hit": {
    title: "ARP cache hit",
    beginner:
      "The source PC already knows the destination's MAC address, so it does not need to ask again.",
    technical: "A non-expired IPv4-to-MAC entry was reused from the source PC's ARP cache.",
    tone: "info",
  },
  "arp.cache_updated": {
    title: "ARP cache updated",
    beginner: "The source PC remembered the IPv4-to-MAC answer for a later packet.",
    technical:
      "The source PC stored the validated ARP reply with virtual learned and expiry times.",
    tone: "success",
  },
  "arp.failed": {
    title: "ARP failed",
    beginner: "The local MAC address could not be resolved, so the ping cannot continue.",
    technical: "The engine recorded an ARP-phase failure and attached the causal reason.",
    tone: "danger",
  },
  "ipv4.configuration_validated": {
    title: "IPv4 decision validated",
    beginner: "The engine checked the address and subnet settings for this step.",
    technical: "The source IPv4 address and subnet mask produced a valid local-delivery decision.",
    tone: "info",
  },
  "ipv4.no_gateway": {
    title: "No gateway available",
    beginner:
      "The destination looks remote under this subnet mask, but this small network has no router.",
    technical:
      "The source classified the destination as remote and the fixed MVP topology has no gateway.",
    tone: "danger",
  },
  "icmp.echo_requested": {
    title: "ICMP Echo Request",
    beginner: "The source PC sent the ping question after the local MAC address was available.",
    technical:
      "The engine encapsulated an ICMP Echo Request in IPv4 and then in an Ethernet frame.",
    tone: "info",
  },
  "icmp.echo_replied": {
    title: "ICMP Echo Reply generated",
    beginner: "The destination PC received the ping question and generated its reply.",
    technical:
      "The destination created an ICMP Echo Reply preserving the request identifier, sequence, and payload.",
    tone: "success",
  },
  "icmp.completed": {
    title: "Ping completed",
    beginner: "The Echo Reply returned, so the engine reports a successful ping.",
    technical:
      "The pending ping received its Echo Reply and entered the successful terminal result state.",
    tone: "success",
  },
  "icmp.failed": {
    title: "Ping failed",
    beginner:
      "The engine stopped this ping and recorded the reason instead of pretending it succeeded.",
    technical:
      "The pending ping entered a failed terminal result state with the reported phase and reason.",
    tone: "danger",
  },
  "simulation.completed": {
    title: "Simulation completed",
    beginner: "There is no more scheduled work for the current experiment.",
    technical:
      "The deterministic event queue is empty and the runtime reached its completed outcome.",
    tone: "success",
  },
  "simulation.limit_exceeded": {
    title: "Execution limit reached",
    beginner: "The engine stopped safely at a configured limit instead of running without a bound.",
    technical:
      "The runtime cleared pending work and entered the limit-exceeded outcome with a typed reason.",
    tone: "warning",
  },
  "simulation.error": {
    title: "Simulation error",
    beginner: "The engine found an internal or malformed-state error and stopped safely.",
    technical: "The runtime emitted a terminal simulation error with its typed details.",
    tone: "danger",
  },
};

export function getEventPresentation(event: SimulationEvent): EventPresentation {
  return EVENT_PRESENTATIONS[event.type];
}

export function deviceLabel(deviceId: string): string {
  if (deviceId === "pc-a") {
    return "PC A";
  }
  if (deviceId === "pc-b") {
    return "PC B";
  }
  if (deviceId === "switch-1") {
    return "Ethernet switch";
  }
  return deviceId.replaceAll("-", " ");
}

export function detailValue(
  event: SimulationEvent,
  key: string,
): string | number | boolean | undefined {
  return event.details?.[key];
}

export function eventDetailEntries(
  event: SimulationEvent,
): readonly (readonly [string, string | number | boolean])[] {
  return Object.entries(event.details ?? {}).sort(([left], [right]) => left.localeCompare(right));
}

export function eventDestination(event: SimulationEvent): string | undefined {
  if (event.destinationDevice) {
    return event.destinationDevice;
  }
  const port =
    detailValue(event, "egressPort") ??
    detailValue(event, "destinationPort") ??
    detailValue(event, "port");
  return typeof port === "string" ? `port ${port}` : undefined;
}

const FRAME_EVENT_TYPES: ReadonlySet<SimulationEventType> = new Set([
  "frame.created",
  "frame.entered_switch",
  "frame.forwarded",
  "frame.flooded",
  "frame.delivered",
  "frame.dropped",
  "mac.learned",
  "mac.lookup_hit",
  "mac.lookup_miss",
]);

const MESSAGE_EVENT_TYPES: ReadonlySet<SimulationEventType> = new Set([
  "arp.requested",
  "arp.replied",
  "arp.cache_updated",
  "icmp.echo_requested",
  "icmp.echo_replied",
]);

export function eventFrameId(event: SimulationEvent): string | undefined {
  return FRAME_EVENT_TYPES.has(event.type) ? event.frameId : undefined;
}

export function eventMessageId(event: SimulationEvent): string | undefined {
  return MESSAGE_EVENT_TYPES.has(event.type) ? event.messageId : undefined;
}

export function eventHasFrame(event: SimulationEvent): boolean {
  return Boolean(eventFrameId(event));
}

export function eventTouchesDevice(event: SimulationEvent, deviceId: string): boolean {
  return (
    event.actor === deviceId ||
    event.sourceDevice === deviceId ||
    event.destinationDevice === deviceId
  );
}

export function eventTouchesLink(event: SimulationEvent, link: SimulatorLinkReference): boolean {
  if (!eventFrameId(event)) {
    return false;
  }
  if (event.actor === link.pcId) {
    return true;
  }
  if (event.actor !== link.switchId) {
    const port = detailValue(event, "port");
    return port === link.switchPortId;
  }
  if (event.type === "frame.flooded") {
    const ingressPort = detailValue(event, "ingressPort") ?? event.portId;
    return link.state === "up" && ingressPort !== link.switchPortId;
  }
  const port =
    detailValue(event, "egressPort") ??
    detailValue(event, "port") ??
    detailValue(event, "ingressPort") ??
    event.portId;
  return port === link.switchPortId;
}

export function eventToneClasses(tone: SimulatorTone): string {
  switch (tone) {
    case "success":
      return "border-primary/30 bg-primary/[0.08] text-primary";
    case "info":
      return "border-sky-300/25 bg-sky-300/[0.08] text-sky-200";
    case "warning":
      return "border-accent/30 bg-accent/[0.08] text-accent";
    case "danger":
      return "border-danger/30 bg-danger/[0.08] text-danger";
    case "neutral":
      return "border-border bg-surface text-muted";
  }
}

export function snapshotDevice(
  snapshot: RuntimeSnapshot,
  deviceId: string,
): RuntimeSnapshot["topology"]["devices"][number] | undefined {
  return snapshot.topology.devices.find((device) => device.id === deviceId);
}

export function isRuntimePc(
  device: RuntimeSnapshot["topology"]["devices"][number],
): device is Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "pc" }> {
  return device.type === "pc";
}

export function isRuntimeSwitch(
  device: RuntimeSnapshot["topology"]["devices"][number],
): device is Extract<RuntimeSnapshot["topology"]["devices"][number], { type: "switch" }> {
  return device.type === "switch";
}
