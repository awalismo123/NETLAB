# `@netlab/network-engine`

Framework-independent deterministic MVP networking engine for the fixed topology:

```text
PC A ── Ethernet link ── switch ── Ethernet link ── PC B
```

The package models validated MAC/IPv4 values, Ethernet frames, switch learning and forwarding, ARP, static IPv4 local-delivery decisions, ICMP echo request/reply, bounded virtual execution, read-only snapshots, and deterministic event traces.

It intentionally does not model routers, gateways, VLANs, routing, DHCP, DNS, TCP/UDP, IPv6, external tools, browser APIs, or real network interfaces. React Flow and the web application consume engine events later; they do not own protocol behavior.

The public entry point is `src/index.ts`. The root repository test command runs the package's unit and scenario tests:

```bash
pnpm test
```
