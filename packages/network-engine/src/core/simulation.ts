import { VirtualClock } from "./clock";
import { DeterministicEventQueue, type ScheduledWork } from "./event-queue";
import {
  ENGINE_VERSION,
  engineError,
  hasOnlyKeys,
  isRecord,
  type EngineError,
  type EngineErrorDetails,
} from "./errors";
import type { EventTrace, SimulationEvent, SimulationEventType } from "./events";
import type {
  SimulationCommand,
  SimulationLimits,
  RunOptions,
  PcConfigurationPatch,
} from "./commands";
import { asPcId, type PcId } from "./ids";
import { err, ok, type Result } from "./result";
import { createArpReply, createArpRequest, isArpReplyFor, isArpRequestFor } from "../protocols/arp";
import { createIcmpEchoReply, createIcmpEchoRequest, createIPv4Packet } from "../protocols/icmp";
import { createEthernetFrame, type EthernetFrame } from "../model/ethernet-frame";
import { isInterfaceAvailable, type EthernetInterface } from "../model/ethernet-interface";
import {
  parseIPv4Address,
  parseSubnetMask,
  sameSubnet,
  type IPv4Address,
  type IPv4SubnetMask,
} from "../model/ipv4";
import {
  createDefaultTopology,
  validateTopology,
  type EthernetLinkRuntime,
  type PcRuntime,
  type StaticIPv4Configuration,
  type ValidatedTopology,
} from "../model/topology";
import { BROADCAST_MAC, parseMacAddress, type MacAddress } from "../model/mac";
import { EthernetSwitch, type SwitchForwardingDecision, type SwitchPort } from "../model/switch";
import type { ArpCacheEntry, ArpCacheSnapshot, PingResult } from "../model/tables";
const DEFAULT_LIMITS: Required<SimulationLimits> = {
  maxEvents: 512,
  maxVirtualTime: 512,
  maxPayloadBytes: 1500,
  maxCommands: 64,
  maxQueuedEvents: 512,
};
const ARP_CACHE_TTL = 120;

type FramePurpose = "arp_request" | "arp_reply" | "icmp_request" | "icmp_reply";

type FrameContext = {
  readonly sourcePcId: PcId;
  readonly purpose: FramePurpose;
  readonly pingId?: string;
};

interface StoredFrame {
  readonly frame: EthernetFrame;
  readonly context: FrameContext;
}

interface MutablePc {
  readonly id: PcId;
  interface: EthernetInterface;
  ipv4: StaticIPv4Configuration;
}

interface PendingPing {
  readonly pingId: string;
  readonly sourcePcId: PcId;
  readonly destination: IPv4Address;
  status: "pending" | "finishing" | "completed" | "failed";
  failureReason?: string;
  failurePhase?: "configuration" | "arp" | "icmp";
}

type WorkItem =
  | { readonly kind: "begin_ping"; readonly pingId: string }
  | { readonly kind: "resolve_ping"; readonly pingId: string }
  | { readonly kind: "begin_icmp_request"; readonly pingId: string }
  | { readonly kind: "create_frame"; readonly frame: EthernetFrame; readonly context: FrameContext }
  | { readonly kind: "frame_to_switch"; readonly frameId: string }
  | { readonly kind: "switch_decision"; readonly frameId: string; readonly ingressPortId: string }
  | {
      readonly kind: "switch_route";
      readonly frameId: string;
      readonly decision: SwitchForwardingDecision;
    }
  | {
      readonly kind: "switch_forward";
      readonly frameId: string;
      readonly decision: SwitchForwardingDecision;
    }
  | { readonly kind: "deliver_frame"; readonly frameId: string; readonly portId: string }
  | { readonly kind: "receive_frame"; readonly frameId: string; readonly pcId: PcId }
  | { readonly kind: "finish_ping"; readonly pingId: string };

interface RuntimeTopologySnapshot {
  readonly engineVersion: string;
  readonly topologySchemaVersion: number;
  readonly devices: readonly RuntimeDeviceSnapshot[];
  readonly links: readonly RuntimeLinkSnapshot[];
}

type RuntimeDeviceSnapshot =
  | {
      readonly type: "pc";
      readonly id: PcId;
      readonly interfaceId: string;
      readonly mac: MacAddress;
      readonly ipv4: IPv4Address;
      readonly subnetMask: IPv4SubnetMask;
      readonly adminState: "up" | "down";
    }
  | {
      readonly type: "switch";
      readonly id: string;
      readonly ports: readonly { readonly id: string; readonly adminState: "up" | "down" }[];
    };

interface RuntimeLinkSnapshot {
  readonly type: "ethernet-link";
  readonly id: string;
  readonly pcId: PcId;
  readonly pcInterfaceId: string;
  readonly switchId: string;
  readonly switchPortId: string;
  readonly state: "up" | "down";
}

export interface RuntimeSnapshot {
  readonly engineVersion: string;
  readonly topologySchemaVersion: number;
  readonly virtualTime: number;
  readonly topology: RuntimeTopologySnapshot;
  readonly macTable: readonly {
    readonly mac: MacAddress;
    readonly portId: string;
    readonly learnedAt: number;
  }[];
  readonly arpCaches: readonly ArpCacheSnapshot[];
  readonly pingResults: readonly PingResult[];
  readonly pendingWork: number;
  readonly eventCount: number;
  readonly commandCount: number;
  readonly outcome: "idle" | "running" | "completed" | "stopped" | "limit_exceeded" | "error";
  readonly lastError?: EngineError;
}

export interface SimulationRun {
  readonly finalState: Readonly<RuntimeSnapshot>;
  readonly events: readonly SimulationEvent[];
  readonly outcome: "completed" | "stopped" | "limit_exceeded" | "error";
  readonly error?: EngineError;
}

export interface NetworkSimulation {
  dispatch(command: SimulationCommand): Result<void, EngineError>;
  step(): Result<SimulationEvent | null, EngineError>;
  run(options?: RunOptions): Result<SimulationRun, EngineError>;
  snapshot(): Readonly<RuntimeSnapshot>;
  trace(): Readonly<EventTrace>;
  reset(): void;
}

