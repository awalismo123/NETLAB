# NETLAB Development Rules

**Status:** Approved baseline; Milestones 3, 4, and 5 implemented; Milestone 6 learner persistence and MVP hardening next
**Date:** 2026-11-28
**Applies to:** Application code, simulation code, database changes, content, translations, tests, and operations.

These rules protect learner trust and keep NETLAB maintainable. They are stricter than a prototype checklist because NETLAB is a public, multi-user education platform.

## 1. Non-negotiable rules

1. Do not expose Supabase service-role credentials, database passwords, or other secrets to the browser, Git, logs, screenshots, or error payloads.
2. Do not claim a networking behavior is implemented until the engine calculates it and tests cover success and failure paths.
3. Do not put protocol rules, lab scoring, or authorization decisions in React components.
4. Do not add decorative buttons, fake progress, fake packet traces, or placeholder success states.
5. Do not bypass RLS with a broad privileged query when an owner-scoped policy is appropriate.
6. Do not edit production schema manually; use a reviewed migration after approval.
7. Do not delete, rename, overwrite, or reset existing cloud resources/data without explicit approval and a recovery plan.
8. Do not add a paid service, analytics tracker, external lab infrastructure, or major dependency without an approved need and a cost/privacy review.
9. Do not merge code that fails typecheck, lint, relevant tests, or the documented accessibility/error-state requirements.
10. Work only on the session's current branch. Do not create or push a different branch.
11. The Milestone 3 engine, Milestone 4 simulator interface, and Milestone 5 public lesson/lab may be maintained. Do not create or apply Supabase migrations, modify cloud resources, or deploy without the separate approval required for persistence and operations.

## 2. Product scope guardrails

### MVP engine contract and current interface

The Milestone 3 engine contract, Milestone 4 interface at `/en/labs/network-simulator/`, and Milestone 5 lesson/lab at `/en/labs/two-pc-switch-troubleshooting/` are approved, implemented, and tested. The interface and lab expose engine commands, events/traces, and snapshots; they must not reimplement protocol behavior. The next planned stage is Milestone 6, learner persistence and MVP hardening.

The first working simulator remains fixed to:

- Two PC nodes.
- One Ethernet switch.
- Ethernet interfaces and two PC-to-switch links.
- MAC addresses and Ethernet frames.
- MAC learning.
- Broadcast, unknown-unicast, and known-unicast forwarding.
- Static IPv4 configuration.
- ARP request/reply.
- ICMP ping.

Routers, VLANs, trunking, static routing, IPv6, DHCP, DNS, TCP/UDP, NAT, ACLs, OSPF, wireless, optical models, and external tools are not MVP capabilities. Do not add a UI control, fixture, or lesson language that implies one of these works before its engine contract and tests exist.

The first topology builder may be a fixed workspace rather than a general graph editor. A future topology-builder feature requires new validation, limits, serialization, and scenario tests.

### Browser versus real laboratory

- Browser simulation is deterministic, local/worker-based, and safe for public visitors.
- Real network emulation is a future server-side integration with separate credentials, jobs, isolation, cost, cleanup, and evidence contracts.
- Do not install or provision GNS3, Containerlab, Packet Tracer, Wireshark infrastructure, VMs, containers, or network access as part of the MVP.
- Never make a browser simulation appear to have touched a real interface or production network.

## 3. Repository and dependency boundaries

### Workspace ownership

- `apps/web`: routing, locale shell, page composition, server/client boundaries, application use cases, repositories, and UI.
- `packages/network-engine`: implemented pure two-PC/switch domain behavior, deterministic events, snapshots, commands, and execution limits. Lab evaluation and persistence remain future boundaries.
- `packages/content-schema`: runtime schemas, localized content blocks, terminology/glossary contracts, references, and topology/lab schemas.
- `content/seed/en`: reviewed English concept/lab fixtures and source metadata.
- `supabase/migrations`: immutable database migrations and policy changes, after approval.
- `supabase/seed`: safe development/initial data fixtures only.
- `e2e`: user-facing flows against a controlled environment.
- `docs`: product, architecture, protocol, data, and operational decisions.

### Dependency direction

```text
UI components -> application use cases -> repositories/adapters
                             -> content schemas
                             -> network-engine
repositories -> Supabase client/server infrastructure
network-engine -> domain utilities only
```

The network engine must not import React, Next.js, Supabase, browser APIs, filesystem APIs, or wall-clock/random global functions. It may run in a browser worker, a server route, a test, or a future adapter without modification.

