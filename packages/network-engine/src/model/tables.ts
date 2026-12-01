import type { IPv4Address } from "./ipv4";
import type { MacAddress } from "./mac";
import type { PcId } from "../core/ids";

export interface ArpCacheEntry {
  readonly protocolAddress: IPv4Address;
  readonly hardwareAddress: MacAddress;
  readonly learnedAt: number;
  readonly expiresAt: number;
}

export interface ArpCacheSnapshot {
  readonly pcId: PcId;
  readonly entries: readonly ArpCacheEntry[];
}

export interface PingResult {
  readonly pingId: string;
  readonly source: PcId;
  readonly destination: IPv4Address;
  readonly status: "success" | "failed";
  readonly reason?: string;
}