export function createNetworkSimulation(
  input: unknown = createDefaultTopology(),
  limits: SimulationLimits = DEFAULT_LIMITS,
): Result<NetworkSimulation, EngineError> {
  const topologyResult = validateTopology(input);
  if (!topologyResult.ok) {
    return topologyResult;
  }
  const limitsResult = normalizeLimits(limits);
  if (!limitsResult.ok) {
    return limitsResult;
  }

  return ok(new DeterministicNetworkSimulation(topologyResult.value, limitsResult.value));
}

export const createSimulation = createNetworkSimulation;

class DeterministicNetworkSimulation implements NetworkSimulation {
  private readonly initialTopology: ValidatedTopology;
  private readonly limits: Required<SimulationLimits>;
  private readonly clock = new VirtualClock();
  private readonly queue = new DeterministicEventQueue<WorkItem>();
  private readonly events: SimulationEvent[] = [];
  private readonly frames = new Map<string, StoredFrame>();
  private readonly frameContexts = new Map<string, FrameContext>();
  private readonly pendingPings = new Map<string, PendingPing>();
  private readonly pingResults: PingResult[] = [];
  private readonly arpCaches = new Map<PcId, Map<IPv4Address, ArpCacheEntry>>();
  private readonly pcs = new Map<PcId, MutablePc>();
  private readonly linksByPc = new Map<PcId, EthernetLinkRuntime>();
  private readonly linksByPort = new Map<string, EthernetLinkRuntime>();
  private readonly switchModel: EthernetSwitch;
  private readonly workSequence = { value: 0 };
  private eventSequence = 0;
  private frameSequence = 0;
  private messageSequence = 0;
  private pingSequence = 0;
  private commandCount = 0;
  private outcome: RuntimeSnapshot["outcome"] = "idle";
  private lastError: EngineError | undefined;

  public constructor(topology: ValidatedTopology, limits: Required<SimulationLimits>) {
    this.initialTopology = topology;
    this.limits = limits;
    for (const pc of topology.pcs) {
      this.pcs.set(pc.id, clonePc(pc));
      this.arpCaches.set(pc.id, new Map());
    }
    for (const link of topology.links) {
      this.linksByPc.set(link.pcId, link);
      this.linksByPort.set(link.switchPortId, link);
    }

    const ports: SwitchPort[] = topology.switch.ports.map((port) => ({
      id: port.id,
      adminState: port.adminState,
      linkState: this.linksByPort.has(port.id)
        ? (this.linksByPort.get(port.id)?.state ?? "down")
        : "down",
    }));
    this.switchModel = new EthernetSwitch({ ports });
  }

  public dispatch(command: SimulationCommand): Result<void, EngineError> {
    if (!isRecord(command) || typeof command.type !== "string") {
      return err(
        engineError("invalid_command", "A simulation command needs a supported type.", "command"),
      );
    }
    if (command.type === "reset") {
      if (!hasOnlyKeys(command, ["type"])) {
        return err(
          engineError(
            "invalid_command",
            "The reset command contains an unsupported field.",
            "command",
          ),
        );
      }
      this.reset();
      return ok(undefined);
    }
    if (this.commandCount >= this.limits.maxCommands) {
      return err(
        engineError(
          "command_limit_exceeded",
          "The simulation command limit has been reached.",
          "command",
        ),
      );
    }

    if (command.type === "configure_pc") {
      if (!hasOnlyKeys(command, ["type", "pc", "patch"])) {
        return err(
          engineError(
            "invalid_command",
            "The configure_pc command contains an unsupported field.",
            "command",
          ),
        );
      }
      return this.dispatchConfigure(command.pc, command.patch);
    }
    if (command.type === "send_ping") {
      if (!hasOnlyKeys(command, ["type", "source", "destination"])) {
        return err(
          engineError(
            "invalid_command",
            "The send_ping command contains an unsupported field.",
            "command",
          ),
        );
      }
      return this.dispatchPing(command.source, command.destination);
    }

    return err(
      engineError("invalid_command", "Unsupported simulation command type.", "command.type"),
    );
  }

  public step(): Result<SimulationEvent | null, EngineError> {
    if (this.outcome === "limit_exceeded" || this.outcome === "error") {
      return ok(null);
    }
    if (this.queue.size === 0) {
      if (this.outcome === "running") {
        const event = this.emit("simulation.completed", "engine", "Simulation queue is empty.");
        this.outcome = "completed";
        return ok(event ?? null);
      }
      return ok(null);
    }

    if (this.events.length >= this.limits.maxEvents - 1) {
      const event = this.markLimit("maxEvents", "The simulation event limit was reached.");
      return ok(event ?? null);
    }

    const scheduled = this.queue.dequeue();
    if (!scheduled) {
      return ok(null);
    }
    if (scheduled.time > this.limits.maxVirtualTime) {
      const event = this.markLimit(
        "maxVirtualTime",
        "The simulation virtual-time limit was reached.",
      );
      return ok(event ?? null);
    }

    this.clock.advanceTo(scheduled.time);
    const before = this.events.length;
    const result = this.processWork(scheduled.value);
    if (!result.ok) {
      if (result.error.code === "execution_limit_exceeded") {
        const event = this.markLimit(result.error.path ?? "execution", result.error.message);
        return ok(event ?? null);
      }
      this.outcome = "error";
      this.lastError = result.error;
      this.queue.clear();
      const event = this.emit(
        "simulation.error",
        "engine",
        result.error.message,
        result.error.message,
        result.error.details,
      );
      return ok(event ?? null);
    }

    return ok(this.events[before] ?? null);
  }

