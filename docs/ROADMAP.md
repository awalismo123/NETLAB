# NETLAB Implementation Roadmap

**Status:** Milestones 3, 4, and 5 complete; Milestone 6 learner persistence and MVP hardening is next
**Date:** 2026-11-28
**Approach:** Deliver the complete first learning loop around two PCs and one switch, then expand one tested networking capability and one complete educational experience at a time. The approved engine, interactive interface, lesson, and browser-only troubleshooting lab are implemented; the next stage is persistence and MVP hardening. Do not create migrations, modify Supabase, or provision resources without separate approval.

## 1. Roadmap principles

- Teach and assess a concept before asking learners to configure it.
- Build one coherent, accurate vertical slice before expanding protocol breadth.
- Keep the first simulator fixed to two PCs and one Ethernet switch.
- Treat the browser simulator and real network emulation as separate product boundaries.
- Make database/RLS policy part of the first persistence feature, not a later hardening phase.
- Use Practical Networking's CCNA index as a primary curriculum reference, while writing original material and verifying claims against authoritative sources.
- Make English the first published locale while keeping concept keys, term IDs, and routes ready for Somali translation.
- Every phase has an exit criterion. A screen is not complete because it exists; it is complete when its behavior is accurate, testable, accessible, and useful.
- Keep provider-dependent choices reversible while the free-tier and usage profile are unknown.

## 2. Phase overview

| Phase | Name | Primary outcome | Depends on |
| --- | --- | --- | --- |
| 0 | Approved baseline | Accepted scope, architecture, engine contract, curriculum/reference process, and localization approach | Planning review — complete |
| 1 | Foundation | Next.js workspace, design system, locale shell, tests, and application boundaries | Phase 0 — substantially complete |
| 2 | Content and education foundation | Locale-aware content conventions, terminology/source process, and first English lesson foundation | Phase 1 — foundation exists; full experience remains later |
| 3 | Two-PC/switch network engine | Implemented deterministic Ethernet/MAC/ARP/IPv4/ICMP engine with typed events, snapshots, limits, and tests | Phase 1 — complete |
| 4 | Interactive simulator interface | Fixed topology view, controls, event timeline, accessible trace, and MAC/ARP inspectors using the existing engine | Phase 3 — complete |
| 5 | First complete learning experience | Public concept page with all nine experience roles and one two-PC/switch troubleshooting lab | Phases 2–4 — next |
| 6 | Learner persistence and MVP hardening | Auth, progress, saved work, submissions/results, RLS proof, accessibility, and deployment readiness | Phase 5 |
| 7 | CCNA/LAN expansion | VLANs, trunking, routers, static routing, IPv6, and network services | MVP feedback and capacity |
| 8 | Professional networking curriculum | Security, wireless, enterprise design, ISP, fiber, FTTH, GPON, OLT, ONT, and advanced troubleshooting | Phase 7 and topic-specific contracts |
| 9 | Automation and external tools | Python/network automation plus isolated GNS3/Containerlab/Wireshark-style adapters | Stable engine and explicit integrations approval |

## 3. Phase details

### Phase 0 — Approved baseline — complete

**Deliverables**

- Final approval of [`PRODUCT_REQUIREMENTS.md`](./PRODUCT_REQUIREMENTS.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`DATABASE.md`](./DATABASE.md), and [`NETWORK_ENGINE.md`](./NETWORK_ENGINE.md).
- Confirmation of the exact first deliberate lab fault and assessment.
- Confirmation of the English-first locale route convention and future Somali workflow.
- Approval of the Practical Networking reference process, original-content policy, technical review, and source ledger.
- Confirmation that the inspected Supabase project is intended, including plan/quota and region approval.
- Agreement on auth method, admin assignment, repository layout, package manager, and telemetry posture.

**Exit criteria**

- Blocking decisions are resolved in writing.
- No production schema, application resource, or external-lab infrastructure has been created to validate the plan.
- The first concept, lab, engine, content, and acceptance owners are identified.

### Phase 1 — Foundation

**Deliverables**

- Next.js App Router TypeScript workspace using strict mode.
- pnpm workspace with `apps/web`, `packages/network-engine`, and `packages/content-schema` boundaries.
- Tailwind/shadcn/ui setup with accessible base components and reduced-motion behavior.
- Environment parsing and `.env.example`; no real secrets in Git.
- Locale-aware route shell with `en` as the only enabled locale.
- Supabase SSR client conventions and server-only boundary for trusted evaluation.
- Migration/test harness design, but no production migration application before approval.
- Vitest/unit setup, Playwright smoke setup, lint/typecheck/format checks, and GitHub CI.
- Typed error model, safe logging/correlation convention, and health guidance.