Do not create a catch-all `utils` module that mixes UI formatting, database calls, and protocol logic. Name modules by responsibility.

### Dependencies

Before adding a dependency, record:

- The problem it solves and why existing platform code is insufficient.
- Bundle/runtime impact and whether it works in Vercel/serverless and browser workers.
- License, maintenance, security, and free-tier implications.
- Whether it belongs in the engine, content-schema package, or web app.

Use the approved baseline only where it provides real product value: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, `@xyflow/react`, Framer Motion, and Supabase tooling. Avoid a framework inside the engine.

## 4. TypeScript and boundary validation

- Enable strict TypeScript. Do not weaken it to make a feature compile.
- Prefer discriminated unions, branded IDs where useful, and explicit return types at application/domain boundaries.
- Treat external input as `unknown` until parsed: URL params, locale values, form data, Supabase rows, JSONB, worker messages, translations, and stored snapshots.
- Do not use `any` as an escape hatch. If an untyped boundary is unavoidable, isolate it, validate it, and explain it.
- Share runtime schemas for data crossing browser/server/database/worker boundaries; do not duplicate handwritten interfaces.
- Validate both client-side for fast feedback and server-side for authority.
- Handle database nullability explicitly.
- Never interpolate user input into SQL, HTML, shell commands, storage paths, or log templates.

## 5. Educational content rules

### Complete concept experience

Every important topic must support, in a learner-appropriate order:

1. Simple conceptual explanation.
2. Technical explanation.
3. Clearly labeled real-world analogy.
4. Visual diagram with accessible text.
5. Animated step-by-step demonstration with pause/replay/static trace.
6. Interactive experiment.
7. Practical laboratory.
8. Troubleshooting challenge.
9. Knowledge assessment.

A learner must have the explanation and prerequisites before configuration is expected. A feature is not complete because a lesson has prose and a button; the experience contract must be validated.

### Accuracy and originality

- Use Practical Networking's CCNA index as a primary planning reference: <https://www.practicalnetworking.net/index/ccna/>.
- Maintain a source ledger with URL/title, date reviewed, reviewer, relevant authoritative references, and claims supported.
- Write original explanations, diagrams, examples, and assessments. Do not copy source prose, structure, images, or answer keys without permission and attribution.
- Mark conceptual simplifications and distinguish them from engine-implemented behavior.
- A technical reviewer checks terminology, assumptions, edge cases, and alignment between content, engine traces, and assessment.
- A simulated behavior must have engine tests; a purely conceptual claim still requires source/reviewer evidence.
- Content requires prerequisites, measurable objectives, a content version, and a next step.

### Localization and terminology

- English (`en`) is the first locale; design all content boundaries for future Somali (`so`).
- Use stable `path_key`, `concept_key`, `lab_key`, block IDs, and terminology IDs across translations.
- Translate presentation text, not networking rules or evaluator logic.
- Keep technical terms consistent through the version-controlled glossary. Canonical terms such as Ethernet, ARP, MAC, IPv4, and ICMP must not drift casually between lessons or languages.
- Do not publish machine-translated technical content without human language and networking review.
- A missing translation has an explicit fallback state; never imply that English text was reviewed as Somali.
- Locale-specific URLs and metadata must not change the underlying learning objective or engine behavior.

## 6. Next.js and UI rules

- Use Server Components for public/static data by default; opt into Client Components only for real interactivity.
- Keep authenticated/private responses dynamic and prevent personalized data from entering public caches.
- Validate locale segments and provide a safe unsupported-locale state.
- Keep browser APIs in client-only modules and ensure the initial render is stable enough for hydration.
- Use semantic HTML, visible focus, keyboard operation, labels, status announcements where needed, and sufficient contrast.
- Provide a reduced-motion path; motion must communicate state, not hide it.
- Interactive diagrams require an accessible text summary and a non-pointer way to inspect events/state.
- Every route with data has loading, empty, not-found, unauthorized, validation-error, dependency-error, and retry behavior where applicable.
- Prefer an absent feature or explicit `Not available yet` explanation over an inert control.
- Do not use color alone for packet state, pass/fail, device state, or warnings.
- Keep React Flow view state separate from canonical network state; view coordinates never change simulation results.
- Render only engine events; do not invent a packet path for an animation. The current simulator's controls call the existing engine; browser timers only pace presentation and never implement protocol behavior.
- Preserve an accessible static event trace and keyboard selection path when adding or changing visual event presentation.

