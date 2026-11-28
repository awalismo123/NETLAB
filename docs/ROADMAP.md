# NETLAB Implementation Roadmap

**Status:** Proposed sequence for approval
**Date:** 2026-11-28
**Approach:** Deliver a tested vertical slice, then expand protocol and content coverage. No cloud resources or application scaffolding should be created until the approval gates are cleared.

## 1. Roadmap principles

- Build the smallest complete learning loop before adding breadth.
- Put correctness-heavy networking work behind a package boundary and tests.
- Make database/RLS policy part of the first data feature, not a hardening phase.
- Prefer version-controlled, reviewed seed content before building a broad CMS.
- Every phase has an exit criterion. Work does not advance because a screen exists; it advances when the behavior is testable and usable.
- Keep provider-dependent choices reversible while the free-tier and usage profile are unknown.

## 2. Phase overview

| Phase | Name | Primary outcome | Depends on |
| --- | --- | --- | --- |
| 0 | Approval and baseline | Accepted scope, architecture, schema, and engine contract | Current planning task |
| 1 | Foundation | Deployable Next.js workspace, design system, CI, environment conventions, and tested Supabase migration workflow | Phase 0 |
| 2 | Public curriculum shell | Published content browsing, lesson reader, seed content, and accessible navigation | Phase 1 |
| 3 | Network engine vertical slice | Deterministic hosts/switches/Ethernet/ARP/IPv4/ICMP simulation and visual event inspector | Phase 1; content shell helps integration |
| 4 | Labs and learner persistence | Auth, progress, topology saves, lab attempts, authoritative replay, and one troubleshooting lab | Phases 2–3 |
| 5 | MVP hardening and launch | Search, basic achievements, admin/content safety, RLS proof, accessibility/performance, deployment runbook | Phase 4 |
| 6 | Curriculum and protocol expansion | VLAN/trunking, IPv6, DHCP/DNS, TCP/UDP, routing/OSPF, security and advanced labs | MVP feedback and capacity |
| 7 | External integrations and scale | Carefully isolated GNS3/Containerlab/Wireshark integrations and higher-scale operations | Capability-specific approvals |

## 3. Phase details

### Phase 0 — Approval and baseline

**Deliverables**

- Approval of [`PRODUCT_REQUIREMENTS.md`](./PRODUCT_REQUIREMENTS.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`DATABASE.md`](./DATABASE.md), and [`NETWORK_ENGINE.md`](./NETWORK_ENGINE.md).
- A selected MVP curriculum slice and content ownership/license decision.
- Confirmation that the inspected Supabase project is the intended project, including plan/quota and region approval.
- Agreement on auth method, admin assignment, repository layout, package manager, and privacy/telemetry posture.

**Exit criteria**

- Blocking decisions are resolved in writing.
- No production schema or application resource has been created merely to validate the plan.
- The first vertical slice has named lesson, lab, engine, and acceptance owners.

### Phase 1 — Foundation

**Deliverables**

- Next.js App Router TypeScript workspace using strict mode.
- pnpm workspace with `apps/web`, `packages/network-engine`, and `packages/content-schema` boundaries.
- Tailwind/shadcn/ui setup with accessible base components and reduced-motion behavior.
- Environment parsing and `.env.example`; no real secrets in Git.
- Supabase SSR client conventions and server-only boundary for privileged operations.
- Initial reviewed migration pipeline, local/test database strategy, and RLS test harness.
- Vitest/unit test setup, Playwright smoke setup, lint/typecheck/format checks, and GitHub CI.
- Error model, logging/correlation convention, and basic health/readiness guidance.

**Exit criteria**

- A clean checkout installs, typechecks, lints, tests, and builds.
- A preview deployment can render a public route using configured environment variables.
- A disposable database can apply migrations from empty state.
- A negative RLS test proves a user cannot read another user's placeholder private row.

**Risks**

- Monorepo configuration overhead; keep the workspace small and avoid prematurely publishing packages.
- Provider configuration drift; use documented environment validation and no hard-coded project values.

### Phase 2 — Public curriculum shell

**Deliverables**

- Landing page, path listing/detail, lesson reader, not-found/loading/error states.
- Seeded beginner curriculum slice with objectives and accurate diagrams/text.
- Typed content blocks and content-schema validation.
- Public content repository queries constrained to published rows.
- Accessible navigation, keyboard behavior, code/configuration presentation, and responsive layout.

**Exit criteria**

- A visitor can discover and complete the first content-only lesson without an account.
- Draft/archived content is not present in server output, search input, or public navigation.
- Every interactive placeholder is either implemented or absent; no decorative controls remain.
- Content review records source/author/reviewer and a known version.

### Phase 3 — Network engine vertical slice

**Deliverables**

- Framework-independent engine package with canonical topology schema.
- Hosts, Ethernet frames, one learning switch, IPv4 addresses/subnets, ARP, static forwarding, and ICMP echo behavior as approved in the capability table.
- Deterministic event queue, typed trace, state snapshots, execution limits, and serialization version.
- Unit, scenario/golden, and property/invariant tests.
- React Flow view-model adapter, play/pause/step/reset controls, event timeline, and device table inspector.
- Text alternative for the visual event flow.

**Exit criteria**

- A two-host ping trace performs ARP and Ethernet forwarding rather than a scripted success.
- A broken address/mask/path fails with a meaningful event and cannot hang the browser.
- The same input produces the same canonical result across repeated runs.
- UI code contains no protocol decision logic.

**Risks**

- Scope creep into full network emulation; enforce capability gates.
- Large traces freezing the browser; use limits first, then a worker.
- Hidden assumptions about VLAN/loop behavior; document unsupported cases explicitly.

### Phase 4 — Labs and learner persistence