  public run(options: RunOptions = {}): Result<SimulationRun, EngineError> {
    if (this.outcome === "idle" && this.queue.size === 0) {
      this.outcome = "completed";
    }

    let steps = 0;
    while (this.outcome === "running") {
      if (options.maxSteps !== undefined && steps >= options.maxSteps) {
        const event = this.markStopped("The run stopped at its requested step limit.");
        if (event) {
          break;
        }
      }
      const stepResult = this.step();
      if (!stepResult.ok) {
        return stepResult;
      }
      steps += 1;
      if (this.queue.size === 0 && this.outcome === "running") {
        this.step();
      }
      if (
        stepResult.value?.type === "simulation.limit_exceeded" ||
        stepResult.value?.type === "simulation.error"
      ) {
        break;
      }
    }

    const outcome: SimulationRun["outcome"] =
      this.outcome === "limit_exceeded"
        ? "limit_exceeded"
        : this.outcome === "error"
          ? "error"
          : this.outcome === "stopped"
            ? "stopped"
            : "completed";

    return ok({
      finalState: this.snapshot(),
      events: this.events.map(cloneEvent),
      outcome,
      ...(this.lastError ? { error: cloneEngineError(this.lastError) } : {}),
    });
  }

  public trace(): Readonly<EventTrace> {
    return {
      events: this.events.map(cloneEvent),
      ...(this.lastError ? { lastError: cloneEngineError(this.lastError) } : {}),
    };
  }

  public snapshot(): Readonly<RuntimeSnapshot> {
    return {
      engineVersion: ENGINE_VERSION,
      topologySchemaVersion: this.initialTopology.topologySchemaVersion,
      virtualTime: this.clock.now(),
      topology: this.snapshotTopology(),
      macTable: this.switchModel.snapshot().map((entry) => ({ ...entry })),
      arpCaches: [...this.arpCaches.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([pcId, cache]) => ({
          pcId,
          entries: [...cache.values()]
            .map((entry) => ({ ...entry }))
            .sort((left, right) => left.protocolAddress.localeCompare(right.protocolAddress)),
        })),
      pingResults: this.pingResults.map((result) => ({ ...result })),
      pendingWork: this.queue.size,
      eventCount: this.events.length,
      commandCount: this.commandCount,
      outcome: this.outcome,
      ...(this.lastError ? { lastError: cloneEngineError(this.lastError) } : {}),
    };
  }

  public reset(): void {
    this.clock.reset();
    this.queue.clear();
    this.events.length = 0;
    this.frames.clear();
    this.frameContexts.clear();
    this.pendingPings.clear();
    this.pingResults.length = 0;
    this.switchModel.reset();
    for (const [pcId, cache] of this.arpCaches) {
      cache.clear();
      const initialPc = this.initialTopology.pcs.find((pc) => pc.id === pcId);
      if (initialPc) {
        this.pcs.set(pcId, clonePc(initialPc));
      }
    }
    this.workSequence.value = 0;
    this.eventSequence = 0;
    this.frameSequence = 0;
    this.messageSequence = 0;
    this.pingSequence = 0;
    this.commandCount = 0;
    this.outcome = "idle";
    this.lastError = undefined;
  }

  private dispatchConfigure(
    pcValue: string,
    patch: PcConfigurationPatch,
  ): Result<void, EngineError> {
    const pcId = asPcId(pcValue);
    const current = this.pcs.get(pcId);
    if (!current || !isRecord(patch)) {
      return err(
        engineError(
          "invalid_command",
          "configure_pc needs a known PC and patch object.",
          "command",
        ),
      );
    }
    if (!hasOnlyPatchKeys(patch)) {
      return err(
        engineError(
          "invalid_command",
          "The PC configuration patch contains an unsupported field.",
          "command.patch",
        ),
      );
    }

    const next = parsePatchedPc(current, patch);
    if (!next.ok) {
      return next;
    }
    const duplicateResult = this.checkConfigurationUniqueness(pcId, next.value);
    if (!duplicateResult.ok) {
      return duplicateResult;
    }
    if (this.events.length >= this.limits.maxEvents - 1) {
      return err(
        engineError(
          "execution_limit_exceeded",
          "The event limit leaves no room for this command.",
          "command",
        ),
      );
    }
    if (this.commandCount >= this.limits.maxCommands) {
      return err(
        engineError("execution_limit_exceeded", "The command limit has been reached.", "command"),
      );
    }

    this.pcs.set(pcId, next.value);
    this.invalidateLearnedState();
    this.commandCount += 1;
    this.outcome = "running";
    this.emit("command.accepted", "engine", `Configuration for ${pcId} was accepted.`);
    this.emit(
      "ipv4.configuration_validated",
      pcId,
      `Configuration for ${pcId} is valid.`,
      "configure_pc",
      { addressChanged: patch.ipv4 !== undefined, maskChanged: patch.subnetMask !== undefined },
    );
    return ok(undefined);
  }

  private dispatchPing(sourceValue: string, destinationValue: string): Result<void, EngineError> {
    const sourceId = asPcId(sourceValue);
    const source = this.pcs.get(sourceId);
    if (!source || typeof destinationValue !== "string") {
      return err(
        engineError(
          "invalid_command",
          "send_ping needs a known source PC and IPv4 destination.",
          "command",
        ),
      );
    }
    const destinationResult = parseIPv4Address(destinationValue);
    if (!destinationResult.ok) {
      return destinationResult;
    }
    if (this.queue.size >= this.limits.maxQueuedEvents) {
      return err(
        engineError(
          "execution_limit_exceeded",
          "The simulation queue limit has been reached.",
          "command",
        ),
      );
    }
    if (this.commandCount >= this.limits.maxCommands) {
      return err(
        engineError("execution_limit_exceeded", "The command limit has been reached.", "command"),
      );
    }
    if (this.events.length >= this.limits.maxEvents - 1) {
      return err(
        engineError(
          "execution_limit_exceeded",
          "The event limit leaves no room for this command.",
          "command",
        ),
      );
    }
    if (this.clock.now() + 1 > this.limits.maxVirtualTime) {
      return err(
        engineError(
          "execution_limit_exceeded",
          "The virtual-time limit leaves no room for this command.",
          "command",
        ),
      );
    }

    const pingId = this.allocatePingId();
    this.pendingPings.set(pingId, {
      pingId,
      sourcePcId: source.id,
      destination: destinationResult.value,
      status: "pending",
    });
    this.commandCount += 1;
    this.outcome = "running";
    this.emit("command.accepted", "engine", `Ping command ${pingId} was accepted.`, "send_ping", {
      source: source.id,
      destination: destinationResult.value,
    });
    const scheduleResult = this.schedule({ kind: "begin_ping", pingId }, `ping:${pingId}`);
    if (!scheduleResult.ok) {
      this.pendingPings.delete(pingId);
      this.commandCount -= 1;
      return scheduleResult;
    }
    return ok(undefined);
  }

