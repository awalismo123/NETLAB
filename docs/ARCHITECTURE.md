# NETLAB Architecture

**Status:** Approved baseline; Milestones 3, 4, and 5 implemented; Milestone 6 learner persistence and MVP hardening next
**Date:** 2026-11-28
**Scope:** Application, education/content, simulation, data, localization, deployment, and future real-lab boundaries. This is a design document; it does not apply migrations or create cloud resources.

## 1. Final architectural principles

1. **Teach before configuring.** A concept experience presents simple and technical explanations before experiments, labs, or troubleshooting.
2. **Domain behavior is separate from presentation.** Networking rules live in a framework-independent TypeScript package, not in React components or route handlers.
3. **The MVP is intentionally fixed and truthful.** The first engine supports only two PCs communicating through one Ethernet switch. A larger topology builder is a later capability.
4. **The database is policy-protected.** Supabase Row Level Security is enabled on application tables, including tables that appear readable.
5. **The client is not trusted.** Browser validation improves UX, but server authorization and authoritative lab evaluation are required.
6. **Content identity is separate from language.** Stable concept keys and terminology IDs connect English and future Somali translations without duplicating protocol logic.
7. **Browser simulation is not real emulation.** A local deterministic simulation and a future GNS3/Containerlab-style integration have separate interfaces, trust models, and operational requirements.
8. **Published content is explicit.** Draft, published, and archived content have separate visibility and cache behavior.
9. **Every supported behavior is observable.** The engine emits typed events and state snapshots that the UI can inspect.
10. **Vercel-compatible by default.** Use request/response functions and browser workers rather than a required always-on simulator server.
11. **Prefer a small dependency and data surface.** Defer search, achievements, storage, Realtime, CMS, and external infrastructure until a concrete requirement justifies them.

## 2. Revised scope decisions

### MVP network engine and simulator interface

Milestone 3 implemented and tested the framework-independent engine for exactly:

- Two PC nodes.
- One Ethernet switch.
- Ethernet interfaces and point-to-point links from each PC to the switch.
- MAC addresses and Ethernet frames.
- MAC address learning.
- Broadcast, unknown-unicast, and known-unicast forwarding.
- Static IPv4 configuration on the two PCs.
- ARP request and reply.
- ICMP ping.
- Deterministic event stepping, inspection, reset, and execution limits.

Milestone 4 implements the learner-facing interface at `/en/labs/network-simulator/`. It consumes engine commands, chronological events/traces, and read-only snapshots for the fixed React Flow topology, controls, event timeline, PC ARP-cache and switch MAC-table inspectors, static trace, and typed failure/limit feedback. React Flow is a presentation/view model only; it does not implement protocol behavior, change canonical network state, or create decorative event paths.

Milestone 5 composes that interface into the public concept experience and guided lab at `/en/labs/two-pc-switch-troubleshooting/`. The lab scenario, deliberate IPv4 fault, progressive hints, evidence summary, and local completion rule live outside the engine; the required success state still comes from the engine snapshot and trace.

The MVP has one modeled local broadcast domain and no router. Routers, VLANs, trunking, static routing, IPv6, DHCP, DNS, TCP/UDP, NAT, ACLs, OSPF, wireless, and advanced protocols are future engine modules. No UI control may imply that they already work.

### Educational experience

A reusable concept page renders the following in order where applicable:

```text
simple explanation
technical explanation
real-world analogy
visual diagram
animated step-by-step demonstration
interactive experiment
practical laboratory
troubleshooting challenge
knowledge assessment
```

The page metadata contains prerequisites, objectives, concept key, locale, content version, and accuracy references. The lesson renderer can reuse the same engine event model for the diagram, animation, experiment, and lab without copying networking logic into the UI.

### Curriculum and references

NETLAB will cover beginner through advanced networking, including CCNA-level material and professional enterprise, ISP, fiber, FTTH, GPON, OLT, ONT, and telecommunications subjects. Practical Networking's CCNA index is a primary planning reference: <https://www.practicalnetworking.net/index/ccna/>.

The product creates original educational writing, examples, diagrams, and assessments. Each published technical topic has a source ledger and technical review record. Where a topic is simulated, engine scenarios are part of the accuracy evidence.

