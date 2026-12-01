import type { IPv4Address } from "./ipv4";
import type { MacAddress } from "./mac";

export type ArpOperation = "request" | "reply";

export interface ArpMessage {
  readonly messageId: string;
  readonly operation: ArpOperation;
  readonly senderProtocolAddress: IPv4Address;
  readonly senderHardwareAddress: MacAddress;
  readonly targetProtocolAddress: IPv4Address;
  readonly targetHardwareAddress: MacAddress;
}

export type IcmpMessageType = "echo_request" | "echo_reply";

export interface IcmpMessage {
  readonly messageId: string;
  readonly type: IcmpMessageType;
  readonly identifier: number;
  readonly sequence: number;
  readonly payload: string;
}

export interface IPv4Packet {
  readonly packetId: string;
  readonly sourceAddress: IPv4Address;
  readonly destinationAddress: IPv4Address;
  readonly protocol: "icmp";
  readonly payload: IcmpMessage;
}

export type EthernetPayload =
  | { readonly kind: "arp"; readonly message: ArpMessage }
  | { readonly kind: "ipv4"; readonly packet: IPv4Packet };