  private processWork(work: WorkItem): Result<void, EngineError> {
    switch (work.kind) {
      case "begin_ping":
        return this.handleBeginPing(work.pingId);
      case "resolve_ping":
        return this.handleResolvePing(work.pingId);
      case "begin_icmp_request":
        return this.handleBeginIcmpRequest(work.pingId);
      case "create_frame":
        return this.handleCreateFrame(work.frame, work.context);
      case "frame_to_switch":
        return this.handleFrameToSwitch(work.frameId);
      case "switch_decision":
        return this.handleSwitchDecision(work.frameId, work.ingressPortId);
      case "switch_route":
        return this.handleSwitchRoute(work.frameId, work.decision);
      case "switch_forward":
        return this.handleSwitchForward(work.frameId, work.decision);
      case "deliver_frame":
        return this.handleDeliverFrame(work.frameId, work.portId);
      case "receive_frame":
        return this.handleReceiveFrame(work.frameId, work.pcId);
      case "finish_ping":
        return this.handleFinishPing(work.pingId);
    }
  }

  private handleBeginPing(pingId: string): Result<void, EngineError> {
    const ping = this.pendingPings.get(pingId);
    if (!ping || ping.status !== "pending") {
      return err(engineError("state_error", "The pending ping was not found.", "pingId"));
    }
    const source = this.pcs.get(ping.sourcePcId);
    if (!source) {
      return err(
        engineError("state_error", "The ping source disappeared from the topology.", "ping.source"),
      );
    }
    const destinationPc = this.findPcByAddress(ping.destination);
    const local = sameSubnet(source.ipv4.address, ping.destination, source.ipv4.subnetMask);
    if (!local) {
      this.emit(
        "ipv4.no_gateway",
        source.id,
        `${source.id} considers ${ping.destination} remote, but the MVP has no gateway.`,
        "subnet_decision",
        { destination: ping.destination },
      );
      return this.schedulePingFailure(ping, "no_gateway", "configuration");
    }

    this.emit(
      "ipv4.configuration_validated",
      source.id,
      `${ping.destination} is local under ${source.id}'s configured subnet.`,
      "subnet_decision",
      { destination: ping.destination, destinationPresent: destinationPc !== undefined },
    );
    return this.schedule({ kind: "resolve_ping", pingId }, `ping:${pingId}:resolve-arp`);
  }

  private handleResolvePing(pingId: string): Result<void, EngineError> {
    const ping = this.pendingPings.get(pingId);
    if (!ping || ping.status !== "pending") {
      return err(
        engineError(
          "state_error",
          "The pending ping was not found during ARP resolution.",
          "pingId",
        ),
      );
    }
    const source = this.pcs.get(ping.sourcePcId);
    if (!source) {
      return err(
        engineError(
          "state_error",
          "The ping source disappeared during ARP resolution.",
          "ping.source",
        ),
      );
    }
    if (!this.isPcOperational(source.id)) {
      this.emit(
        "arp.failed",
        source.id,
        `${source.id} cannot issue ARP while its interface or link is down.`,
        "interface_state",
      );
      return this.schedulePingFailure(ping, "source_interface_unavailable", "arp");
    }

    const cache = this.arpCaches.get(source.id);
    const cached = cache?.get(ping.destination);
    if (cached && cached.expiresAt > this.clock.now()) {
      this.emit(
        "arp.cache_hit",
        source.id,
        `${source.id} reused a cached MAC for ${ping.destination}.`,
        "arp_cache",
        { destination: ping.destination, expiresAt: cached.expiresAt },
      );
      return this.schedule({ kind: "begin_icmp_request", pingId }, `ping:${pingId}:cached-arp`);
    }

    const messageId = this.allocateMessageId("arp");
    const request = createArpRequest({
      messageId,
      senderProtocolAddress: source.ipv4.address,
      senderHardwareAddress: source.interface.mac,
      targetProtocolAddress: ping.destination,
    });
    this.emit(
      "arp.requested",
      source.id,
      `${source.id} broadcast an ARP request for ${ping.destination}.`,
      "local_destination_without_cached_mac",
      { destination: ping.destination },
      undefined,
      messageId,
    );
    const frameResult = createEthernetFrame(
      {
        frameId: this.allocateFrameId(),
        sourceMac: source.interface.mac,
        destinationMac: BROADCAST_MAC,
        payload: { kind: "arp", message: request },
      },
      this.limits.maxPayloadBytes,
    );
    if (!frameResult.ok) {
      return this.schedulePingFailure(ping, "arp_request_frame_invalid", "arp", frameResult.error);
    }
    return this.scheduleFrame(frameResult.value, {
      sourcePcId: source.id,
      purpose: "arp_request",
      pingId,
    });
  }

  private handleBeginIcmpRequest(pingId: string): Result<void, EngineError> {
    const ping = this.pendingPings.get(pingId);
    if (!ping || ping.status !== "pending") {
      return err(
        engineError("state_error", "The pending ping was not found before ICMP request.", "pingId"),
      );
    }
    const source = this.pcs.get(ping.sourcePcId);
    const cache = source ? this.arpCaches.get(source.id) : undefined;
    const cached = cache?.get(ping.destination);
    if (!source || !cached || cached.expiresAt <= this.clock.now()) {
      this.emit(
        "arp.failed",
        ping.sourcePcId,
        `Ping ${pingId} has no usable ARP mapping.`,
        "arp_cache",
      );
      return this.schedulePingFailure(ping, "missing_arp_mapping", "arp");
    }

    const messageId = this.allocateMessageId("icmp");
    const icmp = createIcmpEchoRequest({
      messageId,
      identifier: this.pingSequence,
      sequence: 1,
      payload: "NETLAB",
    });
    const packet = createIPv4Packet({
      packetId: this.allocateMessageId("ipv4"),
      sourceAddress: source.ipv4.address,
      destinationAddress: ping.destination,
      payload: icmp,
    });
    this.emit(
      "icmp.echo_requested",
      source.id,
      `${source.id} sent an ICMP Echo Request to ${ping.destination}.`,
      "arp_resolution_complete",
      { destination: ping.destination },
      undefined,
      messageId,
    );
    const frameResult = createEthernetFrame(
      {
        frameId: this.allocateFrameId(),
        sourceMac: source.interface.mac,
        destinationMac: cached.hardwareAddress,
        payload: { kind: "ipv4", packet },
      },
      this.limits.maxPayloadBytes,
    );
    if (!frameResult.ok) {
      return this.schedulePingFailure(
        ping,
        "icmp_request_frame_invalid",
        "icmp",
        frameResult.error,
      );
    }
    return this.scheduleFrame(frameResult.value, {
      sourcePcId: source.id,
      purpose: "icmp_request",
      pingId,
    });
  }

