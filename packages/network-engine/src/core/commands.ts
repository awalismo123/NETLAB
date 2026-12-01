import type { AdministrativeState } from "../model/ethernet-interface";

export interface PcConfigurationPatch {
  readonly mac?: string;
  readonly ipv4?: string;
  readonly subnetMask?: string | number;
  readonly adminState?: AdministrativeState;
}

export type SimulationCommand =
  | { readonly type: "configure_pc"; readonly pc: string; readonly patch: PcConfigurationPatch }
  | { readonly type: "send_ping"; readonly source: string; readonly destination: string }
  | { readonly type: "reset" };

export interface SimulationLimits {
  readonly maxEvents: number;
  readonly maxVirtualTime: number;
  readonly maxPayloadBytes: number;
  readonly maxCommands: number;
  readonly maxQueuedEvents?: number;
}

export interface RunOptions {
  readonly maxSteps?: number;
}
