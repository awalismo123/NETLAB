import { engineError, type EngineError } from "../core/errors";
import { err, ok, type Result } from "../core/result";

export type IPv4Address = string & { readonly __brand: "IPv4Address" };

export interface IPv4SubnetMask {
  readonly value: string;
  readonly prefixLength: number;
}

const IPV4_PATTERN = /^\d+\.\d+\.\d+\.\d+$/;

export function parseIPv4Address(value: unknown): Result<IPv4Address, EngineError> {
  if (typeof value !== "string" || !IPV4_PATTERN.test(value)) {
    return err(
      engineError("invalid_ipv4", "IPv4 addresses must contain four decimal octets.", "ipv4"),
    );
  }

  const octets = value.split(".").map(Number);
  if (
    octets.length !== 4 ||
    octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
  ) {
    return err(
      engineError("invalid_ipv4", "Each IPv4 octet must be an integer from 0 through 255.", "ipv4"),
    );
  }

  return ok(octets.join(".") as IPv4Address);
}

export function parseSubnetMask(value: unknown): Result<IPv4SubnetMask, EngineError> {
  const dottedResult = parseMaskInput(value);
  if (!dottedResult.ok) {
    return dottedResult;
  }

  const addressResult = parseIPv4Address(dottedResult.value);
  if (!addressResult.ok) {
    return err(
      engineError(
        "invalid_subnet_mask",
        "The subnet mask is not a valid dotted IPv4 value.",
        "subnetMask",
      ),
    );
  }

  const octets = addressResult.value.split(".").map(Number);
  const bits = octets.map((octet) => octet.toString(2).padStart(8, "0")).join("");
  const firstZero = bits.indexOf("0");
  if (firstZero !== -1 && bits.slice(firstZero).includes("1")) {
    return err(
      engineError(
        "non_contiguous_subnet_mask",
        "Subnet mask bits must be contiguous ones followed by zeroes.",
        "subnetMask",
      ),
    );
  }

  return ok({ value: addressResult.value, prefixLength: firstZero === -1 ? 32 : firstZero });
}

export const parseIPv4Mask = parseSubnetMask;

export function ipv4ToNumber(address: IPv4Address): number {
  return address.split(".").reduce((value, octet) => value * 256 + Number(octet), 0) >>> 0;
}

export function numberToIPv4(value: number): IPv4Address {
  const normalized = value >>> 0;
  return [
    normalized >>> 24,
    (normalized >>> 16) & 255,
    (normalized >>> 8) & 255,
    normalized & 255,
  ].join(".") as IPv4Address;
}

export function subnetMaskToNumber(mask: IPv4SubnetMask): number {
  if (mask.prefixLength === 0) {
    return 0;
  }

  return (0xffffffff << (32 - mask.prefixLength)) >>> 0;
}

export function networkAddress(address: IPv4Address, mask: IPv4SubnetMask): IPv4Address {
  return numberToIPv4(ipv4ToNumber(address) & subnetMaskToNumber(mask));
}

export function sameSubnet(left: IPv4Address, right: IPv4Address, mask: IPv4SubnetMask): boolean {
  const numericMask = subnetMaskToNumber(mask);
  return (ipv4ToNumber(left) & numericMask) === (ipv4ToNumber(right) & numericMask);
}

export const isSameSubnet = sameSubnet;

function parseMaskInput(value: unknown): Result<string, EngineError> {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 32) {
    return ok(prefixLengthToMask(value));
  }

  if (typeof value !== "string") {
    return err(
      engineError(
        "invalid_subnet_mask",
        "Subnet masks must be dotted IPv4 masks or prefix lengths.",
        "subnetMask",
      ),
    );
  }

  const normalized = value.startsWith("/") ? value.slice(1) : value;
  if (/^\d{1,2}$/.test(normalized)) {
    const prefixLength = Number(normalized);
    if (prefixLength <= 32) {
      return ok(prefixLengthToMask(prefixLength));
    }
  }

  return ok(value);
}

function prefixLengthToMask(prefixLength: number): string {
  if (prefixLength === 0) {
    return "0.0.0.0";
  }

  const numericMask = (0xffffffff << (32 - prefixLength)) >>> 0;
  return numberToIPv4(numericMask);
}