  private handleCreateFrame(
    frame: EthernetFrame,
    context: FrameContext,
  ): Result<void, EngineError> {
    this.frames.set(frame.frameId, { frame, context });
    this.frameContexts.set(frame.frameId, context);
    this.emit(
      "frame.created",
      context.sourcePcId,
      `${frame.etherType.toUpperCase()} Ethernet frame ${frame.frameId} was created.`,
      context.purpose,
      { etherType: frame.etherType, payloadBytes: frame.payloadBytes },
      frame.frameId,
    );
    return this.schedule(
      { kind: "frame_to_switch", frameId: frame.frameId },
      `frame:${frame.frameId}:ingress`,
    );
  }

  private handleFrameToSwitch(frameId: string): Result<void, EngineError> {
    const stored = this.frames.get(frameId);
    if (!stored) {
      return err(
        engineError("state_error", "The frame was not found before switch ingress.", "frameId"),
      );
    }
    const link = this.linksByPc.get(stored.context.sourcePcId);
    const source = this.pcs.get(stored.context.sourcePcId);
    if (!link || !source || !this.isPcOperational(source.id)) {
      this.emit(
        "frame.dropped",
        stored.context.sourcePcId,
        `Frame ${frameId} was dropped before switch ingress.`,
        "interface_or_link_down",
        { reason: "source_interface_or_link_down" },
        frameId,
      );
      return this.failForFrame(
        stored.context,
        "source_interface_unavailable",
        stored.context.purpose.startsWith("icmp") ? "icmp" : "arp",
      );
    }
    this.emit(
      "frame.entered_switch",
      stored.context.sourcePcId,
      `Frame ${frameId} entered switch port ${link.switchPortId}.`,
      "ethernet_link",
      { ingressPort: link.switchPortId },
      frameId,
      undefined,
      link.switchPortId,
    );
    return this.schedule(
      { kind: "switch_decision", frameId, ingressPortId: link.switchPortId },
      `frame:${frameId}:decision`,
    );
  }

  private handleSwitchDecision(frameId: string, ingressPortId: string): Result<void, EngineError> {
    const stored = this.frames.get(frameId);
    if (!stored) {
      return err(
        engineError("state_error", "The frame was not found during switch decision.", "frameId"),
      );
    }
    const decisionResult = this.switchModel.receiveFrame(
      stored.frame,
      ingressPortId,
      this.clock.now(),
      this.limits.maxPayloadBytes,
    );
    if (!decisionResult.ok) {
      this.emit(
        "frame.dropped",
        this.initialTopology.switch.id,
        `Frame ${frameId} was rejected by the switch.`,
        "switch_validation",
        { reason: decisionResult.error.code },
        frameId,
      );
      return this.failForFrame(
        stored.context,
        "switch_rejected_frame",
        stored.context.purpose.startsWith("icmp") ? "icmp" : "arp",
        decisionResult.error,
      );
    }
    const decision = decisionResult.value;
    if (decision.learnedMac && decision.learnedPortId) {
      this.emit(
        "mac.learned",
        this.initialTopology.switch.id,
        `The switch ${decision.learning} MAC ${decision.learnedMac} on port ${decision.learnedPortId}.`,
        "source_mac_learning",
        { mac: decision.learnedMac, port: decision.learnedPortId, learning: decision.learning },
        frameId,
        undefined,
        decision.learnedPortId,
      );
    }
    return this.schedule({ kind: "switch_route", frameId, decision }, `frame:${frameId}:route`);
  }

  private handleSwitchRoute(
    frameId: string,
    decision: SwitchForwardingDecision,
  ): Result<void, EngineError> {
    const stored = this.frames.get(frameId);
    if (!stored) {
      return err(
        engineError("state_error", "The frame was not found during switch lookup.", "frameId"),
      );
    }
    if (decision.lookup === "hit") {
      this.emit(
        "mac.lookup_hit",
        this.initialTopology.switch.id,
        `The switch found a destination port for frame ${frameId}.`,
        "destination_mac_lookup",
        { destinationPort: decision.egressPortIds[0] ?? "" },
        frameId,
      );
    } else {
      this.emit(
        "mac.lookup_miss",
        this.initialTopology.switch.id,
        `The switch will flood frame ${frameId} within the local domain.`,
        "destination_mac_lookup",
        { lookup: decision.lookup },
        frameId,
      );
    }
    return this.schedule({ kind: "switch_forward", frameId, decision }, `frame:${frameId}:forward`);
  }

