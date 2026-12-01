import type { IcmpMessage, IPv4Packet } from "../model/messages";
import type { IPv4Address } from "../model/ipv4";

export function createIcmpEchoRequest(input: {
  readonly messageId: string;
  readonly identifier: number;
  readonly sequence: number;
  readonly payload: string;
}): IcmpMessage {
  return {
    messageId: input.messageId,
    type: "echo_request",
    identifier: input.identifier,
    sequence: input.sequence,
    payload: input.payload,
  };
}

export function createIcmpEchoReply(input: {
  readonly messageId: string;
  readonly request: IcmpMessage;
}): IcmpMessage {
  return {
    messageId: input.messageId,
    type: "echo_reply",
    identifier: input.request.identifier,
    sequence: input.request.sequence,
    payload: input.request.payload,
  };
}

export function createIPv4Packet(input: {
  readonly packetId: string;
  readonly sourceAddress: IPv4Address;
  readonly destinationAddress: IPv4Address;
  readonly payload: IcmpMessage;
}): IPv4Packet {
  return {
    packetId: input.packetId,
    sourceAddress: input.sourceAddress,
    destinationAddress: input.destinationAddress,
    protocol: "icmp",
    payload: input.payload,
  };
}
