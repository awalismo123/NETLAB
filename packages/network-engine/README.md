# `@netlab/network-engine`

**Status:** Milestone 3 complete and implemented

Framework-independent deterministic network engine for the approved fixed topology:

```text
PC A ── Ethernet link ── switch ── Ethernet link ── PC B
```

The engine is the domain layer, not the simulator interface or learning experience. It does not render React Flow, provide browser controls, persist state, connect to Supabase, call network APIs, or emulate a real network interface. Milestones 4–5 provide the interactive interface and guided learning experience on top of this package; those layers remain outside the engine and do not duplicate protocol behavior. Milestone 6 will address persistence and MVP hardening.

## Supported behavior

- Strict validation and canonicalization of MAC addresses, IPv4 addresses, subnet masks, interfaces, frames, and topology input.
- Exactly two PCs, one switch with two ports, and two PC-to-switch Ethernet links.
- Source-MAC learning and MAC-table snapshots.
- Broadcast flooding, unknown-unicast flooding, known-unicast forwarding, ingress exclusion, and down-port/link handling.
- Static IPv4 local-subnet decisions with explicit no-gateway failures for remote destinations.
- ARP request/reply delivery, cache updates, cache hits, and bounded virtual ARP expiry metadata.
- ICMP echo request/reply over IPv4 and successful or explainable failed ping results.
- Deterministic virtual time, event ordering, stable IDs, read-only snapshots, `step`, `run`, `reset`, and execution limits.

Routers, gateways, route tables, VLANs, trunks, IPv6, DHCP, DNS, TCP/UDP, NAT, ACLs, OSPF, wireless, external lab tools, and real network access are intentionally unsupported.

## Public API

The private workspace package exports `src/index.ts`, which re-exports the core, model, and protocol types/functions. The primary runtime API is:

```ts
import { createDefaultTopology, createNetworkSimulation } from "@netlab/network-engine";

const created = createNetworkSimulation(createDefaultTopology());
if (!created.ok) throw created.error;

const simulation = created.value;
const accepted = simulation.dispatch({
  type: "send_ping",
  source: "pc-a",
  destination: "192.168.10.20",
});
if (!accepted.ok) throw accepted.error;

const run = simulation.run();
if (!run.ok) throw run.error;
// run.value.events and run.value.finalState are deterministic snapshots.
```

The exported command union is:

- `configure_pc` with `mac`, `ipv4`, `subnetMask`, and/or `adminState` patch fields.
- `send_ping` with a source PC ID and IPv4 destination.
- `reset`.

`NetworkSimulation` exposes:

- `dispatch(command)` — validates before mutation and returns `Result<void, EngineError>`.
- `step()` — processes one scheduled work item and returns the emitted event, if any.
- `run({ maxSteps? })` — drains the queue or returns `completed`, `stopped`, `limit_exceeded`, or `error`.
- `snapshot()` — returns a read-only runtime snapshot containing topology, MAC table, ARP caches, ping results, virtual time, counts, pending work, and outcome.
- `trace()` — returns the read-only event trace already emitted by the engine, including the command-acceptance event needed by UI adapters.
- `reset()` — restores the validated initial topology and clears runtime state.

Other exported constructors and helpers include `validateTopology`, `canonicalTopology`, `parseMacAddress`, `parseIPv4Address`, `parseSubnetMask`, `sameSubnet`, `createEthernetInterface`, `createEthernetFrame`, `validateEthernetFrame`, `EthernetSwitch`, ARP factories, and ICMP/IPv4 factories.

The default limits are 512 events, 512 virtual-time units, 1,500 payload bytes, 64 commands, and 512 queued work items. Custom limits must be positive safe integers. The engine version is `0.1.0` and the topology schema version is `1`.

## Events and tests

Events are causal domain facts with stable IDs, sequence numbers, virtual timestamps, actors, summaries, optional causes/details, and frame/message/port references. The implemented event vocabulary includes command acceptance, frame creation/ingress/forwarding/flooding/delivery/drop, MAC learning/lookups, ARP request/reply/cache hit/cache update/failure, IPv4 validation/no-gateway, ICMP request/reply/completion/failure, and terminal simulation outcomes.

The root commands verify the package and application:

```bash
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm format
corepack pnpm build
git diff --check
```

The engine tests currently cover 4 test files and 20 tests, including address and topology validation, all switch forwarding modes, ARP/cache behavior, first and second ping, configuration and link failures, deterministic ordering, reset/step, limits, invalid-command immutability, and protocol/frame constructors.
