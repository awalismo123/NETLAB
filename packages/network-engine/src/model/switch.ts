import { engineError, isNonEmptyString, isRecord, type EngineError } from "../core/errors";
import { asPortId, type PortId } from "../core/ids";
import { err, ok, type Result } from "../core/result";
import { validateEthernetFrame } from "./ethernet-frame";
import { isBroadcastMac, type MacAddress } from "./mac";
import type { AdministrativeState } from "./ethernet-interface";

export interface SwitchPort {
  readonly id: PortId;
  readonly adminState: AdministrativeState;
  readonly linkState: AdministrativeState;
}

export interface SwitchMacTableEntry {
  readonly mac: MacAddress;
  readonly portId: PortId;
  readonly learnedAt: number;
}

export type SwitchForwardingAction = "broadcast" | "unknown_unicast" | "known_unicast" | "drop";
export type SwitchLookupResult = "broadcast" | "hit" | "miss";
export type SwitchLearningResult = "new" | "refreshed" | "moved" | "not_learned";

export interface SwitchForwardingDecision {
  readonly action: SwitchForwardingAction;
  readonly lookup: SwitchLookupResult;
  readonly ingressPortId: PortId;
  readonly egressPortIds: readonly PortId[];
  readonly learning: SwitchLearningResult;
  readonly learnedMac?: MacAddress;
  readonly learnedPortId?: PortId;
  readonly dropReason?: "ingress_port" | "egress_port_down" | "no_eligible_egress";
}

export class EthernetSwitch {
  private readonly ports = new Map<PortId, SwitchPort>();
  private readonly macTable = new Map<MacAddress, SwitchMacTableEntry>();

  public constructor(input: { readonly ports: readonly SwitchPort[] }) {
    for (const port of input.ports) {
      this.ports.set(port.id, { ...port });
    }
  }

  public receiveFrame(
    value: unknown,
    ingressPortId: string,
    virtualTime = 0,
    maxPayloadBytes?: number,
  ): Result<SwitchForwardingDecision, EngineError> {
    const frameResult = validateEthernetFrame(value, maxPayloadBytes);
    if (!frameResult.ok) {
      return frameResult;
    }

    const ingress = this.ports.get(asPortId(ingressPortId));
    if (!ingress) {
      return err(
        engineError(
          "invalid_ingress_port",
          "A frame entered through an unknown switch port.",
          "ingressPortId",
        ),
      );
    }
    if (!isPortAvailable(ingress)) {
      return ok({
        action: "drop",
        lookup: "miss",
        ingressPortId: ingress.id,
        egressPortIds: [],
        learning: "not_learned",
        dropReason: "ingress_port",
      });
    }

    const learning = this.learn(frameResult.value.sourceMac, ingress.id, virtualTime);
    const destination = frameResult.value.destinationMac;
    if (isBroadcastMac(destination)) {
      return ok(
        this.floodDecision(
          "broadcast",
          "broadcast",
          ingress.id,
          learning,
          frameResult.value.sourceMac,
        ),
      );
    }

    const knownEntry = this.macTable.get(destination);
    if (!knownEntry) {
      return ok(
        this.floodDecision(
          "unknown_unicast",
          "miss",
          ingress.id,
          learning,
          frameResult.value.sourceMac,
        ),
      );
    }
    if (knownEntry.portId === ingress.id) {
      return ok({
        action: "drop",
        lookup: "hit",
        ingressPortId: ingress.id,
        egressPortIds: [],
        learning,
        learnedMac: frameResult.value.sourceMac,
        learnedPortId: ingress.id,
        dropReason: "ingress_port",
      });
    }

    const egress = this.ports.get(knownEntry.portId);
    if (!egress || !isPortAvailable(egress)) {
      return ok({
        action: "drop",
        lookup: "hit",
        ingressPortId: ingress.id,
        egressPortIds: [],
        learning,
        learnedMac: frameResult.value.sourceMac,
        learnedPortId: ingress.id,
        dropReason: "egress_port_down",
      });
    }

    return ok({
      action: "known_unicast",
      lookup: "hit",
      ingressPortId: ingress.id,
      egressPortIds: [egress.id],
      learning,
      learnedMac: frameResult.value.sourceMac,
      learnedPortId: ingress.id,
    });
  }

  public lookup(mac: MacAddress): SwitchMacTableEntry | undefined {
    const entry = this.macTable.get(mac);
    return entry ? { ...entry } : undefined;
  }

  public snapshot(): readonly SwitchMacTableEntry[] {
    return [...this.macTable.values()]
      .map((entry) => ({ ...entry }))
      .sort((left, right) => left.mac.localeCompare(right.mac));
  }

  public removeMac(mac: MacAddress): void {
    this.macTable.delete(mac);
  }

  public reset(): void {
    this.macTable.clear();
  }

  public setPortState(portId: string, state: AdministrativeState): Result<void, EngineError> {
    const port = this.ports.get(asPortId(portId));
    if (!port) {
      return err(engineError("unknown_port", "The switch port does not exist.", "portId"));
    }
    this.ports.set(port.id, { ...port, adminState: state });
    return ok(undefined);
  }

  private learn(mac: MacAddress, portId: PortId, virtualTime: number): SwitchLearningResult {
    const previous = this.macTable.get(mac);
    const result: SwitchLearningResult = !previous
      ? "new"
      : previous.portId === portId
        ? "refreshed"
        : "moved";
    this.macTable.set(mac, { mac, portId, learnedAt: virtualTime });
    return result;
  }

  private floodDecision(
    action: "broadcast" | "unknown_unicast",
    lookup: SwitchLookupResult,
    ingressPortId: PortId,
    learning: SwitchLearningResult,
    learnedMac: MacAddress,
  ): SwitchForwardingDecision {
    const egressPortIds = [...this.ports.values()]
      .filter((port) => port.id !== ingressPortId && isPortAvailable(port))
      .map((port) => port.id)
      .sort((left, right) => left.localeCompare(right));

    return {
      action,
      lookup,
      ingressPortId,
      egressPortIds,
      learning,
      learnedMac,
      learnedPortId: ingressPortId,
      dropReason: egressPortIds.length === 0 ? "no_eligible_egress" : undefined,
    };
  }
}

export function isPortAvailable(port: SwitchPort): boolean {
  return port.adminState === "up" && port.linkState === "up";
}

export function createSwitchPort(input: {
  readonly id: string;
  readonly adminState?: AdministrativeState;
  readonly linkState?: AdministrativeState;
}): Result<SwitchPort, EngineError> {
  if (!isRecord(input) || !isNonEmptyString(input.id)) {
    return err(engineError("invalid_identifier", "A switch port needs a stable ID.", "port.id"));
  }
  const adminState = input.adminState ?? "up";
  const linkState = input.linkState ?? "up";
  if (
    (adminState !== "up" && adminState !== "down") ||
    (linkState !== "up" && linkState !== "down")
  ) {
    return err(engineError("invalid_input", "Switch port state must be up or down.", "port.state"));
  }
  return ok({ id: asPortId(input.id), adminState, linkState });
}
