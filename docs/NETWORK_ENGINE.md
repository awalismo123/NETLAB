# NETLAB Network Simulation Engine

**Status:** Refined MVP domain contract; pending final approval
**Date:** 2026-11-28
**Purpose:** Define a truthful, deterministic, UI-independent simulation of two PCs communicating through one Ethernet switch.

## 1. Engine boundary

The engine is an educational simulator. It calculates the behavior shown in the lesson, experiment, and first laboratory; it is not a full operating-system network stack or a general-purpose emulator.

React components may display topology state, animate events, and expose controls. They must not decide how Ethernet, MAC learning, ARP, IPv4 configuration, or ICMP delivery works.

The first engine contract is fixed and intentionally small:

```text
PC A ── Ethernet link ── Switch ── Ethernet link ── PC B
```

Both PCs are on the same modeled local broadcast domain. There is no router or default gateway in the MVP.

## 2. MVP capabilities

A capability is supported only when its rules, limits, event output, and tests are present.

| Capability | MVP contract |
| --- | --- |
| Topology | Exactly two PC nodes and one Ethernet switch; two PC-to-switch links |
| Ethernet interfaces | One modeled Ethernet interface per PC and switch port; administrative state and link compatibility are validated |
| MAC addresses | Valid source/destination MAC values; each interface has a stable MAC |
| Ethernet frames | Source/destination MAC, EtherType, bounded payload, and frame identity |
| MAC learning | Switch learns source MAC on ingress port and updates its forwarding table |
| Broadcast forwarding | Broadcast frames are sent to eligible switch ports except ingress |
| Unknown unicast | Unknown destination MAC is flooded within the fixed local switch domain |
| Known unicast | Known destination MAC is sent only to the learned egress port, unless invalid/ingress conditions require a drop |
| IPv4 configuration | Static IPv4 address and subnet mask on each PC; both must be valid for the modeled local experiment |
| ARP | Request/reply for local IPv4 destination, ARP cache state, and failure events |
| ICMP ping | Echo request/reply after local neighbor resolution; unreachable/configuration failure evidence |
| Deterministic execution | Stable event order, virtual time, repeatable state, and hard resource limits |
| Inspection | Event trace, MAC table, ARP cache, PC interface configuration, and final outcome |

The MVP does not emulate link-layer collisions, electrical signaling, switch ASIC internals, vendor CLI syntax, or every Ethernet option. Any simplification is documented in the lesson and engine tests.

## 3. Explicitly deferred capabilities

The following are not part of the first engine or first lab:

- Routers, default gateways, IPv4 forwarding, static routes, and longest-prefix routing.
- VLANs, access/trunk configuration, 802.1Q tags, and inter-VLAN routing.
- STP and loop prevention.
- IPv6 and Neighbor Discovery.
- DHCP, DNS, TCP, UDP, NAT, ACLs, OSPF, and advanced protocols.
- Wireless, fiber, FTTH, GPON, OLT, ONT, and physical-layer models.
- GNS3, Containerlab, Packet Tracer, Wireshark, virtual machines, containers, and real network interfaces.

Later capabilities must have separate domain contracts. The MVP must not expose a router, VLAN, trunk, route-table, or advanced-protocol control as if it were operational.

## 4. Design goals and non-goals

### Goals

- Deterministic results for the same topology, configuration, command sequence, and engine version.
- Inspectable state transitions and packet/frame events.
- Small composable device/protocol modules.
- Pure or controlled state transitions that are easy to test and replay.
- Versioned serialization for saved workspaces and lab submissions.
- Bounded execution safe for a browser and a serverless evaluator.
- Clear distinction between an implemented rule, a teaching simplification, and an unsupported behavior.

### Non-goals

- Emulating arbitrary vendor firmware, a full POSIX/network stack, or a physical switch.
- Connecting to a real network interface or production traffic.
- Running untrusted code or arbitrary scripts in the engine.
- Hiding nondeterminism behind an animation timeline.
- Providing a decorative packet animation when the underlying event cannot be explained by a rule.

## 5. Package boundaries

Proposed package layout:

```text
packages/network-engine/src/
├── core/
│   ├── ids.ts
│   ├── clock.ts
│   ├── event-queue.ts
│   ├── commands.ts
│   ├── errors.ts
│   └── result.ts
├── model/
│   ├── topology.ts
│   ├── pc.ts
│   ├── switch.ts
│   ├── ethernet-interface.ts
│   ├── link.ts
│   ├── ethernet-frame.ts
│   ├── ipv4.ts
│   └── tables.ts
├── protocols/
│   ├── arp.ts
│   └── icmp.ts
├── evaluator/
│   ├── scenario.ts
│   ├── checks.ts
│   └── score.ts
├── serialization/
│   ├── schema.ts
│   ├── migrate.ts
│   └── canonicalize.ts
└── index.ts
```

The package may depend on a small runtime schema validator if approved, but it must not depend on React, Next.js, Supabase, the DOM, browser timers, uncontrolled randomness, or network access.

## 6. Domain model

### 6.1 Topology

A canonical MVP topology contains:

- Exactly two stable PC IDs.
- Exactly one stable switch ID.
- Exactly two links, each connecting one PC Ethernet interface to a distinct switch port.
- Ethernet interface MAC addresses and administrative/link state.
- Each PC's static IPv4 address and subnet mask.
- Engine schema/version metadata.

The UI may store canvas coordinates separately as view metadata. Coordinates must never affect network behavior. The canonical validator rejects extra routers, switches, links, VLAN objects, routes, gateways, or unknown device types in an MVP snapshot.

### 6.2 Ethernet frame

```text
EthernetFrame {
  frameId
  sourceMac
  destinationMac
  etherType
  payload
  payloadBytes
}
```

The payload is one supported message type, such as an ARP message, IPv4 packet, or ICMP message. A payload is not automatically valid merely because it is JSON. Field validation, address validation, and size limits are explicit.

### 6.3 ARP message

```text
ArpMessage {
  operation: request | reply
  senderProtocolAddress: IPv4Address
  senderHardwareAddress: MacAddress
  targetProtocolAddress: IPv4Address
  targetHardwareAddress: MacAddress | zero
}
```

The engine models only the ARP behavior required to resolve one PC's local IPv4 destination. It does not imply a complete ARP implementation for all operating-system behaviors.

### 6.4 IPv4 and ICMP

MVP IPv4 configuration includes an address and subnet mask on each PC. There is no router/default gateway. A PC can treat the other PC as a local destination only when the configured masks make that decision valid. If the destination is considered remote and no gateway exists, the engine emits a clear configuration failure rather than inventing a route.

The ICMP model supports the echo request/reply exchange needed for ping and the relevant failure outcome. Checksum and payload validation should be implemented to the level advertised by the lesson; unsupported fields return typed errors rather than being silently accepted.

### 6.5 Runtime tables

The runtime state exposes read-only snapshots of:

- Switch MAC address table: learned MAC, switch port, and aging metadata if aging is modeled.
- PC ARP cache: IP-to-MAC entry, state, and expiry metadata if expiry is modeled.
- PC interface configuration and link state.
- Event counters, terminal outcome, and last typed error.

UI code cannot mutate these tables directly.

## 7. Deterministic execution model

A simulation has a canonical input and controlled runtime state:

1. Validate and canonicalize the fixed topology.
2. Create a deterministic virtual clock and event queue.
3. Apply a command such as `configure_pc`, `send_ping`, or `reset`.
4. Resolve the next event in stable order: virtual timestamp, sequence number, then stable object ID.
5. Execute one domain transition.
6. Emit a typed event with cause, actor, before/after summary, and frame/message references.
7. Continue until the queue is empty, a stop condition is reached, or a hard limit/error occurs.
8. Return a read-only final snapshot and trace/summary.

No engine code may call `Date.now()`, `Math.random()`, browser timers, or network APIs. Two runs with the same inputs and engine version must have equivalent canonical events.

### Suggested interface

The exact TypeScript API is finalized during implementation, but it should have this shape:

```ts
export type SimulationCommand =
  | { type: "configure_pc"; pc: PcId; patch: PcConfigurationPatch }
  | { type: "send_ping"; source: PcId; destination: IPv4Address }
  | { type: "reset" };

export interface SimulationLimits {
  maxEvents: number;
  maxVirtualTime: number;
  maxPayloadBytes: number;
  maxCommands: number;
}

export interface SimulationRun {
  finalState: Readonly<RuntimeSnapshot>;
  events: readonly SimulationEvent[];
  outcome: "completed" | "stopped" | "limit_exceeded" | "error";
}

export interface NetworkSimulation {
  dispatch(command: SimulationCommand): Result<void, EngineError>;
  step(): Result<SimulationEvent | null, EngineError>;
  run(options?: RunOptions): Result<SimulationRun, EngineError>;
  snapshot(): Readonly<RuntimeSnapshot>;
  reset(): void;
}
```