## 7. Networking correctness rules

- Write or update the engine contract before exposing a new device/protocol control in the UI.
- Implement the smallest accurate rule set and document omissions. A teaching simplification must be labeled.
- Use deterministic clocks, event queues, stable IDs, and injected seeds. No `Date.now()`/`Math.random()` in domain behavior.
- A rejected command must not partially mutate state.
- Every run has limits for topology shape, input size, commands, events, virtual time, and execution duration.
- For the MVP, the topology validator must reject routers, extra switches, VLANs, trunks, routes, gateways, and unknown device types.
- Emit typed causal events for frame creation, MAC learning, broadcast/unicast forwarding, drops, ARP, IPv4 decisions, ICMP, and terminal outcomes.
- Test both happy paths and meaningful failures: invalid MAC/IP/mask, duplicate address, missing link, down interface, ARP failure, no gateway for a remote destination, and resource limit.
- Do not make ping succeed by directly connecting the PCs or skipping ARP/switch forwarding.
- Pin engine/lab/evaluator versions for saved work and submissions.
- Keep full traces in memory/local UI by default; do not store unlimited traces in the database.

## 8. Supabase and data rules

### Environment and secrets

Maintain a committed `.env.example` with names, descriptions, and safe placeholders. Keep actual values only in the approved local/hosting secret store.

Expected categories include:

- Public Supabase URL and publishable/anon key: browser-safe only when RLS is correct.
- Server-only service-role key, if eventually needed: never exposed to client bundles or logs.
- Site URL and auth redirect configuration.
- Non-secret build/runtime flags and locale configuration.

Do not print environment variables in diagnostics. If a secret appears in a log or commit, stop, rotate/revoke it, and document the incident.

### Clients and authorization

- Use the approved Supabase SSR pattern for request cookies and session refresh.
- Derive the current user from the verified session; never trust a submitted `user_id`.
- Treat client-side role checks as UX only. Enforce authorization in the server/use case and RLS.
- Isolate a service-role client behind server-only imports and use it only for narrowly justified evaluator/admin work.
- Public queries explicitly scope to published rows and requested locale.
- Never return hidden lab checks, private attempts/results, another user's workspace, or raw database errors to an unauthorized caller.

### Migrations and RLS

- No migration is created or applied before final approval.
- After approval, every schema/policy/index/function change is a named migration.
- Migrations are forward-only once applied; fixes are new migrations.
- Review destructive SQL separately and require explicit recovery approval.
- Enable RLS in the same delivery as table creation, before application reads/writes are merged.
- Add positive and negative policy tests: anonymous, own student data, another student's data, draft/published content, hidden checks, submission ownership, result write authority, and admin/evaluator operations.
- Keep seed fixtures free of secrets and hidden production answers.
- Use generated database types or a reviewed equivalent after schema changes; regenerate intentionally.

### Submission and result separation

- `lab_attempts` represents the student's submitted snapshot/commands.
- `lab_results` represents the trusted evaluator's score, status, safe evidence, and version metadata.
- Students may read their own result but cannot insert/update score, status, evaluator version, or hidden check outcomes.
- Do not implement a broad student update policy on a row containing evaluator authority.

## 9. Error handling and observability

Use typed application/domain errors with safe user messages and internal diagnostic metadata. At minimum distinguish:

- unsupported locale vs missing content;
- unauthenticated vs forbidden vs not found;
- invalid input vs unsupported version;
- dependency unavailable vs engine limit exceeded;
- evaluator failure vs learner configuration failure.

For server logs, include a correlation ID, operation, safe error code, duration, locale, and relevant version/attempt IDs. Never log tokens, service keys, raw private topology JSON, hidden checks, full user input, or unlimited packet traces.

User-facing messages tell the learner what they can do next. Never swallow an error and show a false pass, empty success, or silent reset.

## 10. Testing requirements

### Required layers

- **Unit:** domain utilities, content/locale schemas, glossary validation, use-case validation, authz helpers.
- **Engine scenario:** deterministic traces and failure outcomes for each supported MVP rule.
- **Database/RLS:** direct policy tests against a controlled Postgres/Supabase environment.
- **Component:** controls, localized content rendering, loading/error/empty states, and accessibility semantics.
- **Integration:** repositories/use cases, worker messages, evaluator, serialization migrations, and submission/result permissions.
- **End-to-end:** public concept journey, locale handling, auth/progress, save/load workspace, lab submit/retry, and unauthorized access.