### Localization

English (`en`) is the initial locale. The content system is locale-aware from the first implementation and can add Somali (`so`) later:

- Content rows have a stable logical key and a locale-specific presentation.
- Translations do not fork engine rules, lab checks, or assessment intent.
- A version-controlled technical glossary provides stable terms, definitions, approved translations, and usage notes.
- Locale-aware URLs are planned from the start, such as `/en/...` and `/so/...`.
- A missing translation has an explicit fallback policy; it is never silently presented as if it were reviewed in the requested language.

## 3. Inspection and implementation snapshot

The original planning inspection found a public `awalismo123/NETLAB` repository with a minimal application foundation and no approved cloud changes. The implementation state is now:

- **Git repository:** `awalismo123/NETLAB`, public GitHub repository, default branch `main`. The framework-independent Milestone 3 engine is implemented in `packages/network-engine` and verified by deterministic tests.
- **Application boundary:** The existing Next.js foundation and lesson remain available. The Milestone 4 simulator is implemented in `components/simulator/`, and Milestone 5 adds the lesson journey plus `components/labs/troubleshooting-lab.tsx` at `/[locale]/labs/two-pc-switch-troubleshooting/`; all run the engine locally in the browser. A worker adapter, persistence, evaluator, and authentication remain future work.
- **Supabase:** No migrations, schema changes, authentication flow, storage resources, Edge Functions, or cloud resources were added for Milestones 3–5. Supabase remains a future application boundary and is not a dependency of the engine.

Any previously inspected project reference is recorded for planning traceability only. It must be supplied through environment configuration during a separately approved implementation, not hard-coded into client logic.

## 4. System context

```mermaid
flowchart LR
    Visitor[Visitor browser]
    Student[Authenticated learner browser]
    Admin[Admin browser]
    Vercel[Vercel Next.js application]
    Worker[Browser Web Worker\nnetwork-engine]
    Supabase[(Supabase\nPostgres/Auth/Storage)]
    Eval[Trusted evaluation boundary\nVercel route or future Edge Function]
    Future[Future external lab adapter\nGNS3 / Containerlab / Wireshark]

    Visitor --> Vercel
    Student --> Vercel
    Admin --> Vercel
    Student <--> Worker
    Vercel <--> Supabase
    Student --> Vercel
    Vercel --> Eval
    Eval <--> Supabase
    Eval -. future adapter only .-> Future
```

The browser may run the bounded two-PC simulation locally for responsiveness. It may not decide that an authenticated lab passed. A trusted evaluation boundary validates the submission, loads the scenario and hidden rules, replays the submission with a pinned engine version, and stores a result through an authorized server path.

## 5. Logical layers

### 5.1 Presentation layer

- Next.js App Router server components for public content and initial data loading.
- A locale segment for content routes, initially `[locale] = en`.
- Client components only where interactivity is required: event controls, topology canvas, inspectors, forms, and auth transitions.
- `components/simulator/` owns the Milestone 4 presentation adapter and local UI state; `components/lesson/` and `components/labs/` compose that adapter for Milestone 5 without owning protocol transitions.
- Tailwind CSS and shadcn/ui primitives for accessible design.
- React Flow (`@xyflow/react`) for visualizing the fixed MVP topology. In Milestones 4–5 it renders exactly two PCs, one Ethernet switch, and two links from engine snapshots; React Flow state is a view model, not the source of network behavior. General topology editing remains deferred.
- Framer Motion for restrained, optional motion. `prefers-reduced-motion` must switch to a static/event-list experience.

### 5.2 Education/application layer

Use cases coordinate content, progress, labs, and persistence without embedding protocol rules:

- `getLocalizedPublishedConcept` / `getLocalizedPath`.
- `getConceptExperience` and its ordered block contract.
- `saveLessonProgress`.
- `createSavedWorkspace` / `loadSavedWorkspace`.
- `startLabAttempt` / `submitLabAttempt`.
- `searchPublishedContent` (P1).
- `publishLocalizedContent` (P1 admin workflow).

Use cases validate input, authorize the current actor, call repositories, and translate expected failures into typed application errors. They are testable without rendering a page.

### 5.3 Domain layer

