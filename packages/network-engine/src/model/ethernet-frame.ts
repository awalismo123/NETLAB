import { engineError, isNonEmptyString, isRecord, type EngineError } from "../core/errors";
import { err, ok, type Result } from "../core/result";
import type { EthernetPayload, ArpMessage, IPv4Packet } from "./messages";
import { isUnicastMac, parseMacAddress, ZERO_MAC, type MacAddress } from "./mac";
import { parseIPv4Address } from "./ipv4";

export type EtherType = "arp" | "ipv4";

export interface EthernetFrame {
  readonly frameId: string;
  readonly sourceMac: MacAddress;
  readonly destinationMac: MacAddress;
  readonly etherType: EtherType;
  readonly payload: EthernetPayload;
  readonly payloadBytes: number;
}

export interface EthernetFrameInput {
  readonly frameId: string;
  readonly sourceMac: MacAddress;
  readonly destinationMac: MacAddress;
  readonly payload: EthernetPayload;
}

export const DEFAULT_MAX_PAYLOAD_BYTES = 1500;

export function createEthernetFrame(
  input: EthernetFrameInput,
  maxPayloadBytes = DEFAULT_MAX_PAYLOAD_BYTES,
): Result<EthernetFrame, EngineError> {
  if (!isRecord(input) || !isNonEmptyString(input.frameId)) {
    return err(
      engineError("invalid_identifier", "An Ethernet frame needs a stable ID.", "frame.frameId"),
    );
  }

  const sourceResult = parseMacAddress(input.sourceMac);
  const destinationResult = parseMacAddress(input.destinationMac);
  if (!sourceResult.ok) {
    return sourceResult;
  }
  if (!destinationResult.ok) {
    return destinationResult;
  }
  if (!isUnicastMac(sourceResult.value)) {
    return err(
      engineError(
        "invalid_frame",
        "An Ethernet source MAC must be a unicast address.",
        "frame.sourceMac",
      ),
    );
  }

  const payloadResult = validatePayload(input.payload);
  if (!payloadResult.ok) {
    return payloadResult;
  }

  const payloadBytes = payloadBytesFor(payloadResult.value);
  if (
    !Number.isSafeInteger(maxPayloadBytes) ||
    maxPayloadBytes < 0 ||
    payloadBytes > maxPayloadBytes
  ) {
    return err(
      engineError(
        "invalid_payload",
        "The Ethernet payload exceeds the configured byte limit.",
        "frame.payload",
        { payloadBytes, maxPayloadBytes },
      ),
    );
  }

  return ok({
    frameId: input.frameId,
    sourceMac: sourceResult.value,
    destinationMac: destinationResult.value,
    etherType: payloadResult.value.kind,
    payload: payloadResult.value,
    payloadBytes,
  });
}

export function validateEthernetFrame(
  value: unknown,
  maxPayloadBytes = DEFAULT_MAX_PAYLOAD_BYTES,
): Result<EthernetFrame, EngineError> {
  if (!isRecord(value)) {
    return err(engineError("invalid_frame", "An Ethernet frame must be an object.", "frame"));
  }

  if (
    !isNonEmptyString(value.frameId) ||
    typeof value.sourceMac !== "string" ||
    typeof value.destinationMac !== "string"
  ) {
    return err(
      engineError(
        "invalid_frame",
        "An Ethernet frame needs an ID and source/destination MAC addresses.",
        "frame",
      ),
    );
  }

  if (value.etherType !== "arp" && value.etherType !== "ipv4") {
    return err(
      engineError(
        "unsupported_ether_type",
        "Only ARP and IPv4 Ethernet payloads are supported.",
        "frame.etherType",
      ),
    );
  }

  const sourceResult = parseMacAddress(value.sourceMac);
  const destinationResult = parseMacAddress(value.destinationMac);
  if (!sourceResult.ok) {
    return sourceResult;
  }
  if (!destinationResult.ok) {
    return destinationResult;
  }
  if (!isUnicastMac(sourceResult.value)) {
    return err(
      engineError(
        "invalid_frame",
        "An Ethernet source MAC must be a unicast address.",
        "frame.sourceMac",
      ),
    );
  }

  const payloadResult = validatePayload(value.payload);
  if (!payloadResult.ok) {
    return payloadResult;
  }
  if (payloadResult.value.kind !== value.etherType) {
    return err(
      engineError(
        "invalid_frame",
        "EtherType does not match the Ethernet payload.",
        "frame.etherType",
      ),
    );
  }

  const payloadBytes = payloadBytesFor(payloadResult.value);
  if (typeof value.payloadBytes !== "number" || value.payloadBytes !== payloadBytes) {
    return err(
      engineError(
        "invalid_frame",
        "The declared payload size does not match the payload.",
        "frame.payloadBytes",
      ),
    );
  }
  if (payloadBytes > maxPayloadBytes) {
    return err(
      engineError(
        "invalid_payload",
        "The Ethernet payload exceeds the configured byte limit.",
        "frame.payload",
      ),
    );
  }

  return ok({
    frameId: value.frameId,
    sourceMac: sourceResult.value,
    destinationMac: destinationResult.value,
    etherType: value.etherType,
    payload: payloadResult.value,
    payloadBytes,
  });
}

export function payloadBytesFor(payload: EthernetPayload): number {
  if (payload.kind === "arp") {
    return 28;
  }

  return 20 + 8 + utf8ByteLength(payload.packet.payload.payload);
}

