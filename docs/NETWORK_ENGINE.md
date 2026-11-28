# NETLAB Network Simulation Engine

**Status:** Proposed domain contract for approval
**Date:** 2026-11-28
**Purpose:** Define a truthful, deterministic, UI-independent networking simulation engine before implementation begins.

## 1. Why a separate engine exists

Networking behavior must be calculated by an independently testable domain library. React components may display topology state and events, but they must not decide how ARP, switching, routing, VLANs, or packet delivery work.

The engine is an educational simulator with explicit scope. It is not a kernel, a replacement for a vendor implementation, or a promise that every production behavior is modeled. A capability is considered supported only when its rules, limitations, event output, and tests are documented.

## 2. Design goals and non-goals

### Goals

- Deterministic results for the same topology, commands, seed, and engine version.
- Inspectable state transitions and packet/frame events.
- Small composable device/protocol modules.
- Pure or controlled state transitions that are easy to test and replay.
- Versioned serialization for saved topologies and lab attempts.
- Bounded execution safe for a browser and a serverless request.
- Clear distinction between implemented behavior, a teaching simplification, and unsupported behavior.

### Non-goals

- Emulating arbitrary vendor firmware or a full POSIX/network stack.
- Connecting a browser simulation to a real network interface.
- Running untrusted code or arbitrary scripts inside the engine.
- Hiding nondeterminism behind an animation timeline.
- Providing a decorative packet animation when the underlying event cannot be explained by a rule.

## 3. Capability contract

The table is the proposed staged contract. A row marked **MVP** must be implemented and tested before the corresponding UI is advertised.

| Capability | MVP | Planned behavior/limits |
| --- | --- | --- |
| Topology graph | Yes | Bounded hosts, switches, routers, interfaces, and point-to-point links |
| Ethernet II framing | Yes | Frame fields, source/destination MAC, EtherType, payload size checks |
| MAC learning switch | Yes | Learn source MAC per VLAN/port; known unicast, broadcast, and unknown-unicast flooding |
| Access VLANs | Yes | One VLAN per access port; tagged/untagged ingress/egress behavior documented |
| 802.1Q trunks | After vertical slice | Allowed VLANs/native VLAN rules with explicit error events |
| ARP for IPv4 | Yes | Request/reply, cache, expiry policy, broadcast handling, duplicate/address errors |
| IPv4 addressing/subnets | Yes | Parse/validate addresses and masks; network/broadcast/host checks |
| IPv4 forwarding | Yes | Longest-prefix match, next-hop resolution, TTL decrement, bounded routing |
| ICMP echo | Yes | Echo request/reply and relevant unreachable/time-exceeded outcomes |
| IPv6/Neighbor Discovery | Later | Separate module; do not label IPv4 ARP behavior as IPv6 support |
| Static routes | Yes for router slice | Explicit route table and administrative choice only if modeled |
| DHCP/DNS | Later | Stateful protocol modules with their own contracts |
| UDP/TCP | Later | Start with UDP; TCP requires an explicit finite-state model and tests |
| NAT/ACL | Later | Rule order, matching, translation/state handling must be specified |
| STP/OSPF | Later | Avoid implying loop prevention or dynamic routing before implemented |
| Security/wireless/fiber/GPON | Later | Education modules first; physical/optical behavior needs separate models |

MVP content must not show controls for later capabilities unless the UI labels them as unavailable and explains the planned scope. Prefer omitting a control over a nonfunctional button.

## 4. Package boundaries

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
│   ├── device.ts
│   ├── interface.ts
│   ├── link.ts
│   ├── ethernet.ts
│   ├── ipv4.ts
│   └── tables.ts
├── devices/
│   ├── host.ts
│   ├── switch.ts
│   └── router.ts
├── protocols/
│   ├── arp.ts
│   ├── icmp.ts
│   └── routing.ts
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

The package may depend on a small runtime schema validator if approved, but it must not depend on React, Next.js, Supabase, the DOM, timers, randomness without an injected seed, or network access.

## 5. Domain model

### Topology

A topology contains:

- Stable IDs for devices, interfaces, links, VLANs, and routes.
- Device type and configuration.
- Interfaces with MAC address, optional IPv4/IPv6 addresses, MTU, VLAN mode, and administrative state.
- Links connecting compatible interfaces with a defined propagation behavior.
- Optional initial tables only where a scenario explicitly requires them; defaults should represent an empty/known state rather than invented entries.
- Engine schema/version metadata.

A canonical topology must be serializable without functions, class instances, DOM references, or UI layout state. Canvas coordinates can be stored separately as optional view metadata and must not affect network behavior.

### Frame and packet

Use separate types for the layers being taught:

- `EthernetFrame`: source MAC, destination MAC, optional VLAN tag, EtherType, payload, and size metadata.
- `ArpMessage`: operation, sender/target protocol and hardware addresses.
- `Ipv4Packet`: source/destination addresses, TTL, protocol, checksum policy, payload, and size.
- `IcmpMessage`: type/code/identifier/sequence/payload for supported messages.

A payload is not automatically valid merely because it is JSON. Serialization and size checks must be explicit. When a feature is outside the model, return an `UnsupportedProtocol` or `UnsupportedField` result rather than passing opaque data through as if it were handled.

### Device tables

The runtime state should make tables inspectable:

- Host ARP cache with state/expiry.
- Switch MAC address table keyed by VLAN and learned MAC with port and aging information.
- Router interface state, route table, and ARP cache.
- Event counters and last error where useful for debugging.

The engine should expose read-only snapshots. UI code must not mutate tables directly.

## 6. Deterministic execution model

A simulation consists of an immutable-ish input specification and a controlled runtime state:

1. Validate and canonicalize the topology.
2. Create a deterministic clock and event queue.
3. Apply a user command such as `sendPing`, `configureInterface`, or `reset`.
4. Resolve the next event in stable order: timestamp, sequence number, then stable object ID.
5. Execute one domain transition.
6. Emit a typed event with cause, actor, before/after summary, and optional packet/frame metadata.
7. Continue until the queue is empty, the requested stop condition is reached, or a limit/error occurs.
8. Return a final read-only snapshot and the event trace/summary.

No engine code may call `Date.now()`, `Math.random()`, browser timers, or network APIs. Inject a clock/seed when a future protocol needs them. Two runs with the same inputs and engine version must have equivalent canonical events.

### Suggested interface

The exact TypeScript API is to be finalized during implementation, but it should have this shape:

```ts
export type SimulationCommand =
  | { type: "send_ping"; source: DeviceId; destination: IPv4Address }
  | { type: "configure_interface"; device: DeviceId; interface: InterfaceId; patch: InterfacePatch }
  | { type: "reset" };

export interface SimulationLimits {
  maxEvents: number;
  maxVirtualTime: number;
  maxPayloadBytes: number;
  maxTopologyNodes: number;
  maxTopologyLinks: number;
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

Commands must be validated before mutation. A failed command returns a reason and leaves the prior state unchanged.

## 7. Truthful MVP behavior

### Ethernet and switching

For a frame entering a switch port:

1. Validate ingress link/port and frame shape.
2. Learn the source MAC in the correct VLAN context, subject to the modeled aging policy.
3. Decide egress behavior:
   - known unicast: the learned port if it is not the ingress port;
   - broadcast: all eligible ports except ingress;
   - unknown unicast: all eligible ports except ingress;
   - blocked/incompatible VLAN: drop with a typed reason.
4. Apply egress tagging/untagging rules for the configured access/trunk mode.
5. Emit forwarding/drop events with the reason and selected ports.

If STP is not implemented, the simulator must not imply that loops are safely prevented. A looped topology should be rejected or bounded with an explicit limitation.

### ARP

For an IPv4 next hop without a usable cache entry:

1. The sender emits an ARP request as an Ethernet broadcast in the sender's L2 domain.
2. Eligible switches forward the broadcast according to VLAN rules.
3. The target interface validates the request and emits an ARP reply as modeled.
4. The sender updates its cache with the configured aging behavior.
5. Queued packets resume only if the modeled queue limit allows it; otherwise a typed drop event is emitted.

ARP cache entries, broadcasts, and failure reasons must be visible in the trace. The engine must not skip ARP merely to make ping succeed.

### IPv4 forwarding and ICMP echo

- Validate source/destination addresses and interface configuration.
- Determine whether the destination is local or requires a route.
- Choose a route using longest-prefix match with deterministic tie handling.
- Resolve the next-hop MAC through ARP when needed.
- Decrement TTL at each modeled router hop; emit time-exceeded behavior when it reaches the modeled limit.
- Deliver ICMP echo request to the destination and generate a reply only when the relevant interface/routing rules permit it.
- Emit unreachable/drop reasons when no route, interface, ARP resolution, VLAN path, or destination exists.

The engine should provide a compact expected trace for a happy-path ping: ARP request, switch broadcast/learning events, ARP reply, MAC learning/forwarding, ICMP echo request, router forwarding if present, ICMP echo reply, and return forwarding.

## 8. Events and UI adapter

Events are domain facts, not animation instructions. Suggested event categories:

- `command.accepted` / `command.rejected`
- `frame.created`, `frame.forwarded`, `frame.delivered`, `frame.dropped`
- `arp.requested`, `arp.replied`, `arp.cache_updated`, `arp.failed`
- `route.selected`, `route.missing`, `packet.forwarded`
- `icmp.echo_requested`, `icmp.echo_replied`, `icmp.unreachable`, `icmp.time_exceeded`
- `simulation.completed`, `simulation.limit_exceeded`, `simulation.error`

Each event should include an event ID, virtual time, stable sequence, source device/interface where relevant, a safe summary, and references to packet/frame IDs. Full payload details should be available only within configured limits.

The UI adapter maps events to:

- React Flow node/edge highlights.
- A step-by-step event timeline.
- Packet/frame inspector.
- Device table snapshots.
- Accessible text summaries.

The adapter may choose how to animate an event, but it cannot invent an event or reorder facts in a way that changes the causal story.

## 9. Scenario and lab evaluation

A scenario has:

- A public initial topology and learner objectives.
- Allowed configuration commands and limits.
- A hidden or trusted check specification.
- A required engine and evaluator version.
- A reset state.

Checks should assert observable outcomes, for example:

- An interface has a valid address in the intended subnet.
- A switch learns a source MAC on the expected VLAN/port after a run.
- A ping succeeds through the intended path.
- A broken route or mask was repaired.
- The learner did not use an unsupported shortcut.

Checks must not award a pass based only on client-provided booleans. The trusted evaluator validates the topology, replays commands, and calculates checks from runtime state/events. Feedback should explain what evidence is missing without revealing the entire answer when the lab is intended to be troubleshooting practice.

## 10. Versioning and serialization

- `engineVersion` identifies behavior that can affect a result.
- `topologySchemaVersion` identifies the serialized shape.
- Migrations are pure functions from an older snapshot to a newer snapshot and have fixture tests.
- A saved snapshot that cannot be migrated is shown as unsupported; it is not silently discarded or rewritten.
- Lab attempts store engine/evaluator versions so a historical score remains explainable.
- Canonicalization sorts stable collections and removes view-only data before hashing/comparison.

## 11. Safety limits

The engine must reject or stop on:

- Too many nodes, links, commands, queued events, or virtual-time steps.
- Invalid or oversized frames/packets.
- Cycles or broadcast storms beyond the configured event budget.
- Unsupported device/protocol combinations.
- Malformed topology JSON or unknown schema versions.
- Repeated commands that would otherwise create an unbounded queue.

A limit result is a first-class outcome with a user-safe explanation. Do not turn a limit into a successful-looking animation.

## 12. Testing strategy

### Unit tests

- MAC, IPv4, prefix, mask, VLAN, and checksum/address validation.
- Longest-prefix route selection and deterministic tie handling.
- Switch learning/forwarding/flooding/drop rules.
- ARP request/reply/cache/failure behavior.
- TTL, ICMP success, unreachable, and time-exceeded behavior.
- Command validation and no-mutation-on-error.
- Event ordering and canonical serialization.

### Scenario/golden tests

- Same inputs produce the same event sequence.
- Two hosts on one switch can ping after ARP.
- An incorrect subnet mask prevents delivery with an explainable result.
- An unknown destination MAC floods within the correct VLAN.
- A routed ping performs next-hop ARP on the correct segment.
- A missing route and an administratively down interface fail differently.
- A broadcast storm/loop hits a limit rather than hanging.

Golden traces should assert meaningful event fields, not brittle UI formatting.

### Property and fuzz tests

Where practical, generate valid/invalid addresses, masks, VLANs, and bounded topologies to prove invariants such as:

- No event is emitted after a terminal error.
- No frame leaves a device through an ineligible port.
- A failed command does not mutate state.
- Event count never exceeds configured limits.
- Canonicalization is idempotent.

### Integration and end-to-end tests

- Worker message protocol round trip.
- React Flow conversion to/from canonical topology.
- Lab submission replay through the trusted route.
- Public content never includes hidden check data.
- Authenticated student cannot access another student's topology or attempt.

## 13. Performance and execution placement

- Start with synchronous engine tests and a local browser run for small topologies.
- Move larger visual runs into a Web Worker when main-thread responsiveness requires it.
- Run authoritative evaluation on a server boundary with strict request limits.
- Keep event traces in memory unless a bounded diagnostic artifact is explicitly needed.
- Do not make the engine depend on a database or network call; this keeps it fast, reproducible, and reusable in tests and future tools.

## 14. Future expansion rules

Each new protocol or device must add:

1. A capability contract and limitation statement.
2. Domain types and transitions in the engine package.
3. A deterministic event vocabulary.
4. Unit and scenario tests, including failure cases.
5. Serialization/versioning decisions.
6. A lab or visualization that proves the behavior is useful.
7. UI states for unsupported, invalid, and resource-limited cases.

Do not add a visual control first and implement the rules later. The engine contract and tests precede the lesson marketing the feature.