  private handleSwitchForward(
    frameId: string,
    decision: SwitchForwardingDecision,
  ): Result<void, EngineError> {
    const stored = this.frames.get(frameId);
    if (!stored) {
      return err(
        engineError("state_error", "The frame was not found during switch forwarding.", "frameId"),
      );
    }
    if (decision.action === "drop") {
      this.emit(
        "frame.dropped",
        this.initialTopology.switch.id,
        `Frame ${frameId} was dropped by the switch.`,
        "switch_forwarding",
        { reason: decision.dropReason ?? "unknown" },
        frameId,
      );
      return this.failForFrame(
        stored.context,
        decision.dropReason ?? "switch_drop",
        stored.context.purpose.startsWith("icmp") ? "icmp" : "arp",
      );
    }

    if (decision.action === "known_unicast") {
      this.emit(
        "frame.forwarded",
        this.initialTopology.switch.id,
        `Frame ${frameId} was forwarded as a known unicast.`,
        "known_unicast",
        { egressPort: decision.egressPortIds[0] ?? "" },
        frameId,
        undefined,
        decision.egressPortIds[0],
      );
    } else {
      this.emit(
        "frame.flooded",
        this.initialTopology.switch.id,
        `Frame ${frameId} was flooded as ${decision.action.replace("_", " ")}.`,
        decision.action,
        { egressCount: decision.egressPortIds.length, ingressPort: decision.ingressPortId },
        frameId,
        undefined,
        decision.ingressPortId,
      );
    }

    if (decision.egressPortIds.length === 0) {
      return this.failForFrame(
        stored.context,
        "no_eligible_egress",
        stored.context.purpose.startsWith("icmp") ? "icmp" : "arp",
      );
    }
    for (const [index, portId] of decision.egressPortIds.entries()) {
      const result = this.schedule(
        { kind: "deliver_frame", frameId, portId },
        `frame:${frameId}:delivery:${index}:${portId}`,
      );
      if (!result.ok) {
        return result;
      }
    }
    return ok(undefined);
  }

  private handleDeliverFrame(frameId: string, portId: string): Result<void, EngineError> {
    const stored = this.frames.get(frameId);
    const link = this.linksByPort.get(portId);
    if (!stored || !link) {
      return err(engineError("state_error", "The frame delivery link was not found.", "portId"));
    }
    const target = this.pcs.get(link.pcId);
    if (!target || !this.isPcOperational(target.id)) {
      this.emit(
        "frame.dropped",
        this.initialTopology.switch.id,
        `Frame ${frameId} could not reach the destination interface.`,
        "destination_link_down",
        { port: portId },
        frameId,
        undefined,
        portId,
      );
      return this.failForFrame(
        stored.context,
        "destination_interface_unavailable",
        stored.context.purpose.startsWith("icmp") ? "icmp" : "arp",
      );
    }
    this.emit(
      "frame.delivered",
      target.id,
      `Frame ${frameId} was delivered to ${target.id}.`,
      "switch_egress",
      { port: portId },
      frameId,
      undefined,
      portId,
    );
    return this.schedule(
      { kind: "receive_frame", frameId, pcId: target.id },
      `frame:${frameId}:receive:${target.id}`,
    );
  }

  private handleReceiveFrame(frameId: string, pcId: PcId): Result<void, EngineError> {
    const stored = this.frames.get(frameId);
    const target = this.pcs.get(pcId);
    if (!stored || !target) {
      return err(
        engineError("state_error", "The delivered frame could not be received.", "frameId"),
      );
    }

    if (stored.frame.payload.kind === "arp") {
      return this.handleArpPayload(stored, target);
    }
    return this.handleIPv4Payload(stored, target);
  }

  private handleArpPayload(stored: StoredFrame, target: MutablePc): Result<void, EngineError> {
    if (stored.frame.payload.kind !== "arp") {
      return err(
        engineError("state_error", "An IPv4 frame reached the ARP handler.", "frame.payload"),
      );
    }
    const message = stored.frame.payload.message;
    if (message.operation === "request") {
      if (!isArpRequestFor(message, target.ipv4.address) || !this.isPcOperational(target.id)) {
        return this.failForFrame(stored.context, "no_arp_owner", "arp");
      }
      const replyMessageId = this.allocateMessageId("arp");
      const reply = createArpReply({
        messageId: replyMessageId,
        senderProtocolAddress: target.ipv4.address,
        senderHardwareAddress: target.interface.mac,
        targetProtocolAddress: message.senderProtocolAddress,
        targetHardwareAddress: message.senderHardwareAddress,
      });
      this.emit(
        "arp.replied",
        target.id,
        `${target.id} replied to the ARP request with its MAC address.`,
        "arp_request_received",
        { target: message.senderProtocolAddress },
        undefined,
        replyMessageId,
      );
      const frameResult = createEthernetFrame(
        {
          frameId: this.allocateFrameId(),
          sourceMac: target.interface.mac,
          destinationMac: message.senderHardwareAddress,
          payload: { kind: "arp", message: reply },
        },
        this.limits.maxPayloadBytes,
      );
      if (!frameResult.ok) {
        return this.failForFrame(
          stored.context,
          "arp_reply_frame_invalid",
          "arp",
          frameResult.error,
        );
      }
      return this.scheduleFrame(frameResult.value, {
        sourcePcId: target.id,
        purpose: "arp_reply",
        pingId: stored.context.pingId,
      });
    }

    const ping = stored.context.pingId ? this.pendingPings.get(stored.context.pingId) : undefined;
    if (!ping || ping.status !== "pending") {
      return ok(undefined);
    }
    if (!isArpReplyFor(message, target.ipv4.address, target.interface.mac)) {
      return this.failForFrame(stored.context, "invalid_arp_reply", "arp");
    }
    const cache = this.arpCaches.get(target.id);
    if (!cache) {
      return err(engineError("state_error", "The target PC has no ARP cache.", "arpCache"));
    }
    cache.set(message.senderProtocolAddress, {
      protocolAddress: message.senderProtocolAddress,
      hardwareAddress: message.senderHardwareAddress,
      learnedAt: this.clock.now(),
      expiresAt: this.clock.now() + ARP_CACHE_TTL,
    });
    this.emit(
      "arp.cache_updated",
      target.id,
      `${target.id} cached ${message.senderProtocolAddress} → ${message.senderHardwareAddress}.`,
      "arp_reply_received",
      { address: message.senderProtocolAddress, expiresAt: this.clock.now() + ARP_CACHE_TTL },
      undefined,
      message.messageId,
    );
    return this.schedule(
      { kind: "begin_icmp_request", pingId: ping.pingId },
      `ping:${ping.pingId}:icmp-request`,
    );
  }

