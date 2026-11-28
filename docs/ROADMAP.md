# NETLAB Implementation Roadmap

**Status:** Refined after product review; pending final approval
**Date:** 2026-11-28
**Approach:** Deliver the complete first learning loop around two PCs and one switch, then expand one tested networking capability and one complete educational experience at a time. Do not scaffold, migrate, or provision resources until final approval.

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
| 0 | Final approval and baseline | Accepted refined scope, architecture, schema, engine contract, curriculum/reference process, and localization approach | Current planning task |
| 1 | Foundation | Deployable Next.js workspace, design system, CI, environment conventions, and test boundaries | Phase 0 |
| 2 | Content and education foundation | Locale-aware content schemas, terminology glossary, source ledger, and first English concept outline | Phase 1 |
| 3 | Two-PC/switch engine | Deterministic Ethernet/MAC/ARP/IPv4/ICMP simulation and visual event inspector | Phase 1; content contract helps integration |
| 4 | First complete learning experience | Public concept page with all nine experience roles and one two-PC/switch troubleshooting lab | Phases 2–3 |
| 5 | Learner persistence and MVP hardening | Auth, progress, saved work, submissions/results, RLS proof, accessibility, and deployment readiness | Phase 4 |
| 6 | CCNA/LAN expansion | VLANs, trunking, routers, static routing, IPv6, and network services | MVP feedback and capacity |
| 7 | Professional networking curriculum | Security, wireless, enterprise design, ISP, fiber, FTTH, GPON, OLT, ONT, and advanced troubleshooting | Phase 6 and topic-specific contracts |
| 8 | Automation and external tools | Python/network automation plus isolated GNS3/Containerlab/Wireshark-style adapters | Stable engine and explicit integrations approval |

## 3. Phase details

### Phase 0 — Final approval and baseline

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

### Phase 3 — Two-PC/switch network engine

**Deliverables**

- Framework-independent engine package with canonical fixed topology schema.
- Exactly two PCs, one switch, Ethernet interfaces, MAC addresses, links, frames, and switch ports.
- MAC learning, broadcast, unknown-unicast, and known-unicast forwarding.
- Static IPv4 configuration, ARP request/reply, ARP cache, and ICMP echo request/reply.
- Deterministic event queue, typed trace, state snapshots, execution limits, and serialization version.
- React Flow adapter for the fixed topology, event timeline, play/pause/step/reset, and MAC/ARP inspectors.
- Unit, scenario/golden, property/invariant, and worker-message tests.

**Not delivered in this phase**

- Routers, default gateways, static routing, VLANs, trunking, IPv6, DHCP, DNS, TCP/UDP, NAT/ACL, OSPF, wireless, optical models, or external tools.

**Exit criteria**

- A fresh two-PC topology starts with empty modeled MAC/ARP tables.
- A first ping performs ARP, switch learning, frame forwarding, and ICMP echo/reply through actual rules.
- Known and unknown unicast behavior is visible and tested.
- A broken IPv4 configuration fails with a meaningful event and cannot hang.
- Repeated identical runs produce the same canonical event sequence.
- UI code contains no protocol decision logic.

**Risks**

- Scope creep into general network emulation; enforce the fixed topology validator.
- Misleading animations; render only emitted domain events.
- Large traces freezing the browser; use limits first, then a worker.

### Phase 4 — First complete learning experience

**Deliverables**

- Public English concept page with the full educational sequence:
  simple explanation, technical explanation, analogy, visual diagram, animation, interactive experiment, practical lab, troubleshooting challenge, and knowledge assessment.
- Prerequisite/objective/next-step navigation.
- Accessible text/event alternative for every visual/animated block.
- First browser-only laboratory: two PCs connected through one switch.
- One deliberate fault, recommended default an incorrect IPv4 address or subnet mask.
- Evidence-based troubleshooting feedback and reset/retry behavior.
- Public lab definition separated from hidden evaluation rules.

**Exit criteria**

- A learner understands the topic before seeing the configuration task.
- A visitor can run the experiment without an account.
- A student can diagnose and repair the fault using event/MAC/ARP evidence.
- The evaluator checks the actual engine state and does not trust a client pass boolean.
- No GNS3, Containerlab, VM, container, or real network service is required.

### Phase 5 — Learner persistence and MVP hardening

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

### Phase 6 — CCNA and LAN expansion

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

### Phase 7 — Professional ISP and telecommunications curriculum

Develop educational models and practical experiences for:

- Enterprise operations, redundancy, monitoring, change control, and advanced troubleshooting.
- ISP architecture, peering, access, aggregation, and service delivery.
- Fiber optics, optical budgets, FTTH, PON/GPON, OLT, ONT, and customer premises behavior.
- Clear separation between conceptual optical/telecommunications models and any future physical/emulated integration.

These topics should not be reduced to decorative diagrams. Each model needs explicit assumptions, technical review, observable state, failure cases, and appropriate lab depth.

### Phase 8 — Automation and future external tools

- Python/network automation lessons with sandboxed, bounded execution decisions made separately.
- API/configuration/telemetry exercises using simulated devices first.
- Future GNS3, Containerlab, Packet Tracer, or Wireshark adapters only after a threat model, cost/quota review, isolated credentials, asynchronous job design, evidence format, cleanup, and user approval.
- External infrastructure must be server-side and must never be required to render or run the browser MVP.

## 4. Parallel work safe after approval

These may proceed in parallel after Phase 0:

- Content outline, source ledger, glossary, and review rubric.
- Engine address/MAC/frame/ARP utility tests.
- Accessibility/design-system inventory.
- Migration/RLS test harness design against a disposable database.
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
| G0: Start implementation | Refined product requirements, architecture, minimal database, engine contract, curriculum/reference process, locale approach |
| G1: Scaffold and connect | Supabase project/plan/region, auth flow, environment/secrets policy, repository layout |
| G2: Store learner data | RLS matrix/tests, privacy/retention, account deletion, submission/result separation |
| G3: Publish first lab | Two-PC/switch engine contract, evaluator trust boundary, hidden-check protection, content accuracy |
| G4: Public MVP launch | Educational experience, accessibility, security, performance, operations, support plan |
| G5: Add routers/VLANs | Protocol-specific behavior, curriculum/lab design, test budget, capacity |
| G6: Add real-lab adapters | Threat model, infrastructure/cost approval, credentials, cleanup, evidence contract |

## 7. Exact next implementation steps after final approval

1. Record approvals and any changed decisions in the planning documents.
2. Scaffold the approved workspace on the current branch only.
3. Add CI, strict TypeScript, `.env.example`, locale shell, and safe error boundaries.
4. Add the version-controlled content schema, English glossary, source-ledger format, and first concept fixture.
5. Implement engine validation for exactly two PCs, one switch, two links, and Ethernet interfaces.
6. Implement and test MAC learning, broadcast/unknown/known unicast forwarding, static IPv4, ARP, and ICMP ping.
7. Build the accessible concept page and fixed React Flow visualization using engine events.
8. Add the first browser-only troubleshooting lab and trusted evaluator.
9. Write/review the minimal Supabase migrations locally/disposably, add RLS tests, and request separate approval before applying any migration to the selected project.
10. Add authentication, progress, saved workspaces, immutable submissions, evaluator-owned results, and critical end-to-end tests.
11. Run the MVP go/no-go checklist before any public launch.