function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    bytes += codePoint <= 0x7f ? 1 : codePoint <= 0x7ff ? 2 : codePoint <= 0xffff ? 3 : 4;
  }
  return bytes;
}

function validatePayload(value: unknown): Result<EthernetPayload, EngineError> {
  if (!isRecord(value) || (value.kind !== "arp" && value.kind !== "ipv4")) {
    return err(
      engineError(
        "invalid_payload",
        "Ethernet payload must be an ARP or IPv4 message.",
        "frame.payload",
      ),
    );
  }

  if (value.kind === "arp") {
    return validateArpPayload(value.message);
  }

  return validateIPv4Payload(value.packet);
}

function validateArpPayload(value: unknown): Result<EthernetPayload, EngineError> {
  if (!isRecord(value)) {
    return err(
      engineError("invalid_payload", "ARP payload must be an object.", "frame.payload.message"),
    );
  }

  if (value.operation !== "request" && value.operation !== "reply") {
    return err(
      engineError("invalid_payload", "ARP operation must be request or reply.", "arp.operation"),
    );
  }
  if (
    typeof value.messageId !== "string" ||
    typeof value.senderProtocolAddress !== "string" ||
    typeof value.senderHardwareAddress !== "string" ||
    typeof value.targetProtocolAddress !== "string" ||
    typeof value.targetHardwareAddress !== "string"
  ) {
    return err(engineError("invalid_payload", "ARP fields are incomplete.", "arp"));
  }

  const senderIp = parseIPv4Address(value.senderProtocolAddress);
  const targetIp = parseIPv4Address(value.targetProtocolAddress);
  const senderMac = parseMacAddress(value.senderHardwareAddress);
  const targetMac = parseMacAddress(value.targetHardwareAddress);
  if (!senderIp.ok) {
    return senderIp;
  }
  if (!targetIp.ok) {
    return targetIp;
  }
  if (!senderMac.ok) {
    return senderMac;
  }
  if (!targetMac.ok) {
    return targetMac;
  }
  if (!isUnicastMac(senderMac.value)) {
    return err(
      engineError(
        "invalid_payload",
        "ARP sender hardware address must be unicast.",
        "arp.senderHardwareAddress",
      ),
    );
  }
  if (value.operation === "request" && targetMac.value !== ZERO_MAC) {
    return err(
      engineError(
        "invalid_payload",
        "An ARP request target hardware address must be zero.",
        "arp.targetHardwareAddress",
      ),
    );
  }
  if (value.operation === "reply" && !isUnicastMac(targetMac.value)) {
    return err(
      engineError(
        "invalid_payload",
        "An ARP reply target hardware address must be unicast.",
        "arp.targetHardwareAddress",
      ),
    );
  }

  const message: ArpMessage = {
    messageId: value.messageId,
    operation: value.operation,
    senderProtocolAddress: senderIp.value,
    senderHardwareAddress: senderMac.value,
    targetProtocolAddress: targetIp.value,
    targetHardwareAddress: targetMac.value,
  };
  return ok({ kind: "arp", message });
}

function validateIPv4Payload(value: unknown): Result<EthernetPayload, EngineError> {
  if (!isRecord(value)) {
    return err(
      engineError("invalid_payload", "IPv4 payload must be an object.", "frame.payload.packet"),
    );
  }
  if (
    typeof value.packetId !== "string" ||
    typeof value.sourceAddress !== "string" ||
    typeof value.destinationAddress !== "string" ||
    value.protocol !== "icmp"
  ) {
    return err(
      engineError("invalid_payload", "IPv4 packet fields are incomplete or unsupported.", "ipv4"),
    );
  }

  const source = parseIPv4Address(value.sourceAddress);
  const destination = parseIPv4Address(value.destinationAddress);
  if (!source.ok) {
    return source;
  }
  if (!destination.ok) {
    return destination;
  }
  const icmpResult = validateIcmpPayload(value.payload);
  if (!icmpResult.ok) {
    return icmpResult;
  }

  const packet: IPv4Packet = {
    packetId: value.packetId,
    sourceAddress: source.value,
    destinationAddress: destination.value,
    protocol: "icmp",
    payload: icmpResult.value,
  };
  return ok({ kind: "ipv4", packet });
}

function validateIcmpPayload(value: unknown): Result<IPv4Packet["payload"], EngineError> {
  if (!isRecord(value)) {
    return err(engineError("invalid_payload", "ICMP payload must be an object.", "ipv4.payload"));
  }
  if (
    typeof value.messageId !== "string" ||
    (value.type !== "echo_request" && value.type !== "echo_reply")
  ) {
    return err(
      engineError(
        "invalid_payload",
        "Only ICMP echo request and reply messages are supported.",
        "icmp",
      ),
    );
  }
  if (
    typeof value.identifier !== "number" ||
    !Number.isSafeInteger(value.identifier) ||
    value.identifier < 0 ||
    typeof value.sequence !== "number" ||
    !Number.isSafeInteger(value.sequence) ||
    value.sequence < 0 ||
    typeof value.payload !== "string"
  ) {
    return err(
      engineError("invalid_payload", "ICMP identifier, sequence, and payload are invalid.", "icmp"),
    );
  }

  return ok({
    messageId: value.messageId,
    type: value.type,
    identifier: value.identifier,
    sequence: value.sequence,
    payload: value.payload,
  });
}
