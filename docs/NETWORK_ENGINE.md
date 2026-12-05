# NETLAB Network Simulation Engine

**Status:** Approved and implemented — Milestones 3–5 complete
**Date:** 2026-11-28
**Purpose:** Record the truthful, deterministic, UI-independent engine implemented for two PCs communicating through one Ethernet switch.
**Current interface:** Milestones 4–5 implement the interactive simulator and guided learning experience on top of this engine; do not duplicate protocol behavior in the UI. **Next planned stage:** Milestone 6, learner persistence and MVP hardening.

## 1. Engine boundary

The engine is an educational simulator. It calculates the behavior shown in the lesson, experiment, and first laboratory; it is not a full operating-system network stack or a general-purpose emulator.

React components may display topology state, animate events, and expose controls. They must not decide how Ethernet, MAC learning, ARP, IPv4 configuration, or ICMP delivery works.

The first engine contract is approved, implemented, and intentionally small:

```text
PC A ── Ethernet link ── Switch ── Ethernet link ── PC B
```

Both PCs are on the same modeled local broadcast domain. There is no router or default gateway in the MVP.

Milestone 3 delivered the engine package, validation, protocol transitions, deterministic runtime, snapshots, and tests. Milestone 4 now delivers the browser interface outside this package: `/en/labs/network-simulator/` provides a React Flow presentation, controls, chronological event/static trace, PC ARP-cache and switch MAC-table inspectors, and typed feedback by consuming this engine. The interface remains separate from the framework-independent package and does not reimplement protocol behavior. Web Worker execution, persistence, evaluator, authentication, and Supabase integration remain deferred.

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
| Deterministic execution | Stable event order, virtual time, repeatable state, stable IDs, and hard resource limits |
| Runtime commands | `configure_pc`, `send_ping`, and `reset`, with validation before mutation |
| Inspection | Event trace, MAC table, ARP cache, PC interface configuration, ping results, and final outcome |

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

## 5. Implemented package boundaries

Milestone 3 implements the following private workspace package. The public entry point is `src/index.ts`; it re-exports the core, model, and protocol modules below.

```text
packages/network-engine/
├── package.json
├── README.md
├── src/
│   ├── core/
│   │   ├── clock.ts
│   │   ├── commands.ts
│   │   ├── errors.ts
│   │   ├── event-queue.ts
│   │   ├── events.ts
│   │   ├── ids.ts
│   │   ├── result.ts
│   │   └── simulation.ts
│   ├── model/
│   │   ├── ethernet-frame.ts
│   │   ├── ethernet-interface.ts
│   │   ├── ipv4.ts
│   │   ├── mac.ts
│   │   ├── messages.ts
│   │   ├── switch.ts
│   │   ├── tables.ts
│   │   └── topology.ts
│   ├── protocols/
│   │   ├── arp.ts
│   │   └── icmp.ts
│   └── index.ts
└── tests/
    ├── protocols.test.ts
    ├── simulation.test.ts
    ├── switch.test.ts
    └── value-validation.test.ts
```

There is no evaluator, migration, serialization-version adapter, Web Worker adapter, or browser control module inside the engine package. The Milestone 4 React Flow adapter and controls live in `components/simulator/` and import the package one way; they do not add protocol logic. The package has no runtime dependency on React, Next.js, Supabase, the DOM, browser timers, uncontrolled randomness, or network access.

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

The ICMP model supports the echo request/reply exchange needed for ping and the relevant failure outcome. Milestone 3 validates the supported message structure, addresses, protocol tags, and bounded payload sizes; it does not calculate or verify Ethernet, IPv4, or ICMP checksums. Unsupported fields return typed errors rather than being silently accepted.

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

### Implemented TypeScript API

The public API is finalized in `packages/network-engine/src/index.ts` and is framework-independent. All fallible constructors, validators, topology creation, and runtime commands use the exported discriminated-union `Result<T, EngineError>` type.

