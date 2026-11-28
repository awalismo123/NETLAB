# NETLAB Development Rules

**Status:** Proposed engineering rules for approval
**Date:** 2026-11-28
**Applies to:** Application code, simulation code, database changes, content, tests, and operational configuration.

These rules exist to protect learner trust and keep the product maintainable. They are stricter than a prototype checklist because NETLAB is a public, multi-user education platform.

## 1. Non-negotiable rules

1. Do not expose Supabase service-role credentials, database passwords, or other secrets to the browser, Git, logs, screenshots, or error payloads.
2. Do not claim a networking behavior is implemented until the engine calculates it and tests cover success and failure paths.
3. Do not put protocol rules, lab scoring, or authorization decisions in React components.
4. Do not add decorative buttons, fake progress, fake packet traces, or placeholder success states.
5. Do not bypass RLS with a broad privileged query when an owner-scoped policy is appropriate.
6. Do not edit production schema manually; use a reviewed migration.
7. Do not delete, rename, overwrite, or reset existing cloud resources/data without explicit approval and a recovery plan.
8. Do not add a paid service, analytics tracker, or major dependency without an approved need and a cost/privacy review.
9. Do not merge code that fails typecheck, lint, relevant tests, or the documented accessibility/error-state requirements.
10. Work only on the session's current branch. Do not create or push a different branch.

## 2. Repository and dependency boundaries

### Workspace ownership

- `apps/web`: routing, page composition, server/client boundaries, application use cases, repositories, and UI.
- `packages/network-engine`: pure networking domain behavior and deterministic evaluation primitives.
- `packages/content-schema`: runtime schemas and canonical content/topology contracts.
- `supabase/migrations`: immutable database migrations and policy changes.
- `supabase/seed`: safe, reviewed development/initial content fixtures only.
- `e2e`: user-facing flows against a controlled environment.
- `docs`: product, architecture, protocol, security, and operational decisions.

### Dependency direction

```text
UI components -> application use cases -> repositories/adapters
                             -> content schemas
                             -> network-engine
repositories -> Supabase client/server infrastructure
network-engine -> domain utilities only
```

The network engine must not import React, Next.js, Supabase, browser APIs, filesystem APIs, or wall-clock/random global functions. The engine may be executed by a browser worker, a server route, a test, or a future adapter without modification.

Do not create a catch-all `utils` module that mixes UI formatting, database calls, and protocol logic. Name modules by responsibility.

### Dependencies

Before adding a dependency, record:

- The problem it solves and why existing platform code is insufficient.
- Bundle/runtime impact and whether it works in Vercel/serverless and browser workers.
- License, maintenance, security, and free-tier implications.
- Whether it belongs in the engine package or the web app.

Use the planned baseline only where it provides real product value: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, `@xyflow/react`, Framer Motion, and Supabase tooling. Avoid a framework inside the engine.

## 3. TypeScript and validation

- Enable strict TypeScript. Do not weaken it to make a feature compile.
- Prefer discriminated unions, branded IDs where useful, and explicit return types at application/domain boundaries.
- Treat external input as `unknown` until parsed: URL params, form data, Supabase rows, JSONB, worker messages, and stored snapshots.
- Do not use `any` as an escape hatch. If an untyped boundary is unavoidable, isolate it, validate it, and explain it.
- Share schemas for data that crosses the browser/server/database/worker boundary; do not duplicate handwritten interfaces.
- Validate both client-side for fast feedback and server-side for authority.
- Handle nullability from the database explicitly.
- Never interpolate user input into SQL, HTML, shell commands, storage paths, or log templates.

## 4. Next.js and UI rules

- Use Server Components for public/static data by default; opt into Client Components only for real interactivity.
- Keep authenticated/private responses dynamic and prevent personalized data from entering public caches.
- Keep browser APIs in client-only modules and ensure the initial render is stable enough for hydration.
- Use semantic HTML, visible focus, keyboard operation, labels, status announcements where needed, and sufficient contrast.
- Provide a reduced-motion path; motion must communicate state, not hide it.
- Interactive diagrams require an accessible text summary and a non-pointer way to inspect relevant events/state.
- Every route with data has loading, empty, not-found, unauthorized, validation-error, dependency-error, and retry behavior where applicable.
- Prefer an absent feature or an explicit `Not available yet` explanation over an inert control.
- Do not use color alone for packet state, pass/fail, device state, or warnings.
- Keep topology editor state separate from canonical network state; view coordinates must never change simulation results.

