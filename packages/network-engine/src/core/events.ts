import type { EngineError, EngineErrorDetails } from "./errors";

export type SimulationEventType =
  | "command.accepted"
  | "frame.created"
  | "frame.entered_switch"
  | "frame.forwarded"
  | "frame.flooded"
  | "frame.delivered"
  | "frame.dropped"
  | "mac.learned"
  | "mac.lookup_hit"
  | "mac.lookup_miss"
  | "arp.requested"
  | "arp.replied"
  | "arp.cache_hit"
  | "arp.cache_updated"
  | "arp.failed"
  | "ipv4.configuration_validated"
  | "ipv4.no_gateway"
  | "icmp.echo_requested"
  | "icmp.echo_replied"
  | "icmp.completed"
  | "icmp.failed"
  | "simulation.completed"
  | "simulation.limit_exceeded"
  | "simulation.error";

export interface SimulationEvent {
  readonly id: string;
  readonly type: SimulationEventType;
  readonly virtualTime: number;
  readonly sequence: number;
  readonly actor: string;
  readonly summary: string;
  readonly cause?: string;
  readonly frameId?: string;
  readonly messageId?: string;
  readonly sourceDevice?: string;
  readonly destinationDevice?: string;
  readonly portId?: string;
  readonly details?: EngineErrorDetails;
}

export interface EventTrace {
  readonly events: readonly SimulationEvent[];
  readonly lastError?: EngineError;
}
