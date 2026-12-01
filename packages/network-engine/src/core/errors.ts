export const ENGINE_VERSION = "0.1.0" as const;
export const TOPOLOGY_SCHEMA_VERSION = 1 as const;

export type EngineErrorCode =
  | "invalid_input"
  | "invalid_mac"
  | "invalid_ipv4"
  | "invalid_subnet_mask"
  | "non_contiguous_subnet_mask"
  | "invalid_identifier"
  | "invalid_frame"
  | "invalid_payload"
  | "invalid_topology"
  | "duplicate_identifier"
  | "duplicate_mac"
  | "duplicate_ipv4"
  | "unsupported_device"
  | "unsupported_router"
  | "unsupported_vlan"
  | "unsupported_gateway"
  | "unsupported_route"
  | "unsupported_version"
  | "invalid_link"
  | "unknown_device"
  | "unknown_interface"
  | "unknown_port"
  | "invalid_ingress_port"
  | "interface_down"
  | "link_down"
  | "no_gateway"
  | "arp_failed"
  | "invalid_command"
  | "command_limit_exceeded"
  | "execution_limit_exceeded"
  | "unsupported_ether_type"
  | "state_error";

export type EngineErrorDetails = Readonly<Record<string, string | number | boolean>>;

export interface EngineError {
  readonly code: EngineErrorCode;
  readonly message: string;
  readonly path?: string;
  readonly details?: EngineErrorDetails;
}

export function engineError(
  code: EngineErrorCode,
  message: string,
  path?: string,
  details?: EngineErrorDetails,
): EngineError {
  return { code, message, ...(path ? { path } : {}), ...(details ? { details } : {}) };
}

export function isEngineError(value: unknown): value is EngineError {
  if (!isRecord(value)) {
    return false;
  }

  return typeof value.code === "string" && typeof value.message === "string";
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function hasOnlyKeys(
  value: Record<string, unknown>,
  allowedKeys: readonly string[],
): boolean {
  const allowed = new Set(allowedKeys);
  return Object.keys(value).every((key) => allowed.has(key));
}