- `packages/network-engine`: the implemented two-PC/switch device model, Ethernet, MAC learning, ARP, IPv4 configuration, ICMP, deterministic event queue, typed events, state snapshots, commands, and execution limits.
- `packages/content-schema`: future generalized lesson block schemas, locale/translation keys, glossary contracts, topology snapshot schemas, and source-review metadata. Milestone 5 keeps the reviewed English lesson and lab scenario in version-controlled `content/` until that package is approved.

- Shared domain errors and version identifiers.

The evaluator, persistence, migration, and serialization-adapter boundaries remain future application work. The current engine exposes canonical topology/version fields but does not store submissions or calculate lab scores.

The engine must not import Next.js, React, Supabase, DOM APIs, Vercel APIs, timers, or uncontrolled randomness.

### 5.4 Infrastructure layer

- Supabase browser client for intentionally user-scoped browser operations.
- Supabase server client using request cookies for authenticated server components, route handlers, and server actions.
- Optional server-only service-role client for narrowly scoped trusted evaluation or administration; never bundled into a client module.
- Repositories for public content, progress, saved workspaces, lab submissions, and lab results.
- Storage/search/achievement adapters only when the corresponding later feature is approved.

## 6. Proposed repository structure

The structure below remains the target application architecture. The implemented repository is deliberately smaller than the target: its actual package layout and public API are recorded in [`NETWORK_ENGINE.md`](./NETWORK_ENGINE.md), the Milestone 4 interface lives under `components/simulator/`, and the Milestone 5 lesson/lab composition lives under `components/lesson/`, `components/labs/`, and `content/`. The `content-schema`, evaluator, serialization migrations, and persistence modules remain future work.

```text
NETLAB/
├── apps/
│   └── web/
│       ├── app/
│       │   ├── (marketing)/
│       │   ├── [locale]/paths/[pathSlug]/
│       │   ├── [locale]/lessons/[lessonSlug]/
│       │   ├── [locale]/labs/[labSlug]/
│       │   ├── search/                 # P1
│       │   ├── (auth)/login/
│       │   ├── account/
│       │   ├── progress/
│       │   ├── topologies/
│       │   └── admin/                  # P1
│       ├── components/
│       │   ├── content/
│       │   ├── diagrams/
│       │   ├── education/
│       │   ├── labs/
│       │   ├── topology/
│       │   └── ui/                     # shadcn/ui components
│       ├── features/
│       │   ├── auth/
│       │   ├── content/
│       │   ├── labs/
│       │   ├── progress/
│       │   └── topologies/
│       ├── lib/
│       │   ├── supabase/
│       │   ├── repositories/
│       │   ├── authz/
│       │   └── errors/
│       └── tests/
├── packages/
│   ├── network-engine/
│   │   ├── src/
│   │   │   ├── core/
│   │   │   ├── devices/
│   │   │   ├── protocols/
│   │   │   ├── evaluator/
│   │   │   ├── serialization/
│   │   │   └── index.ts
│   │   └── tests/
│   └── content-schema/
│       ├── src/
│       │   ├── blocks/
│       │   ├── localization/
│       │   ├── terminology/
│       │   ├── references/
│       │   └── index.ts
│       └── tests/
├── content/
│   └── seed/
│       └── en/                         # reviewed initial content
├── supabase/
│   ├── migrations/                      # after approval only
│   ├── seed/
│   └── tests/
├── docs/
├── e2e/
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── next.config.ts
├── tailwind.config.ts
└── .env.example
```

The `content-schema` package remains small. It exists to ensure localized blocks, terminology, lab definitions, and topology snapshots have one runtime-validated contract.

## 7. Concept content flow

1. A lesson record identifies a stable logical concept and a locale-specific presentation.
2. The server loads the published localized lesson and ordered typed blocks.
3. The renderer presents simple and technical explanations before interactive controls.
4. Diagram and animation blocks consume the same typed engine events used by experiments; they do not duplicate protocol rules.
5. The experiment uses the bounded two-PC/switch engine locally or in a worker.
6. The Milestone 5 lab uses a separate public scenario definition and derives local completion from the engine snapshot and chronological trace; submission to a trusted evaluator is deferred.
7. The assessment records local learner evidence, not a fabricated success flag or official score.
8. The next-step block links prerequisites and the next concept or practice lab in the path.