```ts
export function createDefaultTopology(): TopologyInput;
export function validateTopology(input: unknown): Result<ValidatedTopology, EngineError>;
export function canonicalTopology(topology: ValidatedTopology): TopologyInput;

export function createNetworkSimulation(
  input?: unknown,
  limits?: SimulationLimits,
): Result<NetworkSimulation, EngineError>;
export const createSimulation: typeof createNetworkSimulation;

export type SimulationCommand =
  | { readonly type: "configure_pc"; readonly pc: string; readonly patch: PcConfigurationPatch }
  | { readonly type: "send_ping"; readonly source: string; readonly destination: string }
  | { readonly type: "reset" };

export interface SimulationLimits {
  readonly maxEvents: number;
  readonly maxVirtualTime: number;
  readonly maxPayloadBytes: number;
  readonly maxCommands: number;
  readonly maxQueuedEvents?: number;
}

export interface RunOptions {
  readonly maxSteps?: number;
}

export interface EventTrace {
  readonly events: readonly SimulationEvent[];
  readonly lastError?: EngineError;
}

export interface SimulationRun {
  readonly finalState: Readonly<RuntimeSnapshot>;
  readonly events: readonly SimulationEvent[];
  readonly outcome: "completed" | "stopped" | "limit_exceeded" | "error";
  readonly error?: EngineError;
}

export interface NetworkSimulation {
  dispatch(command: SimulationCommand): Result<void, EngineError>;
  step(): Result<SimulationEvent | null, EngineError>;
  run(options?: RunOptions): Result<SimulationRun, EngineError>;
  snapshot(): Readonly<RuntimeSnapshot>;
  trace(): Readonly<EventTrace>;
  reset(): void;
}
```

The default limits are `maxEvents: 512`, `maxVirtualTime: 512`, `maxPayloadBytes: 1500`, `maxCommands: 64`, and `maxQueuedEvents: 512`. Custom limits must be positive safe integers. The current engine version is `0.1.0` and the topology schema version is `1`.

The index also exports the validated value helpers (`parseMacAddress`, `parseIPv4Address`, `parseSubnetMask`, `sameSubnet`, and related conversions), Ethernet interface/frame constructors and validators, `EthernetSwitch`, ARP factories, and ICMP/IPv4 factories. The runtime commands are the only simulation mutation boundary; `snapshot()` returns copied read-only data and `reset()` restores the validated initial topology.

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

## 9. Implemented events and future UI adapter

Events are domain facts, not animation instructions. Milestone 3 emits the following event types:

- `command.accepted`
- `frame.created`, `frame.entered_switch`, `frame.forwarded`, `frame.flooded`, `frame.delivered`, `frame.dropped`
- `mac.learned`, `mac.lookup_hit`, `mac.lookup_miss`
- `arp.requested`, `arp.replied`, `arp.cache_hit`, `arp.cache_updated`, `arp.failed`
- `ipv4.configuration_validated`, `ipv4.no_gateway`
- `icmp.echo_requested`, `icmp.echo_replied`, `icmp.completed`, `icmp.failed`
- `simulation.completed`, `simulation.limit_exceeded`, `simulation.error`

Each event includes an event ID, virtual time, stable sequence, actor, and safe summary, with optional cause/details and frame/message/port references. Full frame/message payloads remain in bounded runtime state rather than being placed in every event. A rejected command returns an `EngineError` and does not emit a `command.rejected` event.

The Milestone 4 interactive UI adapter maps these events to:

- React Flow highlights on the fixed two-PC/switch diagram.
- A step-by-step event timeline and selected-event inspector.
- Beginner and technical explanations derived from event types and summaries.
- Switch MAC table and PC ARP cache snapshots.
- Accessible text summaries, keyboard-operable selection, and a static trace path.
- Reduced-motion playback that keeps the same engine event order without animation.

The adapter may choose how to present an event, but it cannot invent an event or reorder facts in a way that changes the causal story. It uses browser timers only to schedule calls to `step`; timers do not exist in or alter the engine.

## 10. First laboratory evaluator (future; not implemented in Milestone 5)

The engine supplies the deterministic behavior used by the public Milestone 5 lab, but Milestone 5 does not implement a trusted lab evaluator, hidden checks, submission replay, persistence, or result storage. The first lab has one safe public scenario:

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

Implemented in Milestone 3:

- `engineVersion` is `0.1.0` and identifies behavior that can affect a result.
- `topologySchemaVersion` is `1` and identifies the validated topology shape.
- `canonicalTopology` sorts stable devices, ports, and links and removes view-only data because the topology model has no canvas coordinates.
- Unsupported engine/schema versions and unknown fields are rejected with typed errors.

Not yet implemented:

- `labDefinitionVersion` and evaluator versioning.
- Pure migrations from older snapshots and migration fixture tests.
- Persisted lab submissions/results and replay metadata.
- A saved-workspace serialization package beyond the canonical topology helper.