**Exit criteria**

- A clean checkout installs, typechecks, lints, tests, and builds.
- A preview can render a public route using configured environment variables.
- The engine package can be tested without React, Next.js, Supabase, or a browser.
- The locale shell rejects unsupported locales safely.

**Risks**

- Monorepo overhead; keep the workspace small and do not publish packages prematurely.
- Locale routing complexity; start with one locale but preserve stable keys and explicit fallback behavior.

### Phase 2 — Content and education foundation

**Deliverables**

- Content block schemas for the nine required experience roles.
- Stable `concept_key`, `path_key`, `lab_key`, locale, block ID, and content-version conventions.
- Version-controlled English terminology glossary with canonical networking terms and usage notes.
- Source ledger template using Practical Networking as a primary CCNA reference plus authoritative references.
- Content review checklist for technical accuracy, original writing, accessibility, and learner prerequisites.
- Curriculum map from beginner foundations through CCNA, enterprise, ISP/telecommunications, and automation topics.
- First concept script: Ethernet interfaces, MAC addresses, switching, ARP, and ICMP ping.

**Exit criteria**

- A reviewer can verify each claim's source and whether it is simulated or conceptual.
- The first concept has simple and technical explanations, analogy, visual plan, animation plan, experiment, lab, troubleshooting task, and assessment.
- Glossary IDs are stable and no protocol rule depends on an English string.
- No copied reference text or unreviewed machine translation is present.

### Phase 3 — Two-PC/switch network engine — complete

**Delivered**

- Framework-independent engine package with canonical fixed topology validation.
- Exactly two PCs, one switch with two ports, Ethernet interfaces, two links, MAC addresses, frames, and static IPv4 configuration.
- MAC learning, broadcast, unknown-unicast, and known-unicast forwarding with ingress exclusion and down-link handling.
- ARP request/reply, ARP cache updates and hits, bounded expiry metadata, and explainable ARP failures.
- ICMP echo request/reply over IPv4, local/remote decisions, no-gateway failures, and ping outcomes.
- Deterministic virtual clock and queue, stable event IDs/order, read-only snapshots, `step`, `run`, `reset`, and resource limits.
- Typed results/errors and validation-before-mutation for topology, values, frames, and commands.
- Four engine Vitest files with twenty-two passing unit and scenario tests covering success, failure, ordering, limits, immutability, and cloned error data.

**Still outside the engine phase**

- The lab evaluator, persistence, authentication, Supabase changes, and deployment. The React Flow adapter, event timeline, play/pause controls, and MAC/ARP inspector UI are delivered in Phase 4 but remain outside the engine package.
- Routers, default gateways, static routing, VLANs, trunking, IPv6, DHCP, DNS, TCP/UDP, NAT/ACL, OSPF, wireless, optical models, or external tools.

**Exit criteria — met**

- A fresh two-PC topology starts with empty modeled MAC/ARP tables.
- A first ping performs ARP broadcast, switch learning, frame forwarding, and ICMP echo/reply through actual rules.
- Known and unknown unicast behavior is visible and tested.
- A broken IPv4 configuration fails with a meaningful event and cannot hang.
- Repeated identical runs produce the same canonical event sequence.
- UI code contains no protocol decision logic because no UI owns protocol behavior.

**Risks addressed by Phase 4**

- Scope creep into general network emulation; the simulator continues enforcing the fixed topology validator.
- Misleading animations; the implemented interface renders only emitted domain events.
- Large traces freezing the browser; engine limits remain in force and a worker may be added only as an adapter if needed.

### Phase 4 — Interactive simulator interface — complete

**Delivered**

- `/en/labs/network-simulator/` provides the fixed two-PC/switch simulator over the existing deterministic engine.
- React Flow is a presentation/view model only; simulation state, commands, engine trace, and snapshots remain separate from visual nodes and edges.
- Focused engine-adapter and component interaction tests cover ping, controls, configuration feedback, selection, and keyboard activation.

**Deliverables**