Commands must be validated before mutation. A failed command returns a reason and leaves the prior state unchanged. The UI's pause control stops calling `step`/`run`; pause is not a hidden protocol state.

## 8. Truthful MVP behavior

### 8.1 Switch MAC learning and forwarding

For a frame entering a switch port:

1. Validate the ingress link, port, frame shape, and source MAC.
2. Learn the source MAC on the ingress port in the switch forwarding table.
3. Select egress behavior:
   - **Broadcast:** send to both eligible ports except ingress; the fixed topology means the other PC receives it.
   - **Unknown unicast:** flood to eligible ports except ingress.
   - **Known unicast:** send only to the learned destination port when that port is not ingress.
   - **Invalid/down link:** drop with a typed reason.
4. Emit a learning, flooding, forwarding, delivery, or drop event with the reason and selected port.
5. Deliver the frame to the destination interface only through the selected link.

The engine must not claim that a switch knows a destination MAC before it has learned it, and it must not turn a broadcast into an unicast event.

### 8.2 ARP request and reply

When a PC wants to send an IPv4 packet to the other PC and has no usable ARP entry:

1. Validate that the destination is local under the source PC's configured mask.
2. Emit an ARP request with an Ethernet broadcast destination.
3. The switch learns the request sender's MAC and forwards the broadcast to the other port.
4. The target PC validates the request for its IPv4 address.
5. The target emits an ARP reply addressed to the requester's MAC.
6. The switch learns the target MAC and forwards the reply as a known unicast only if it has the relevant entry; otherwise its modeled unknown-unicast behavior applies.
7. The source updates its ARP cache.
8. The queued ICMP packet resumes only within configured queue/event limits.

The trace must show the request, reply, MAC learning, forwarding decisions, cache update, and any failure. The engine must not skip ARP merely to make ping succeed.

### 8.3 IPv4 configuration and ICMP ping

- Validate each PC's IPv4 address and subnet mask.
- Reject duplicate or invalid addresses with a typed configuration error.
- Determine whether the destination is local using the source address and mask.
- If it is remote, emit `no_gateway`/configuration failure because no router exists in the MVP.
- If local, resolve the destination MAC with ARP when necessary.
- Encapsulate an ICMP echo request in an IPv4 packet and Ethernet frame.
- Deliver the request to the target PC only through the switch forwarding behavior.
- Generate an ICMP echo reply when the target interface and configuration permit it.
- Return the reply through the switch and complete ping.

A wrong address, wrong mask, down interface, missing link, ARP failure, or malformed message must produce a distinct explainable outcome where the model supports that distinction.

## 9. Events and UI adapter

Events are domain facts, not animation instructions. Suggested MVP categories:

- `command.accepted`, `command.rejected`
- `frame.created`, `frame.entered_switch`, `frame.forwarded`, `frame.flooded`, `frame.delivered`, `frame.dropped`
- `mac.learned`, `mac.lookup_hit`, `mac.lookup_miss`
- `arp.requested`, `arp.replied`, `arp.cache_updated`, `arp.failed`
- `ipv4.configuration_validated`, `ipv4.no_gateway`
- `icmp.echo_requested`, `icmp.echo_replied`, `icmp.failed`
- `simulation.completed`, `simulation.limit_exceeded`, `simulation.error`

Each event includes an event ID, virtual time, stable sequence, source device/interface where relevant, a safe summary, and references to frame/message IDs. Full payload details are available only within configured limits.

The UI adapter maps events to:

- React Flow highlights on the fixed two-PC/switch diagram.
- A step-by-step event timeline.
- Ethernet/ARP/ICMP inspectors.
- Switch MAC table and PC ARP cache snapshots.
- Accessible text summaries and a static trace view.

The adapter may choose how to animate an event, but it cannot invent an event or reorder facts in a way that changes the causal story.

## 10. First laboratory evaluator

The first lab has one safe public scenario:

- Two PCs connected to one switch.
- One deliberate IPv4 configuration fault, such as an incorrect address or subnet mask, selected during content design.
- Objectives to validate the configuration, observe ARP, predict switch forwarding, and complete ICMP ping.
- A reset state and bounded commands.

Hidden checks may assert:

