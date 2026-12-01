import { describe, expect, it } from "vitest";

import {
  createDefaultTopology,
  parseIPv4Address,
  parseMacAddress,
  parseSubnetMask,
  sameSubnet,
  validateTopology,
} from "../src/index";
import { errorOf, valueOf } from "./test-helpers";

describe("validated address values", () => {
  it("accepts canonical MAC addresses and rejects malformed values", () => {
    expect(valueOf(parseMacAddress("02:00:00:00:00:0A"))).toBe("02:00:00:00:00:0a");
    expect(errorOf(parseMacAddress("02:00:00:00:00"))).toMatchObject({ code: "invalid_mac" });
    expect(errorOf(parseMacAddress("not-a-mac"))).toMatchObject({ code: "invalid_mac" });
  });

  it("validates IPv4 addresses and contiguous subnet masks", () => {
    const address = valueOf(parseIPv4Address("192.168.10.10"));
    const mask = valueOf(parseSubnetMask("255.255.255.0"));
    expect(mask.prefixLength).toBe(24);
    expect(errorOf(parseIPv4Address("192.168.10.999"))).toMatchObject({ code: "invalid_ipv4" });
    expect(errorOf(parseSubnetMask("255.0.255.0"))).toMatchObject({
      code: "non_contiguous_subnet_mask",
    });
    expect(address).toBe("192.168.10.10");
  });

  it("calculates same-subnet membership using the supplied mask", () => {
    const mask = valueOf(parseSubnetMask(24));
    const first = valueOf(parseIPv4Address("192.168.10.10"));
    const second = valueOf(parseIPv4Address("192.168.10.20"));
    const remote = valueOf(parseIPv4Address("192.168.11.20"));
    expect(sameSubnet(first, second, mask)).toBe(true);
    expect(sameSubnet(first, remote, mask)).toBe(false);
  });
});

describe("fixed topology validation", () => {
  it("accepts the canonical two-PC/switch topology", () => {
    const topology = valueOf(validateTopology(createDefaultTopology()));
    expect(topology.pcs).toHaveLength(2);
    expect(topology.switch.ports).toHaveLength(2);
    expect(topology.links).toHaveLength(2);
  });

  it("rejects routers, VLAN data, extra devices, and unknown fields", () => {
    const base = createDefaultTopology();
    const withRouter = {
      ...base,
      devices: [...base.devices.slice(0, 2), { type: "router", id: "router-1" }],
    };
    expect(errorOf(validateTopology(withRouter))).toMatchObject({ code: "unsupported_router" });

    const withVlan = { ...base, vlans: [{ id: "vlan-10" }] };
    expect(errorOf(validateTopology(withVlan))).toMatchObject({ code: "unsupported_vlan" });

    const withExtraField = { ...base, mystery: true };
    expect(errorOf(validateTopology(withExtraField))).toMatchObject({ code: "invalid_topology" });
  });
});
