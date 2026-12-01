import { describe, expect, it } from "vitest";

import {
  BROADCAST_MAC,
  ZERO_MAC,
  createArpReply,
  createArpRequest,
  createEthernetFrame,
  createEthernetInterface,
  createIcmpEchoReply,
  createIcmpEchoRequest,
  createIPv4Packet,
  parseIPv4Address,
  parseMacAddress,
} from "../src/index";
import { errorOf, valueOf } from "./test-helpers";

describe("MVP protocol and interface representations", () => {
  it("creates ARP requests with a broadcast frame destination and zero target MAC", () => {
    const senderIp = valueOf(parseIPv4Address("192.168.10.10"));
    const targetIp = valueOf(parseIPv4Address("192.168.10.20"));
    const senderMac = valueOf(parseMacAddress("02:00:00:00:00:0a"));
    const request = createArpRequest({
      messageId: "arp-1",
      senderProtocolAddress: senderIp,
      senderHardwareAddress: senderMac,
      targetProtocolAddress: targetIp,
    });
    const frame = valueOf(
      createEthernetFrame({
        frameId: "frame-arp-request",
        sourceMac: senderMac,
        destinationMac: BROADCAST_MAC,
        payload: { kind: "arp", message: request },
      }),
    );

    expect(request.operation).toBe("request");
    expect(request.targetHardwareAddress).toBe(ZERO_MAC);
    expect(frame.etherType).toBe("arp");
    expect(frame.destinationMac).toBe(BROADCAST_MAC);
  });

  it("creates an ARP reply and ICMP echo request/reply payloads", () => {
    const senderIp = valueOf(parseIPv4Address("192.168.10.20"));
    const targetIp = valueOf(parseIPv4Address("192.168.10.10"));
    const senderMac = valueOf(parseMacAddress("02:00:00:00:00:0b"));
    const targetMac = valueOf(parseMacAddress("02:00:00:00:00:0a"));
    const reply = createArpReply({
      messageId: "arp-2",
      senderProtocolAddress: senderIp,
      senderHardwareAddress: senderMac,
      targetProtocolAddress: targetIp,
      targetHardwareAddress: targetMac,
    });
    const request = createIcmpEchoRequest({
      messageId: "icmp-1",
      identifier: 1,
      sequence: 1,
      payload: "NETLAB",
    });
    const echoReply = createIcmpEchoReply({ messageId: "icmp-2", request });
    const packet = createIPv4Packet({
      packetId: "ipv4-1",
      sourceAddress: targetIp,
      destinationAddress: senderIp,
      payload: echoReply,
    });

    expect(reply.operation).toBe("reply");
    expect(reply.targetHardwareAddress).toBe(targetMac);
    expect(echoReply.type).toBe("echo_reply");
    expect(packet.protocol).toBe("icmp");
    expect(packet.payload.payload).toBe("NETLAB");
  });

  it("rejects broadcast and zero MACs as interface addresses", () => {
    expect(errorOf(createEthernetInterface({ id: "eth0", mac: BROADCAST_MAC }))).toMatchObject({
      code: "invalid_mac",
    });
    expect(errorOf(createEthernetInterface({ id: "eth0", mac: ZERO_MAC }))).toMatchObject({
      code: "invalid_mac",
    });
  });
});
