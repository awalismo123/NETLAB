import { describe, expect, it } from "vitest";

import {
  EthernetSwitch,
  createArpRequest,
  createEthernetFrame,
  createSwitchPort,
  parseIPv4Address,
  parseMacAddress,
} from "../src/index";
import { errorOf, valueOf } from "./test-helpers";

const macA = valueOf(parseMacAddress("02:00:00:00:00:0a"));
const macB = valueOf(parseMacAddress("02:00:00:00:00:0b"));
const macC = valueOf(parseMacAddress("02:00:00:00:00:0c"));
const ipA = valueOf(parseIPv4Address("192.168.10.10"));
const ipB = valueOf(parseIPv4Address("192.168.10.20"));

function makeFrame(sourceMac: typeof macA, destinationMac: typeof macA, frameId: string) {
  const message = createArpRequest({
    messageId: `${frameId}-message`,
    senderProtocolAddress: sourceMac === macA ? ipA : ipB,
    senderHardwareAddress: sourceMac,
    targetProtocolAddress: sourceMac === macA ? ipB : ipA,
  });
  return valueOf(
    createEthernetFrame({
      frameId,
      sourceMac,
      destinationMac,
      payload: { kind: "arp", message },
    }),
  );
}

function makeSwitch(linkStateB: "up" | "down" = "up", adminStateA: "up" | "down" = "up") {
  return new EthernetSwitch({
    ports: [
      valueOf(createSwitchPort({ id: "port-1", adminState: adminStateA })),
      valueOf(createSwitchPort({ id: "port-2", linkState: linkStateB })),
    ],
  });
}

describe("Ethernet switch forwarding", () => {
  it("learns source MACs and floods broadcasts without the ingress port", () => {
    const ethernetSwitch = makeSwitch();
    const decision = valueOf(
      ethernetSwitch.receiveFrame(
        makeFrame(macA, "ff:ff:ff:ff:ff:ff" as typeof macA, "broadcast-1"),
        "port-1",
        5,
      ),
    );

    expect(decision.action).toBe("broadcast");
    expect(decision.learning).toBe("new");
    expect(decision.egressPortIds).toEqual(["port-2"]);
    expect(decision.egressPortIds).not.toContain("port-1");
    expect(ethernetSwitch.lookup(macA)).toMatchObject({ portId: "port-1", learnedAt: 5 });
  });

  it("floods an unknown unicast and forwards a known unicast only to its learned port", () => {
    const ethernetSwitch = makeSwitch();
    const unknown = valueOf(
      ethernetSwitch.receiveFrame(makeFrame(macA, macC, "unknown-1"), "port-1"),
    );
    expect(unknown.action).toBe("unknown_unicast");
    expect(unknown.egressPortIds).toEqual(["port-2"]);

    valueOf(ethernetSwitch.receiveFrame(makeFrame(macB, macA, "learn-b"), "port-2"));
    const known = valueOf(ethernetSwitch.receiveFrame(makeFrame(macA, macB, "known-1"), "port-1"));
    expect(known.action).toBe("known_unicast");
    expect(known.lookup).toBe("hit");
    expect(known.egressPortIds).toEqual(["port-2"]);
  });

  it("drops a frame that would return through the ingress port or use a down link", () => {
    const ethernetSwitch = makeSwitch();
    const samePort = valueOf(
      ethernetSwitch.receiveFrame(makeFrame(macA, macA, "same-port"), "port-1"),
    );
    expect(samePort.action).toBe("drop");
    expect(samePort.dropReason).toBe("ingress_port");

    const downSwitch = makeSwitch("down");
    const down = valueOf(
      downSwitch.receiveFrame(
        makeFrame(macA, "ff:ff:ff:ff:ff:ff" as typeof macA, "down-link"),
        "port-1",
      ),
    );
    expect(down.action).toBe("broadcast");
    expect(down.egressPortIds).toEqual([]);
    expect(down.dropReason).toBe("no_eligible_egress");
  });

  it("rejects malformed frames without changing the forwarding table", () => {
    const ethernetSwitch = makeSwitch();
    const before = ethernetSwitch.snapshot();
    const result = ethernetSwitch.receiveFrame({ frameId: "bad" }, "port-1");
    expect(errorOf(result)).toMatchObject({ code: "invalid_frame" });
    expect(ethernetSwitch.snapshot()).toEqual(before);
  });
});