## 5. Networking correctness rules

- Write or update the engine contract before exposing a new protocol/device control in the UI.
- Implement the smallest accurate rule set and document omissions. A teaching simplification must be labeled as such.
- Use deterministic clocks, event queues, stable IDs, and injected seeds. No `Date.now()`/`Math.random()` in domain behavior.
- A rejected command must not partially mutate state.
- Every run has limits for topology size, input size, events, virtual time, and execution duration.
- Emit typed causal events for forwarding, delivery, drops, cache changes, route decisions, and terminal outcomes.
- Test both happy paths and meaningful failures: invalid address, wrong mask, missing route, VLAN mismatch, down interface, ARP failure, TTL expiry, and resource limit.
- Do not make ping succeed by directly connecting source and destination or skipping ARP/routing events.
- Pin engine/evaluator versions for saved topologies and lab attempts.
- Keep full traces in memory/local UI by default; do not store unlimited traces in the database.

## 6. Supabase and data rules

### Environment and secrets

Maintain a committed `.env.example` with names, descriptions, and safe placeholders. Keep actual values only in the approved local/hosting secret store.

Expected categories include:

- Public Supabase URL and publishable/anon key: browser-safe only when RLS is correct.
- Server-only service-role key, if eventually needed: never exposed to client bundles or logs.
- Site URL and auth redirect configuration.
- Non-secret build/runtime flags.

Do not print environment variables in diagnostics. If a secret appears in a log or commit, stop, rotate/revoke it, and document the incident.

### Clients and authorization

- Use the approved Supabase SSR pattern for request cookies and session refresh.
- Derive the current user from the verified session; do not trust a submitted `user_id`.
- Treat client-side role checks as UX only. Enforce authorization in the server/use case and RLS.
- Isolate any service-role client behind server-only imports and use it only for a narrowly justified task such as protected lab evaluation or migration administration.
- Public queries explicitly scope to published content even when an RLS policy also does so.
- Never return hidden lab checks, private attempts, another user's topology, or raw database errors to an unauthorized caller.

### Migrations and RLS

- Every schema/policy/index/function change is a named migration.
- Migrations are forward-only once applied; fixes are new migrations.
- Review destructive SQL separately and require an explicit approval/recovery plan.
- Enable RLS in the same delivery as table creation, before application reads/writes are merged.
- Add positive and negative policy tests: anonymous, own student data, another student's data, draft content, published content, and admin operations.
- Keep seed fixtures free of secrets and hidden production answers.
- Use generated database types or a reviewed equivalent after schema changes; regenerate intentionally, not as an unreviewed bulk diff.

## 7. Content rules

- Content has an owner/reviewer, level, prerequisites, objectives, version, and publication state.
- Use stable slugs and links; do not make a lesson URL depend on an editable title.
- Validate every content block against a versioned schema.
- Do not put hidden lab rubrics or answer keys in public lesson JSON, HTML, search documents, or client bundles.
- State whether a diagram is conceptual, packet-accurate, or a simplified model.
- Provide text alternatives for diagrams/animations and explain vendor-specific behavior when relevant.
- Cite or license external images, examples, and technical references according to the approved content policy.
- Review language for false certainty; explain limits and assumptions.
- A lesson should link to a practical action, check, simulation, or troubleshooting task when the topic supports one.

## 8. Error handling and observability

Use typed application/domain errors with safe user messages and internal diagnostic metadata. At minimum distinguish:

- unauthenticated vs forbidden vs not found;
- invalid input vs unsupported version;
- dependency unavailable vs engine limit exceeded;
- evaluator failure vs learner configuration failure.

For server logs, include a correlation ID, operation, safe error code, duration, and relevant version/attempt IDs. Never log tokens, service keys, raw private topology JSON, full user input, or unlimited packet traces.