- The topology contains only the two permitted PCs, switch, interfaces, and links.
- Each PC has valid, non-conflicting IPv4 configuration.
- The configuration places the PCs in the intended local network.
- ARP completes through the modeled switch.
- MAC learning/forwarding occurs on the expected ports.
- ICMP echo request/reply succeeds.
- The learner did not use an unsupported router/VLAN/routing shortcut.

The trusted evaluator validates the submission, replays it, calculates checks from runtime state/events, and writes a separate result. Client-provided pass booleans are never authoritative.

## 11. Versioning and serialization

- `engineVersion` identifies behavior that can affect a result.
- `topologySchemaVersion` identifies the serialized shape.
- `labDefinitionVersion` identifies the public scenario.
- Migrations are pure functions from an older snapshot to a newer snapshot and have fixture tests.
- Unsupported snapshots are reported and preserved; they are not silently discarded or rewritten.
- Lab submissions/results store engine, lab-definition, and evaluator versions so historical outcomes remain explainable.
- Canonicalization sorts stable collections and removes view-only data before hashing/comparison.

## 12. Safety limits

The engine must reject or stop on:

- Extra devices, links, routers, switches, routes, VLANs, or unknown schema fields in an MVP topology.
- Too many commands, queued events, virtual-time steps, or payload bytes.
- Invalid MAC/IP/mask/interface/link values.
- Malformed topology JSON or unknown schema versions.
- Repeated commands that would otherwise create an unbounded queue.

A limit result is a first-class outcome with a user-safe explanation. It must not become a successful-looking animation.

## 13. Testing strategy

### Unit tests

- MAC address parsing and equality.
- IPv4 address/mask validation and same-local-network decision.
- Ethernet frame/message validation and payload limits.
- Switch source-MAC learning.
- Known unicast, unknown unicast, broadcast, and drop behavior.
- ARP request/reply/cache/failure behavior.
- ICMP echo success and configuration failure behavior.
- Command validation and no-mutation-on-error.
- Event ordering and canonical serialization.

### Scenario/golden tests

- A fresh two-PC topology starts with empty MAC/ARP tables.
- First ping performs ARP broadcast, switch learning, ARP reply, and ICMP request/reply.
- A second ping uses the modeled learned MAC/ARP state where applicable.
- An unknown unicast floods before the destination MAC is learned.
- A known unicast uses only the learned destination port.
- A broadcast is never forwarded back out the ingress port.
- An incorrect IPv4 address or mask prevents local delivery with a clear reason.
- A missing link or administratively down interface fails without hanging.
- Repeated runs produce the same canonical event sequence.
- Extra router/VLAN/trunk/route data is rejected by the MVP validator.

### Property and fuzz tests

Where practical, generate valid/invalid MACs, IPv4 addresses, masks, and bounded frame sequences to prove:

- No event is emitted after a terminal error.
- No frame leaves the switch through an ineligible or ingress port.
- A failed command does not mutate state.
- Event count never exceeds limits.
- Canonicalization is idempotent.
- The fixed topology invariant is preserved.

### Integration and end-to-end tests

- Worker message protocol round trip.
- React Flow conversion to/from the canonical two-PC/switch topology.
- Lab submission replay through the trusted route.
- Public lesson payload never includes hidden check data.
- An authenticated student cannot access another student's workspace, submission, or result.

## 14. Performance and execution placement

- Start with synchronous engine tests and a local browser run.
- Move the fixed simulation into a Web Worker if animation/event inspection affects main-thread responsiveness.
- Run authoritative evaluation on a server boundary with strict request limits.
- Keep traces in memory/local UI unless bounded diagnostic evidence is explicitly needed.
- Do not make the engine depend on a database or network call; it must remain reusable in tests, workers, server routes, and future adapters.

## 15. Future expansion rules

Each later protocol/device must add:

1. A capability contract and limitation statement.
2. Domain types and transitions in the engine package.
3. A deterministic event vocabulary.
4. Unit and scenario tests, including failure cases.
5. Serialization/versioning decisions.
6. A lesson with the complete educational experience contract.
7. A practical lab and troubleshooting challenge proving the behavior is useful.
8. UI states for unsupported, invalid, and resource-limited cases.

The intended order is routers/static routing, VLANs/trunking, IPv6, DHCP/DNS, transport protocols, NAT/ACLs, OSPF, security, enterprise/ISP/optical models, and automation. The engine contract and tests precede any lesson marketing a feature.