- A fixed two-PC/switch React Flow view backed by the validated engine topology, with view coordinates kept separate from canonical network state.
- Play, pause, step, run, reset, and command/error controls wired to `NetworkSimulation`; no protocol decisions in components.
- An event timeline and accessible static trace that render the engine's causal events without inventing or reordering them.
- Ethernet/ARP/ICMP event inspection plus switch MAC-table, PC ARP-cache, ping-result, limit, and failure views from read-only snapshots.
- Explicit unsupported/error/empty states for routers, VLANs, invalid commands, down links, no-gateway outcomes, and execution limits.
- A future Web Worker boundary only if the interface needs it; the worker must call the same engine package.

**Exit criteria — met**

- A visitor can run the existing first-ping and second-ping demonstrations through controls and observe the real trace.
- Step and reset expose the engine's actual virtual state rather than a decorative animation timeline.
- The interface has keyboard operation, reduced-motion behavior, and text alternatives for visual events.
- No React Flow node, edge, component, or browser timer implements Ethernet, ARP, IPv4, ICMP, or switch behavior.
- Unsupported deferred capabilities are omitted or clearly labeled rather than presented as controls.
- Invalid configuration, down-interface/link, no-gateway, and bounded-execution outcomes remain visible as engine-derived feedback.

### Phase 5 — First complete learning experience — complete

**Delivered**

- `/en/lessons/how-do-two-computers-communicate/` now presents prerequisites, objectives, eight concept sections, static diagrams, section checks, an interactive first-ping experiment, a practical lab invitation, a final assessment, completion summary, and previous/next navigation.
- The existing simulator is embedded for the experiment rather than replaced; it continues to consume the same deterministic engine.
- `/en/labs/two-pc-switch-troubleshooting/` provides the guided public browser-only lab with a deliberately wrong PC B IPv4 address, progressive hints, engine-derived failure evidence, repair controls, reset/retry, and accessible completion feedback.
- `content/labs/en/two-pc-switch-troubleshooting.ts` keeps the scenario and completion rules separate from React presentation.
- Focused model and interaction tests cover the faulty start, no-gateway failure, repair, required-direction success, reset, completion gating, hints, and learner progression.

**Exit criteria — met**

- A learner understands the topic before seeing the configuration task.
- A visitor can run the experiment without an account.
- A learner can diagnose and repair the fault using event/MAC/ARP evidence.
- Local completion checks the actual engine snapshot and required PC A → PC B successful ping; it does not claim a trusted server score.
- No GNS3, Containerlab, VM, container, or real network service is required.
- No Supabase schema, authentication, persistence, evaluator, or cloud resource was added.

### Phase 6 — Learner persistence and MVP hardening — next

**Deliverables**

- Approved authentication flow and account UX.
- Minimal schema for profiles, localized public content, lab definitions/checks, progress, saved topologies, submissions, and results.
- RLS tests for anonymous, own-student, cross-student, and evaluator access.
- Progress resume behavior.
- Save/load/delete bounded two-PC/switch workspaces.
- Trusted evaluator that validates/replays submissions with pinned engine/lab/evaluator versions.
- Accessibility review of lesson/lab flows and keyboard/screen-reader alternatives.
- Performance and security review: secrets, RLS, dependency audit, auth redirects, payload limits, rate limits.
- Vercel deployment/runbook and Supabase health/recovery notes.
- Content accuracy, licensing, privacy/retention, and support review.

**MVP exit criteria**

- Public visitors can browse the English path and complete the concept experience.
- Students can authenticate, track progress, save work, repair the first lab, submit it, and read the result.
- Public content, private student data, public lab definitions, hidden checks, submissions, and results have separate access boundaries.
- Engine/evaluator behavior is deterministic, bounded, and covered by automated tests.
- RLS and hidden-check leakage tests pass.
- No required button is inert; unsupported capabilities are omitted or clearly labeled.
- Build, typecheck, lint, unit, integration/RLS, and critical Playwright flows pass in CI.
- Deployment uses environment variables and contains no secrets.
- No real network emulation infrastructure is deployed.

**Go/no-go review**

- Content accuracy owner signs off.
- Engine correctness owner signs off on the two-PC/switch contract.
- Security/data owner signs off on RLS, auth, retention, and trusted evaluator boundaries.
- Product owner signs off on the complete educational experience.

### Phase 7 — CCNA and LAN expansion

Add one capability at a time, each with the complete education contract:

1. VLANs and trunking.
2. Routers, default gateways, and static routing.
3. IPv6 and Neighbor Discovery.
4. DHCP and DNS.
5. UDP and a deliberately scoped TCP state machine.
6. NAT, ACLs, and foundational network security.
7. OSPF and more advanced routing.
8. Wireless and enterprise network design.

Each addition requires new domain rules, typed events, success/failure tests, saved-state versioning, content review, a lab, troubleshooting, and assessment.

### Phase 8 — Professional ISP and telecommunications curriculum

Develop educational models and practical experiences for:

- Enterprise operations, redundancy, monitoring, change control, and advanced troubleshooting.
- ISP architecture, peering, access, aggregation, and service delivery.
- Fiber optics, optical budgets, FTTH, PON/GPON, OLT, ONT, and customer premises behavior.
- Clear separation between conceptual optical/telecommunications models and any future physical/emulated integration.

These topics should not be reduced to decorative diagrams. Each model needs explicit assumptions, technical review, observable state, failure cases, and appropriate lab depth.

### Phase 9 — Automation and future external tools

- Python/network automation lessons with sandboxed, bounded execution decisions made separately.
- API/configuration/telemetry exercises using simulated devices first.
- Future GNS3, Containerlab, Packet Tracer, or Wireshark adapters only after a threat model, cost/quota review, isolated credentials, asynchronous job design, evidence format, cleanup, and user approval.
- External infrastructure must be server-side and must never be required to render or run the browser MVP.

## 4. Parallel work safe after approval

These may proceed in parallel after the approved baseline:

- Content outline, source ledger, glossary, and review rubric.
- Interactive interface accessibility/design-system inventory.
- Additional engine regression/property tests that do not change the approved contract.
- Migration/RLS test harness design against a disposable database, without applying migrations.
- CI/build configuration.

These remain sequential at their boundaries:

- Content block/locale contract before localized rendering.
- Engine contract/tests before interactive protocol controls.
- Public lab definition before hidden evaluator checks.
- Auth/RLS review before storing real learner data.
- External-lab threat model before any infrastructure integration.

## 5. Free-tier and operational strategy

Exact provider quotas change and must be verified against the selected plan before launch. The roadmap assumes:

- Public content is cached/revalidated and uses paginated queries.
- Realtime, external search, analytics, queues, and external lab infrastructure are not required for MVP.
- Simulation is browser-local/worker-based; server evaluation is bounded and rate-limited.
- Topology JSON, submission payloads, uploaded files, and traces have explicit size/retention limits.
- No paid service is added before a demonstrated need and approval.
- Basic usage/error review occurs before increasing curriculum or traffic that could exceed quotas.

## 6. Decision gates

| Gate | Required approval |
| --- | --- |
| G0: Engine baseline | Product requirements, architecture, fixed engine contract, curriculum/reference process, and locale approach — complete for Milestone 3 |
| G1: Interactive interface | Fixed topology view, controls, accessible trace, engine adapter boundary, and no protocol logic in UI — complete for Milestone 4 |
| G2: Publish first lab | Engine plus interface behavior, public lab scenario, content accuracy, and explicit local-completion boundary — complete for Milestone 5 |
| G3: Store learner data | Supabase project/plan/region, auth flow, RLS matrix/tests, privacy/retention, account deletion, and submission/result separation — next for Milestone 6 |
| G4: Public MVP launch | Educational experience, accessibility, security, performance, operations, and support plan |
| G5: Add routers/VLANs | Protocol-specific behavior, curriculum/lab design, test budget, and capacity |
| G6: Add real-lab adapters | Threat model, infrastructure/cost approval, credentials, cleanup, and evidence contract |

## 7. Exact next implementation steps after Milestone 5

1. Preserve the approved engine, simulator adapter, lesson scenario definition, and local-completion evidence as the source of truth; do not duplicate protocol behavior in persistence or evaluator code.
2. Obtain the separate data/operations approval for authentication, persistence, RLS, retention, and trusted evaluation before creating cloud changes.
3. Design the minimal versioned workspace, submission, and evaluator boundaries without changing the public browser-only lab behavior.
4. Add authentication, private progress, bounded saved workspaces, immutable submissions, evaluator-owned results, and critical end-to-end tests only in Milestone 6.
5. Run the MVP go/no-go checklist before any public launch.

No step above authorizes applying migrations, modifying Supabase, deploying, adding paid services, or adding deferred networking capabilities.