**Deliverables**

- Approved authentication flow and account UX.
- Initial schema for profiles, paths/lessons/labs, progress, attempts, saved topologies, and protected lab checks.
- Student progress updates and resume behavior.
- Save/load/delete topology with canonical versioned snapshots and size limits.
- One troubleshooting lab with reset, deliberate fault, objective checks, feedback, and retry.
- Trusted evaluator that validates and replays submissions with pinned engine/evaluator versions.
- RLS policies and tests for anonymous, student, cross-user, and admin boundaries.

**Exit criteria**

- A new student can sign in, run the lab, fix it, submit it, see a deterministic result, and resume later.
- A client cannot self-award a pass, change a score, read hidden checks, or access another student's data.
- A saved topology survives reload and is rejected safely if its version is unsupported.
- The evaluator is bounded and produces diagnosable errors.

**Risks**

- Service-role misuse; isolate and review any privileged server module.
- RLS policy gaps; require negative tests and direct API testing, not only UI tests.
- Storing too much trace data; keep traces local and store summaries only.

### Phase 5 — MVP hardening and launch

**Deliverables**

- PostgreSQL full-text search over published content, with pagination and empty states.
- Basic achievements awarded server-side and idempotently.
- Minimal admin/content status view or approved seed-only publishing workflow.
- Accessibility audit of lesson/lab flows and keyboard/screen-reader alternatives.
- Performance tests for public routes and bounded simulation/evaluation.
- Security review: secrets, RLS, dependency audit, auth redirect allowlist, storage policies, rate limits.
- Vercel deployment/runbook, Supabase restore/pause/health notes, and incident/error triage.
- MVP content review, copyright/licensing review, privacy/retention decision, and support feedback path.

**Exit criteria / MVP acceptance**

- Public visitors can browse at least one coherent path and run the interactive vertical slice.
- Students can authenticate, track progress, save a topology, and complete the troubleshooting lab.
- The engine and evaluator are deterministic, bounded, and covered by automated tests.
- RLS and hidden-check leakage tests pass.
- No required button is inert; all known unsupported features are labeled or omitted.
- Build, typecheck, lint, unit tests, RLS tests, and critical Playwright flows pass in CI.
- Deployment uses environment variables, has no secrets in the repository, and has a documented rollback/recovery path.

**Go/no-go review**

- Content accuracy owner signs off.
- Engine correctness owner signs off on the capability matrix.
- Security/data owner signs off on RLS, auth, storage, retention, and service-role boundaries.
- Product owner signs off on learner experience and MVP acceptance.

### Phase 6 — Curriculum and protocol expansion

Expand one tested module at a time:

1. VLANs and trunking.
2. IPv6 and Neighbor Discovery.
3. DHCP and DNS.
4. UDP and a deliberately scoped TCP state machine.
5. NAT and ACLs.
6. OSPF and more advanced routing.
7. Wireless, enterprise, ISP, fiber, FTTH, GPON, OLT, and ONT educational models.
8. Python automation and advanced troubleshooting.

Each addition must add domain behavior, tests, event vocabulary, content, failure cases, and at least one practical learning experience. Protocol naming alone is not a deliverable.

### Phase 7 — External integrations and scale

Only after the browser engine and lab contracts are stable:

- Define import/export formats and a threat model for each external tool.
- Isolate credentials and network access from the public browser.
- Add asynchronous job status only when a real workload requires it.
- Reassess Supabase/Vercel free-tier limits, trace retention, rate limiting, and operational support.
- Add collaboration or community features only with explicit privacy/moderation decisions.

## 4. Parallel work that is safe after approval

The following can proceed in parallel once Phase 0 is approved:

- Content outline and review rubric.
- Engine address/MAC/VLAN utility tests.
- Accessibility/design-system inventory.
- Supabase local migration/RLS test harness.
- CI/build configuration.

The following should remain sequential at the boundary:

- Schema/policy design before application persistence.
- Engine contract/tests before interactive protocol controls.
- Public scenario design before hidden evaluator checks.
- Auth/RLS review before storing real learner data.

## 5. Free-tier and operational strategy

Exact provider quotas change and must be verified against the selected plan before launch. The roadmap assumes:

- Public content is cached/revalidated and uses paginated queries.
- Realtime is not required for MVP.
- Simulation is mostly browser-local; server evaluation is bounded and rate-limited.
- Topology JSON, uploaded files, and traces have explicit size/retention limits.
- No external search, analytics, queue, or paid observability service is added before a need is demonstrated.
- A basic usage/error review is performed before adding content or traffic that could exceed quotas.

## 6. Decision gates

| Gate | Required approval |
| --- | --- |
| G0: Start implementation | Product requirements, architecture, database plan, engine contract, repository layout |
| G1: Connect application to Supabase | Project ref/region/plan, auth flow, environment/secrets policy |
| G2: Store learner data | RLS matrix/tests, privacy/retention, account deletion behavior |
| G3: Publish first lab | Engine capability contract, evaluator trust boundary, hidden-check protection |
| G4: Public MVP launch | Content/accuracy, accessibility, security, performance, operations, support plan |
| G5: Expand protocols | Protocol-specific behavior and teaching scope, test budget, free-tier capacity |

## 7. Immediate next actions after approval

1. Record decisions from the approval list in `PRODUCT_REQUIREMENTS.md`.
2. Scaffold the approved workspace on the current branch only.
3. Add CI and `.env.example` before application features.
4. Implement and test the first migration locally/disposably; do not apply it to the selected Supabase project until the data owner approves.
5. Build the content-only lesson path.
6. Implement the engine vertical slice and its golden traces.
7. Integrate the lab, auth, persistence, and RLS tests.
8. Run the MVP go/no-go checklist before any public launch.