Every interactive block has an accessible static/text alternative.

## 8. Request and data flows

### Public localized content

1. A server component receives a validated locale and stable slug.
2. The repository selects a published row for that locale; if fallback is allowed, it records the fallback state in the response.
3. Public content is cached/revalidated because it contains no user-specific data.
4. Interactive blocks hydrate only after the static explanation is available.

### Authenticated private data

1. The browser authenticates with Supabase Auth.
2. Request cookies are passed to the Next.js server client.
3. The use case derives the current user from the verified session; it never trusts a submitted user ID.
4. Repositories perform RLS-protected reads/writes.
5. The UI receives typed results or safe errors, never raw database errors containing sensitive details.

### Saving the MVP workspace

1. The client converts the fixed React Flow view into a canonical two-PC/switch snapshot.
2. `content-schema` validates devices, links, interface configuration, IPv4 fields, limits, and engine version.
3. The server repeats validation and enforces ownership.
4. RLS permits only the owner to access private work.
5. Versioned migration functions handle future snapshot changes; unsupported versions are reported rather than silently rewritten.

### Lab submission and result

1. The server loads the public browser-lab definition and the hidden check specification through a trusted boundary.
2. The submitted snapshot is parsed with strict size and shape limits.
3. The evaluator rejects unsupported versions or malformed commands.
4. The engine replays the fixed two-PC/switch scenario deterministically.
5. A private submission record is stored separately from the evaluator-owned result record.
6. The student can read their own result, but cannot insert or alter score, pass/fail status, evaluator version, or hidden check outcomes.

## 9. Authentication, authorization, and trust boundaries

- Supabase Auth owns identity and sessions.
- `profiles` stores display data and a server-managed role. A normal client may update only explicitly allowed profile fields.
- Admin status is never inferred from a user-controlled field. Use server-managed claims or a protected role record and a carefully defined authorization function.
- Anonymous users can read only published public content and public lab definitions.
- Private progress, saved workspaces, submissions, and results are owner-scoped with `auth.uid()`.
- Hidden lab rules are inaccessible to anonymous users and students through the public API.
- Evaluator writes to result fields occur through a trusted server-only boundary.
- Any service-role client is isolated behind a server-only import guard and is never imported by a client component or shared browser barrel.

## 10. Real laboratory integration boundary

The MVP has no GNS3, Containerlab, Packet Tracer, Wireshark, virtual machine, container network, or external network infrastructure.

Future real-lab integrations are adapters behind a separate interface, for example:

```text
ExternalLabAdapter
  provision(request)
  submit(configuration)
  getStatus(jobId)
  collectEvidence(jobId)
  cleanup(jobId)
```

A future adapter must define:

- Whether it imports a topology, provisions a lab, executes commands, or collects a trace.
- Where credentials and network access live; never in the public browser.
- Asynchronous job state, timeouts, cleanup, and tenant isolation.
- Evidence format and how it maps to a learning objective.
- Cost, quota, abuse protection, and failure recovery.

External adapters must not change the browser engine's meaning or be required for an MVP lesson to work.

## 11. Content, references, and publication

- Content block schemas are versioned and validated before rendering.
- The first seed content is English and reviewed in Git; it is not an unreviewed CMS dump.
- Each technical topic has a source ledger, with Practical Networking as a primary CCNA planning reference plus authoritative technical references as appropriate.
- Explanations, diagrams, examples, and assessments are original. Reference material is used for accuracy and structure, not copied.
- A published localized lesson references only public blocks and assets.
- Hidden lab rules are separate from public definitions and are never serialized into a public lesson payload.
- A later authoring workflow can write drafts to Supabase, but publication still validates locale, stable keys, links, terminology, references, and hidden-data boundaries.
- Search is P1; it should use PostgreSQL full-text search only after the minimal content model is stable.

## 12. Deployment architecture

### Vercel

- Hosts the Next.js application and request/response route handlers.
- Uses environment variables for public Supabase URL/key and server-only credentials.
- Does not require a long-running simulator process.
- Uses cache tags/revalidation for public content only; authenticated responses remain dynamic and private.

