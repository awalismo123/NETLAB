import { ZERO_MAC, type MacAddress } from "../model/mac";
import type { ArpMessage } from "../model/messages";
import type { IPv4Address } from "../model/ipv4";

export function createArpRequest(input: {
  readonly messageId: string;
  readonly senderProtocolAddress: IPv4Address;
  readonly senderHardwareAddress: MacAddress;
  readonly targetProtocolAddress: IPv4Address;
}): ArpMessage {
  return {
    messageId: input.messageId,
    operation: "request",
    senderProtocolAddress: input.senderProtocolAddress,
    senderHardwareAddress: input.senderHardwareAddress,
    targetProtocolAddress: input.targetProtocolAddress,
    targetHardwareAddress: ZERO_MAC,
  };
}

export function createArpReply(input: {
  readonly messageId: string;
  readonly senderProtocolAddress: IPv4Address;
  readonly senderHardwareAddress: MacAddress;
  readonly targetProtocolAddress: IPv4Address;
  readonly targetHardwareAddress: MacAddress;
}): ArpMessage {
  return {
    messageId: input.messageId,
    operation: "reply",
    senderProtocolAddress: input.senderProtocolAddress,
    senderHardwareAddress: input.senderHardwareAddress,
    targetProtocolAddress: input.targetProtocolAddress,
    targetHardwareAddress: input.targetHardwareAddress,
  };
}

export function isArpRequestFor(message: ArpMessage, targetAddress: IPv4Address): boolean {
  return message.operation === "request" && message.targetProtocolAddress === targetAddress;
}

export function isArpReplyFor(
  message: ArpMessage,
  targetAddress: IPv4Address,
  targetMac: MacAddress,
): boolean {
  return (
    message.operation === "reply" &&
    message.targetProtocolAddress === targetAddress &&
    message.targetHardwareAddress === targetMac
  );
}