  private handleIPv4Payload(stored: StoredFrame, target: MutablePc): Result<void, EngineError> {
    if (stored.frame.payload.kind !== "ipv4") {
      return err(
        engineError("state_error", "An ARP frame reached the IPv4 handler.", "frame.payload"),
      );
    }
    const packet = stored.frame.payload.packet;
    if (packet.destinationAddress !== target.ipv4.address) {
      return this.failForFrame(stored.context, "ipv4_destination_mismatch", "icmp");
    }
    const pingId = stored.context.pingId;
    const ping = pingId ? this.pendingPings.get(pingId) : undefined;
    if (packet.payload.type === "echo_request") {
      const replyMessageId = this.allocateMessageId("icmp");
      const replyPayload = createIcmpEchoReply({
        messageId: replyMessageId,
        request: packet.payload,
      });
      const replyPacket = createIPv4Packet({
        packetId: this.allocateMessageId("ipv4"),
        sourceAddress: target.ipv4.address,
        destinationAddress: packet.sourceAddress,
        payload: replyPayload,
      });
      this.emit(
        "icmp.echo_replied",
        target.id,
        `${target.id} generated an ICMP Echo Reply.`,
        "echo_request_received",
        { destination: packet.sourceAddress },
        undefined,
        replyMessageId,
      );
      const frameResult = createEthernetFrame(
        {
          frameId: this.allocateFrameId(),
          sourceMac: target.interface.mac,
          destinationMac: stored.frame.sourceMac,
          payload: { kind: "ipv4", packet: replyPacket },
        },
        this.limits.maxPayloadBytes,
      );
      if (!frameResult.ok) {
        return this.failForFrame(
          stored.context,
          "icmp_reply_frame_invalid",
          "icmp",
          frameResult.error,
        );
      }
      return this.scheduleFrame(frameResult.value, {
        sourcePcId: target.id,
        purpose: "icmp_reply",
        pingId: ping?.pingId,
      });
    }

    if (ping && ping.status === "pending") {
      return this.schedule(
        { kind: "finish_ping", pingId: ping.pingId },
        `ping:${ping.pingId}:finish`,
      );
    }
    return ok(undefined);
  }

  private handleFinishPing(pingId: string): Result<void, EngineError> {
    const ping = this.pendingPings.get(pingId);
    if (!ping || ping.status === "completed" || ping.status === "failed") {
      return ok(undefined);
    }
    if (ping.failureReason) {
      ping.status = "failed";
      this.pingResults.push({
        pingId,
        source: ping.sourcePcId,
        destination: ping.destination,
        status: "failed",
        reason: ping.failureReason,
      });
      this.emit(
        "icmp.failed",
        ping.sourcePcId,
        `Ping ${pingId} failed: ${ping.failureReason}.`,
        ping.failurePhase ?? "simulation",
        { reason: ping.failureReason },
      );
      return ok(undefined);
    }

    ping.status = "completed";
    this.pingResults.push({
      pingId,
      source: ping.sourcePcId,
      destination: ping.destination,
      status: "success",
    });
    this.emit(
      "icmp.completed",
      ping.sourcePcId,
      `Ping ${pingId} completed successfully.`,
      "echo_reply_received",
    );
    return ok(undefined);
  }

  private scheduleFrame(frame: EthernetFrame, context: FrameContext): Result<void, EngineError> {
    return this.schedule({ kind: "create_frame", frame, context }, `frame:${frame.frameId}:create`);
  }

  private schedulePingFailure(
    ping: PendingPing,
    reason: string,
    phase: PendingPing["failurePhase"],
    error?: EngineError,
  ): Result<void, EngineError> {
    if (error) {
      this.lastError = error;
    }
    if (ping.status !== "pending") {
      return ok(undefined);
    }
    ping.status = "finishing";
    ping.failureReason = reason;
    ping.failurePhase = phase;
    return this.schedule(
      { kind: "finish_ping", pingId: ping.pingId },
      `ping:${ping.pingId}:failure`,
    );
  }

  private failForFrame(
    context: FrameContext,
    reason: string,
    phase: PendingPing["failurePhase"],
    error?: EngineError,
  ): Result<void, EngineError> {
    if (!context.pingId) {
      return error ? err(error) : ok(undefined);
    }
    const ping = this.pendingPings.get(context.pingId);
    if (!ping) {
      return error ? err(error) : ok(undefined);
    }
    if (phase === "arp") {
      this.emit(
        "arp.failed",
        context.sourcePcId,
        `ARP could not complete for ping ${ping.pingId}.`,
        reason,
        { reason },
      );
    }
    return this.schedulePingFailure(ping, reason, phase, error);
  }

  private schedule(work: WorkItem, stableKey: string): Result<void, EngineError> {
    if (this.queue.size >= this.limits.maxQueuedEvents) {
      return err(
        engineError("execution_limit_exceeded", "The simulation queue limit was reached.", "queue"),
      );
    }
    const time = this.clock.now() + 1;
    if (time > this.limits.maxVirtualTime) {
      return err(
        engineError(
          "execution_limit_exceeded",
          "The simulation virtual-time limit was reached.",
          "virtualTime",
        ),
      );
    }
    this.workSequence.value += 1;
    const item: ScheduledWork<WorkItem> = {
      id: `work-${String(this.workSequence.value).padStart(6, "0")}`,
      time,
      sequence: this.workSequence.value,
      stableKey,
      value: work,
    };
    this.queue.enqueue(item);
    return ok(undefined);
  }

  private emit(
    type: SimulationEventType,
    actor: string,
    summary: string,
    cause?: string,
    details?: EngineErrorDetails,
    frameId?: string,
    messageId?: string,
    portId?: string,
  ): SimulationEvent | undefined {
    if (this.events.length >= this.limits.maxEvents) {
      return undefined;
    }
    this.eventSequence += 1;
    const event: SimulationEvent = {
      id: `event-${String(this.eventSequence).padStart(6, "0")}`,
      type,
      virtualTime: this.clock.now(),
      sequence: this.eventSequence,
      actor,
      summary,
      ...(cause ? { cause } : {}),
      ...(details ? { details } : {}),
      ...(frameId ? { frameId } : {}),
      ...(messageId ? { messageId } : {}),
      ...(portId ? { portId } : {}),
    };
    this.events.push(event);
    return event;
  }