User-facing error messages should tell the learner what they can do next. Do not swallow an error and show a false pass, empty success, or silently reset work.

## 9. Testing requirements

### Required layers

- **Unit:** domain utilities, content schemas, use-case validation, authz helpers.
- **Engine scenario:** deterministic traces and failure outcomes for each supported protocol.
- **Database/RLS:** direct policy tests against a controlled Supabase/Postgres environment.
- **Component:** interactive controls, loading/error/empty states, accessibility semantics.
- **Integration:** repositories/use cases, worker messages, server evaluator, serialization migrations.
- **End-to-end:** public lesson journey, auth/progress, save/load topology, lab submit/retry, and unauthorized access.

Critical paths must be covered by more than a snapshot. Tests should assert behavior and evidence. Do not accept a test that only verifies a button is present.

### Test hygiene

- Tests must be deterministic and isolated.
- Use fixtures with explicit engine/content versions.
- Do not call production Supabase from tests.
- Do not depend on test order or wall-clock timing.
- Add a regression test for every fixed security, data-loss, or engine-correctness bug.
- Keep golden traces focused on domain facts; do not make them depend on UI copy or CSS.

## 10. Git and change workflow

- Work on the current session branch only: `arena/b5ddc633-netlab`.
- Use small, focused commits with a clear purpose, for example `docs: add architecture plan` or `feat(engine): model arp cache`.
- Keep generated build output, local credentials, large traces, and datasets out of Git unless the repository explicitly requires them.
- Review `git diff` and `git status` before committing.
- Do not rewrite history or force-push without explicit approval.
- Push only the current branch. Open a pull request only from that branch when requested/appropriate.
- A change touching schema, auth, RLS, service-role code, or protocol behavior requires a focused review by the relevant owner.

## 11. Performance and free-tier discipline

- Paginate all user/content lists and cap query/result sizes.
- Cache/revalidate published content; avoid caching private responses.
- Keep simulations local/worker-based when safe and server evaluation bounded.
- Do not enable Realtime, external search, analytics, or background infrastructure without a concrete requirement.
- Set payload, trace, file, and attempt-retention limits before launch.
- Measure before optimizing, but add an explicit limit before exposing a potentially unbounded operation.
- Verify current Supabase/Vercel plan limits at each release; provider quotas and pause behavior are not permanent assumptions.

## 12. Definition of done

A feature is done only when all applicable items are true:

- Requirements and user-visible behavior are documented.
- The correct module owns the behavior; no boundary violation was introduced.
- Types and runtime validation cover all external inputs.
- Authorization and RLS behavior are tested.
- Success, failure, loading, empty, unsupported, and limit states are handled.
- Accessibility and reduced-motion behavior are addressed.
- Unit/integration/e2e tests are present for critical paths.
- Logs/errors are safe and diagnosable.
- Documentation, migrations, generated types, and environment examples are updated.
- Build, typecheck, lint, and relevant tests pass from a clean checkout.
- No secrets, fake behavior, unnecessary dependencies, or unapproved resources were added.

## 13. Pre-merge checklist

```text
[ ] Requirement/decision linked
[ ] Current branch verified
[ ] git diff reviewed; no secrets or generated artifacts
[ ] TypeScript strict check passes
[ ] Lint/format passes
[ ] Relevant unit and integration tests pass
[ ] RLS/authz tests pass for data changes
[ ] Engine determinism/limits tested for simulation changes
[ ] Loading/error/empty/unsupported states implemented
[ ] Keyboard/accessibility/reduced-motion checked
[ ] Migration is reviewed and non-destructive, or approval is recorded
[ ] .env.example/docs updated when needed
[ ] Free-tier/cost/privacy impact considered
```

## 14. Approval-specific rules

Until the planning approval gate is cleared:

- Do not scaffold the full application.
- Do not create migrations in the selected Supabase project.
- Do not create Edge Functions, storage buckets, API keys, branches, or other cloud resources.
- Do not add payment, analytics, or external network-tool integrations.
- Keep this planning change limited to the approved documentation and any explicitly requested review work.