### Supabase

- Auth: identity, sessions, and recovery.
- Postgres: minimal public content metadata, private learner data, lab definitions/checks, submissions, and results.
- Storage: deferred until approved content assets or user exports require it.
- Realtime: not required for MVP.
- Edge Functions: optional future trusted boundary; not required for the first evaluator if a Vercel route meets the limits.

## 13. Reliability, observability, and failure handling

Expected failures are typed and user-safe:

- `UnsupportedLocale`: offer an approved fallback or locale selector.
- `Unauthenticated`: ask the user to sign in.
- `Forbidden`: explain that the resource is unavailable without revealing whether a private ID exists.
- `NotFound`: render a normal not-found state.
- `ValidationError`: identify the field/action that can be fixed.
- `UnsupportedVersion`: offer reset/export guidance rather than silently changing behavior.
- `SimulationLimitExceeded`: explain the bound and offer reset.
- `DependencyUnavailable`: preserve local work and provide retry behavior.
- `EvaluationUnavailable`: keep the submission state and allow a safe retry without claiming pass/fail.

Log a correlation ID, operation, safe error code, latency, locale, engine version, and evaluation ID where applicable. Do not log tokens, service keys, raw private topology payloads, hidden checks, or unbounded packet traces.

## 14. Performance and safety limits

The architecture must enforce:

- Fixed MVP topology size: two PCs, one switch, and the defined links.
- Maximum commands, frame/packet payload bytes, ARP entries, event count, and virtual time per run.
- Maximum persisted workspace/submission JSON size.
- Maximum evaluator duration and a cancellation/timeout path.
- Pagination for content and learner data lists.
- Lazy loading for editor/visualization code.
- No unbounded `select *` on public or private tables.

The numbers are configuration owned by the engine/evaluator version, not magic constants scattered across UI components.

## 15. Key risks and mitigations

| Risk | Consequence | Mitigation |
| --- | --- | --- |
| UI rules diverge from engine | Misleading education | Framework-independent engine, typed events, golden traces |
| MVP expands into a fake general emulator | High complexity and false claims | Fixed two-PC/switch contract and explicit deferred capabilities |
| Client claims a lab pass | Cheating and unreliable progress | Server-authoritative replay and separate result write path |
| Public content leaks hidden answers | Labs become trivial | Separate public definition and hidden check tables; payload tests |
| RLS is added late | Existing data becomes hard to secure | Minimal schema with RLS tests before private data use |
| Translation forks technical behavior | Inconsistent learning | Stable concept/term IDs; localized presentation only |
| Reference content is copied or becomes stale | Legal/accuracy risk | Original writing, source ledger, reviewer/date, and update process |
| Large traces exhaust browser/server limits | Frozen UI or failed requests | Fixed topology, event bounds, worker execution, summaries |
| External tools require privileged access | Security and operational cost | Future server-side adapters with isolated jobs and cleanup |
| Provider quotas or pauses change | Unexpected unavailability/cost | Verify plan before launch; cache public data and cap writes |

## 16. Completed and remaining decisions

Completed for Milestones 3–5:

- The two-PC/one-switch engine contract is approved and implemented.
- The engine is framework-independent, deterministic, bounded, and the source of truth for Ethernet, switching, ARP, IPv4 local-delivery decisions, and ICMP ping.
- The interactive simulator interface is implemented as a separate presentation adapter over engine commands, events/traces, and snapshots.
- The first lesson, interactive experiment, guided troubleshooting lab, local evidence/completion rule, final assessment, and reset/retry path are implemented without duplicating protocol behavior.
- No Supabase schema, authentication, persistence, evaluator, or real-lab infrastructure is required or changed by Milestones 3–5.

Next planned stage is Milestone 6: learner persistence and MVP hardening. Still requiring separate approval before the corresponding later work:

- Confirm the minimal authentication and private progress experience.
- Confirm the versioned saved-workspace, submission, and trusted evaluator boundaries.
- Confirm the proposed minimal MVP database and deferred tables in `DATABASE.md`.
- Confirm the trusted evaluator placement: Vercel route first, Edge Function only if required by limits.
- Confirm the inspected Supabase `NETLAB` project and its plan/region.