  private markLimit(limit: string, summary: string): SimulationEvent | undefined {
    this.queue.clear();
    this.outcome = "limit_exceeded";
    this.lastError = engineError("execution_limit_exceeded", summary, limit, { limit });
    return this.emit("simulation.limit_exceeded", "engine", summary, limit, { limit });
  }

  private markStopped(summary: string): SimulationEvent | undefined {
    this.queue.clear();
    this.outcome = "stopped";
    return this.emit("simulation.limit_exceeded", "engine", summary, "run_options", {
      reason: "maxSteps",
    });
  }

  private isPcOperational(pcId: PcId): boolean {
    const pc = this.pcs.get(pcId);
    const link = this.linksByPc.get(pcId);
    return Boolean(pc && link && isInterfaceAvailable(pc.interface) && link.state === "up");
  }

  private findPcByAddress(address: IPv4Address): MutablePc | undefined {
    return [...this.pcs.values()].find((pc) => pc.ipv4.address === address);
  }

  private checkConfigurationUniqueness(pcId: PcId, next: MutablePc): Result<void, EngineError> {
    for (const pc of this.pcs.values()) {
      if (pc.id === pcId) {
        continue;
      }
      if (pc.interface.mac === next.interface.mac) {
        return err(
          engineError(
            "duplicate_mac",
            "PC interface MAC addresses must be unique.",
            "command.patch.mac",
          ),
        );
      }
      if (pc.ipv4.address === next.ipv4.address) {
        return err(
          engineError("duplicate_ipv4", "PC IPv4 addresses must be unique.", "command.patch.ipv4"),
        );
      }
    }
    return ok(undefined);
  }

  private invalidateLearnedState(): void {
    this.switchModel.reset();
    for (const cache of this.arpCaches.values()) {
      cache.clear();
    }
  }

  private snapshotTopology(): RuntimeTopologySnapshot {
    const devices: RuntimeDeviceSnapshot[] = [...this.pcs.values()]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((pc) => ({
        type: "pc",
        id: pc.id,
        interfaceId: pc.interface.id,
        mac: pc.interface.mac,
        ipv4: pc.ipv4.address,
        subnetMask: pc.ipv4.subnetMask,
        adminState: pc.interface.adminState,
      }));
    devices.push({
      type: "switch",
      id: this.initialTopology.switch.id,
      ports: this.initialTopology.switch.ports.map((port) => ({
        id: port.id,
        adminState: port.adminState,
      })),
    });
    return {
      engineVersion: ENGINE_VERSION,
      topologySchemaVersion: this.initialTopology.topologySchemaVersion,
      devices,
      links: this.initialTopology.links
        .slice()
        .sort((left, right) => left.id.localeCompare(right.id))
        .map((link) => ({ ...link, type: "ethernet-link" })),
    };
  }

  private allocateFrameId(): string {
    this.frameSequence += 1;
    return `frame-${String(this.frameSequence).padStart(4, "0")}`;
  }

  private allocateMessageId(prefix: string): string {
    this.messageSequence += 1;
    return `${prefix}-${String(this.messageSequence).padStart(4, "0")}`;
  }

  private allocatePingId(): string {
    this.pingSequence += 1;
    return `ping-${String(this.pingSequence).padStart(4, "0")}`;
  }
}

function normalizeLimits(
  limits: SimulationLimits,
): Result<Required<SimulationLimits>, EngineError> {
  if (!isRecord(limits)) {
    return err(engineError("invalid_input", "Simulation limits must be an object.", "limits"));
  }
  const normalized = {
    maxEvents: limits.maxEvents,
    maxVirtualTime: limits.maxVirtualTime,
    maxPayloadBytes: limits.maxPayloadBytes,
    maxCommands: limits.maxCommands,
    maxQueuedEvents: limits.maxQueuedEvents ?? DEFAULT_LIMITS.maxQueuedEvents,
  };
  if (Object.values(normalized).some((value) => !Number.isSafeInteger(value) || value < 1)) {
    return err(
      engineError("invalid_input", "Simulation limits must be positive safe integers.", "limits"),
    );
  }
  return ok(normalized);
}

function clonePc(pc: PcRuntime): MutablePc {
  return {
    id: pc.id,
    interface: { ...pc.interface },
    ipv4: { address: pc.ipv4.address, subnetMask: { ...pc.ipv4.subnetMask } },
  };
}

function cloneEvent(event: SimulationEvent): SimulationEvent {
  return { ...event, ...(event.details ? { details: { ...event.details } } : {}) };
}

function cloneEngineError(error: EngineError): EngineError {
  return { ...error, ...(error.details ? { details: { ...error.details } } : {}) };
}

function hasOnlyPatchKeys(patch: PcConfigurationPatch): boolean {
  return Object.keys(patch).every((key) =>
    ["mac", "ipv4", "subnetMask", "adminState"].includes(key),
  );
}

function parsePatchedPc(
  current: MutablePc,
  patch: PcConfigurationPatch,
): Result<MutablePc, EngineError> {
  const macResult =
    patch.mac === undefined ? ok(current.interface.mac) : parseMacAddress(patch.mac);
  const ipv4Result =
    patch.ipv4 === undefined ? ok(current.ipv4.address) : parseIPv4Address(patch.ipv4);
  const maskResult =
    patch.subnetMask === undefined
      ? ok(current.ipv4.subnetMask)
      : parseSubnetMask(patch.subnetMask);
  if (!macResult.ok) {
    return macResult;
  }
  if (!ipv4Result.ok) {
    return ipv4Result;
  }
  if (!maskResult.ok) {
    return maskResult;
  }
  if (patch.adminState !== undefined && patch.adminState !== "up" && patch.adminState !== "down") {
    return err(
      engineError(
        "invalid_command",
        "PC interface state must be up or down.",
        "command.patch.adminState",
      ),
    );
  }
  return ok({
    id: current.id,
    interface: {
      ...current.interface,
      mac: macResult.value,
      adminState: patch.adminState ?? current.interface.adminState,
    },
    ipv4: { address: ipv4Result.value, subnetMask: maskResult.value },
  });
}