Critical paths require behavior assertions, not only snapshots or button-presence checks. Milestones 4–5 have focused interaction and model tests for sending a ping, causal event order, pause/step/run/reset, IPv4 validation feedback, device/event selection, keyboard activation, down-interface and no-gateway failures, the faulty lab scenario, repair, required-direction success, reset, progressive hints, and completion gating. The React Flow host is mocked in those component tests; do not describe them as full browser, mobile, visual, or screen-reader coverage.

### Test hygiene

- Tests are deterministic and isolated.
- Fixtures have explicit content, locale, lab, engine, and evaluator versions.
- Never call production Supabase from tests.
- Do not depend on test order or wall-clock timing.
- Add a regression test for every fixed security, data-loss, translation, or engine-correctness bug.
- Golden traces assert domain facts, not UI copy or CSS.
- Hidden-check leakage tests inspect server payloads and client bundles where appropriate.

## 11. Git and change workflow

- Work on the current session branch only; do not switch, create, rename, or push another branch.
- Use small focused commits with a clear purpose, for example `docs: synchronize milestone 3 status` or `feat(engine): model arp exchange`.
- Keep generated build output, credentials, large traces, and datasets out of Git unless explicitly required.
- Review `git diff` and `git status` before committing.
- Do not rewrite history or force-push without explicit approval.
- Push only the current branch. Open a pull request only from that branch when requested/appropriate.
- A change touching schema, auth, RLS, service-role code, protocol behavior, or technical content requires focused review by the relevant owner.

## 12. Performance and free-tier discipline

- Paginate all user/content lists and cap query/result sizes.
- Cache/revalidate published content; avoid caching private responses.
- Keep the fixed simulation local/worker-based when safe and evaluator execution bounded.
- Do not enable Realtime, external search, analytics, queues, storage, or external lab infrastructure without a concrete approved requirement.
- Set payload, trace, file, and submission-retention limits before launch.
- Add an explicit limit before exposing any potentially unbounded operation.
- Verify current Supabase/Vercel plan limits at each release; provider quotas and pause behavior are not permanent assumptions.

## 13. Definition of done

A feature is done only when all applicable items are true:

- Requirements, learning objective, and user-visible behavior are documented.
- The correct module owns the behavior; no boundary violation was introduced.
- Types and runtime validation cover all external inputs and locale values.
- Authorization and RLS behavior are tested.
- Success, failure, loading, empty, unsupported, and limit states are handled.
- Accessibility, reduced motion, text alternatives, and keyboard behavior are addressed.
- Unit/integration/e2e tests cover critical paths.
- Technical content has source/reviewer metadata and original wording.
- Logs/errors are safe and diagnosable.
- Documentation, migrations, generated types, and environment examples are updated when applicable.
- Build, typecheck, lint, and relevant tests pass from a clean checkout.
- No secrets, fake behavior, unnecessary dependencies, or unapproved resources were added.

## 14. Pre-merge checklist

```text
[ ] Requirement/decision and learning objective linked
[ ] Current branch verified
[ ] git diff reviewed; no secrets or generated artifacts
[ ] TypeScript strict check passes
[ ] Lint/format passes
[ ] Relevant unit, integration, and e2e tests pass
[ ] RLS/authz and submission/result permissions pass
[ ] Engine determinism, MVP fixed-topology validation, and limits tested
[ ] Source ledger/technical review updated for content changes
[ ] Locale/glossary/accessible text reviewed for content changes
[ ] Loading/error/empty/unsupported states implemented
[ ] Keyboard/accessibility/reduced-motion checked
[ ] Migration is reviewed and approved, or no migration is included
[ ] .env.example/docs updated when needed
[ ] Free-tier/cost/privacy impact considered
```

## 15. Approval-specific rules

The fixed Milestone 3 engine, Milestone 4 simulator interface, and Milestone 5 public learning experience scopes are approved. The next permitted implementation stage is Milestone 6: learner persistence and MVP hardening. Later capabilities remain gated:

- Do not create or apply Supabase migrations, modify Auth/RLS/Storage, create Edge Functions, or create other cloud resources without separate data/operations approval.
- Do not deploy or purchase infrastructure.
- Do not add payment, analytics, or external network-tool integrations.
- Do not add routers, VLANs, routing, or other deferred protocols without a new contract and approval.
- Keep persistence, evaluator, and real-lab changes limited to their approved stages.
