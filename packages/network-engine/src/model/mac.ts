import { engineError, type EngineError } from "../core/errors";
import { err, ok, type Result } from "../core/result";

export type MacAddress = string & { readonly __brand: "MacAddress" };

export const BROADCAST_MAC = "ff:ff:ff:ff:ff:ff" as MacAddress;
export const ZERO_MAC = "00:00:00:00:00:00" as MacAddress;

const MAC_PATTERN = /^[0-9a-fA-F]{2}(?::[0-9a-fA-F]{2}){5}$/;

export function parseMacAddress(value: unknown): Result<MacAddress, EngineError> {
  if (typeof value !== "string" || !MAC_PATTERN.test(value)) {
    return err(
      engineError("invalid_mac", "MAC addresses must contain six hexadecimal octets.", "mac"),
    );
  }

  return ok(value.toLowerCase() as MacAddress);
}

export const parseMac = parseMacAddress;

export function isBroadcastMac(value: MacAddress): boolean {
  return value === BROADCAST_MAC;
}

export function isZeroMac(value: MacAddress): boolean {
  return value === ZERO_MAC;
}

export function isUnicastMac(value: MacAddress): boolean {
  return !isBroadcastMac(value) && !isZeroMac(value);
}

export function macEquals(left: MacAddress, right: MacAddress): boolean {
  return left === right;
}