Future persistence must preserve unsupported snapshots rather than silently discarding or rewriting them.

## 12. Safety limits

The engine must reject or stop on:

- Extra devices, links, routers, switches, routes, VLANs, gateways, or unknown schema fields in an MVP topology.
- Too many commands, queued work items, emitted events, virtual-time steps, or payload bytes.
- Invalid MAC/IP/mask/interface/link values.
- Malformed topology JSON or unknown engine/schema versions.
- Repeated commands that would otherwise create an unbounded queue.

The implemented defaults are 512 events, 512 virtual-time units, 1,500 payload bytes, 64 commands, and 512 queued work items. A limit result is a first-class `limit_exceeded` outcome with a user-safe explanation; it must not become a successful-looking animation.

## 13. Milestones 3–5 tests and verification

Milestone 3 has four engine Vitest files, Milestone 4 adds focused adapter and component-interaction coverage, and Milestone 5 adds lesson-assessment, scenario/model, and guided-lab interaction coverage. The current suite has nine test files with 39 passing tests.

### Implemented unit, adapter, and interaction coverage

- `value-validation.test.ts`: canonical MAC values, IPv4 and contiguous mask validation, same-subnet logic, canonical topology acceptance, duplicate/unknown-field and router/VLAN/extra-device rejection.
- `switch.test.ts`: source-MAC learning, broadcast flooding, unknown-unicast flooding, known-unicast forwarding, ingress exclusion, down-link handling, malformed-frame rejection, and table immutability on invalid input.
- `protocols.test.ts`: ARP request/reply construction, Ethernet frame construction, ICMP echo request/reply and IPv4 packet construction, and interface rejection of broadcast/zero MACs.
- `simulation.test.ts`: first ping, second ping with ARP cache reuse, no-gateway failure, down interface/link failures, deterministic traces, step/run/reset, execution limits, invalid-command immutability, and cloned terminal errors.
- `components/simulator/simulator-model.test.ts`: fixed topology mapping, event explanations, real event/link matching, and first/second-ping adapter facts.
- `components/simulator/network-simulator.test.tsx`: sending a ping, causal timeline order, pause/step/run/reset, IPv4 validation feedback, device/event selection, keyboard activation, down-interface failure presentation, and no-gateway feedback. React Flow itself is mocked only as a canvas host in these interaction tests; full browser/mobile coverage is not claimed.
- `components/labs/troubleshooting-lab-model.test.ts`: faulty topology, no-gateway failure, repair, required PC A → PC B success, completion gating, and reset against the real engine.
- `components/labs/troubleshooting-lab.test.tsx`: progressive hints, initial fault inspection, failure presentation, repair, engine-backed completion, and UI reset. React Flow is mocked only as a canvas host here as well.
- `components/lesson/final-assessment.test.tsx`: all answers are required before submission and the local checkpoint completes only after the correct reasoning is selected.

The first-ping trace is causal and rule-driven: ARP request and broadcast flooding precede ARP reply/cache update, which precede ICMP echo request/reply and completion. The second ping emits `arp.cache_hit` without a second ARP request/reply.

### Commands

Run from the repository root:

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm format
corepack pnpm build
git diff --check
```

At the Milestone 5 verification point, the frozen install, test, lint, typecheck, format, production build, and diff checks pass. The React Flow interaction suites validate the controls, accessible selections, and guided lab behavior with a mocked canvas host; they do not claim full browser, mobile, screen-reader, or visual-regression coverage.

### Future coverage, not part of Milestone 5

- Property/fuzz tests beyond the current bounded examples.
- Worker message protocol round trips and worker execution.
- Full-browser/mobile/visual-regression and screen-reader audits.
- Lab submission replay, evaluator, persistence, RLS, and end-to-end learner flows.
- Serialization migrations and hidden-check leakage tests.

## 14. Performance and execution placement

- Milestone 3 runs synchronously in framework-independent TypeScript tests; the Milestone 4 simulator and Milestone 5 guided lab call the same engine synchronously from client components.
- No Web Worker adapter is implemented yet. A future worker must transport commands/events/snapshots without becoming a second protocol implementation.
- A future authoritative evaluator may run on a server boundary with strict request limits; no evaluator route exists yet.
- Traces and snapshots remain in memory until a bounded persistence requirement is approved.
- The engine does not depend on a database or network call and remains reusable in tests, workers, server routes, and future adapters.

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
