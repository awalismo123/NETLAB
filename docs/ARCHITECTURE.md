# NETLAB Architecture

**Status:** Proposed architecture for approval
**Date:** 2026-11-28
**Scope:** Application, data, simulation, deployment, and trust boundaries. This document describes a design; it does not apply migrations or create cloud resources.

## 1. Architectural principles

1. **Domain behavior is separate from presentation.** Networking rules live in a framework-independent TypeScript package, not in React components or route handlers.
2. **The database is policy-protected.** Supabase Row Level Security is enabled on all application tables, including tables that appear to be readable.
3. **The client is not trusted.** Browser validation improves UX, but server-side authorization and authoritative lab evaluation are still required.
4. **Published content is explicit.** Draft, published, and archived content have separate visibility rules and cache behavior.
5. **Every supported simulation behavior is observable.** The engine emits typed events and state snapshots that the UI can inspect.
6. **The MVP is bounded.** Topology size, event count, payload size, and execution time have hard limits.
7. **Vercel-compatible by default.** Use request/response functions and browser workers rather than a required always-on application server.
8. **Prefer a small dependency surface.** Add a package only when its maintenance, security, and runtime cost are justified.

## 2. Inspection snapshot

The repository and connected integrations were inspected before this proposal:

- **Git repository:** `awalismo123/NETLAB`, public GitHub repository, default branch `main`, currently containing only `README.md` at the base commit. The working branch is `arena/b5ddc633-netlab`.
- **GitHub integration:** A dedicated GitHub connector is not available in this session. Repository operations are available through the configured local `git` remote and authenticated `gh` CLI. The remote currently has the `main` branch; no application structure or CI was present.
- **Supabase connector:** Enabled and credentials validated successfully. Read and write administration tools are available, including project inspection, SQL/migration execution, auth configuration, storage-related project health, edge functions, secrets, and project lifecycle operations.
- **Selected Supabase project:** `NETLAB`, reference `ynxgeqcdvtkaxygqjraw`, region `eu-west-2`, status `ACTIVE_HEALTHY`, PostgreSQL 17.12.0.002. Auth, database, REST, Storage, and Realtime health checks were healthy at inspection time.
- **Supabase project state:** No migrations and no Edge Functions were listed. No database schema was changed and no cloud resource was created by this planning task.

The Supabase project reference is recorded here for planning traceability only. It must be supplied through environment configuration during implementation; it must not be hard-coded into client logic.

## 3. System context

```mermaid
flowchart LR
    Visitor[Visitor browser]
    Student[Authenticated learner browser]
    Admin[Admin browser]
    Vercel[Vercel Next.js application]
    Worker[Browser Web Worker\nnetwork-engine]
    Supabase[(Supabase\nPostgres/Auth/Storage)]
    Eval[Trusted evaluation boundary\nVercel route or Edge Function]
    Future[Future external tools\nGNS3 / Containerlab / Wireshark]

    Visitor --> Vercel
    Student --> Vercel
    Admin --> Vercel
    Student <--> Worker
    Vercel <--> Supabase
    Student --> Vercel
    Vercel --> Eval
    Eval <--> Supabase
    Eval -. future adapter .-> Future
```

The browser may run a bounded simulation locally for responsiveness. It may not decide that an authenticated lab passed. The trusted evaluation boundary validates the submission, loads the scenario/rubric, replays the submission with a pinned engine version, and stores the result through an authorized server path.

## 4. Logical layers

### 4.1 Presentation layer

- Next.js App Router server components for public content and initial data loading.
- Client components only where interactivity is required: topology canvas, event controls, forms, filters, and auth transitions.
- Tailwind CSS and shadcn/ui primitives for a consistent accessible design system.
- React Flow (`@xyflow/react`) for topology visualization and editing. React Flow node/edge state is a view model, not the source of network behavior.
- Framer Motion for restrained, optional motion. `prefers-reduced-motion` must disable nonessential animation.

### 4.2 Application layer

Use-case functions coordinate the domain and infrastructure without embedding protocol rules:

- `getPublishedPath` / `getPublishedLesson`.
- `saveLessonProgress`.
- `createSavedTopology` / `loadSavedTopology`.
- `startLabAttempt` / `submitLabAttempt`.
- `searchPublishedContent`.
- `publishContent` (admin only).

Use cases validate input, authorize the current actor, call repositories, and translate expected failures into typed application errors. They should be callable from route handlers/server actions and testable without rendering a page.

### 4.3 Domain layer

- `packages/network-engine`: device, link, packet, protocol, event, state, and evaluator logic. It must not import Next.js, React, Supabase, DOM APIs, or Vercel APIs.
- Content schemas: typed block definitions, lab scenario schemas, and topology snapshot schemas. Runtime validation is required at all untrusted boundaries.
- Shared domain errors and version identifiers.

### 4.4 Infrastructure layer

- Supabase browser client for user-scoped browser operations only when appropriate.
- Supabase server client using request cookies for authenticated server components, route handlers, and server actions.
- Optional server-only service-role client for narrowly scoped administrative/evaluation operations. It must be isolated in server-only modules and never bundled into client code.
- Repositories for content, progress, attempts, topologies, achievements, and audit events.
- Storage adapters for content assets and user files.

## 5. Proposed repository structure

A small workspace keeps the engine independently testable without splitting the product into multiple repositories:

```text
NETLAB/
├── apps/
│   └── web/
│       ├── app/
│       │   ├── (marketing)/
│       │   ├── (content)/paths/[pathSlug]/
│       │   ├── (content)/lessons/[lessonSlug]/
│       │   ├── labs/[labSlug]/
│       │   ├── search/
│       │   ├── (auth)/login/
│       │   ├── account/
│       │   ├── progress/
│       │   ├── topologies/
│       │   └── admin/
│       ├── components/
│       │   ├── content/
│       │   ├── diagrams/
│       │   ├── labs/
│       │   ├── topology/
│       │   └── ui/                # shadcn/ui components
│       ├── features/
│       │   ├── auth/
│       │   ├── content/
│       │   ├── labs/
│       │   ├── progress/
│       │   ├── search/
│       │   └── topologies/
│       ├── lib/
│       │   ├── supabase/
│       │   ├── repositories/
│       │   ├── authz/
│       │   └── errors/
│       ├── public/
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
│       └── tests/
├── supabase/
│   ├── migrations/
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

The `content-schema` package can remain small. It exists to ensure lesson blocks, lab definitions, and topology snapshots have one runtime-validated contract instead of several slightly different TypeScript interfaces.

## 6. Request and data flows

### Public content

1. A server component requests a published path/lesson through a repository.
2. The repository uses the server Supabase client and a query constrained by `status = 'published'`.
3. The response is rendered and can be cached/revalidated because it contains no user-specific data.
4. Interactive blocks hydrate as client components only after their static explanation is available.

### Authenticated private data

1. The browser authenticates with Supabase Auth.
2. Request cookies are passed to the Next.js server client using the approved SSR integration.
3. The use case derives the current user from the verified session; it does not accept a user ID from the form as authority.
4. The repository performs an RLS-protected read/write.
5. The UI receives a typed result or a safe error, never raw database errors containing sensitive details.

### Saving a topology

1. The client converts its React Flow view model into a canonical topology snapshot.
2. The content-schema package validates node types, links, addresses, limits, and engine version.
3. The server repeats validation and enforces the authenticated owner.
4. Supabase RLS permits only the owner (or an explicitly public read) to access the row.
5. On load, a versioned migration upgrades old snapshots before they reach the editor.

### Lab evaluation

1. The server loads the public scenario and the hidden check specification through a trusted boundary.
2. The submitted snapshot is parsed with strict size and shape limits.
3. The evaluator rejects unsupported engine versions or malformed commands.
4. The engine replays the scenario deterministically with fixed limits.
5. The result stores score, check outcomes, engine/evaluator versions, and safe learner feedback. It does not store unbounded packet traces by default.

## 7. Authentication, authorization, and trust boundaries

- Supabase Auth owns identity and sessions.
- `profiles` stores application display data and a server-managed role. A client may update only explicitly allowed profile fields.
- Admin status is never inferred from a user-controlled field. Use server-managed claims or a protected role record and a carefully defined authorization function.
- Public content policies allow only published rows to anonymous users.
- Private data policies are owner-based using `auth.uid()`.
- Admin writes are exposed only through server-side use cases and audited.
- Any service-role client is placed in a module with a server-only import guard and is never imported by a client component, shared barrel, or browser bundle.

## 8. Simulation integration

The topology editor has three representations:

1. **View model:** React Flow nodes/edges, selection, layout, and transient UI state.
2. **Canonical topology:** serializable domain snapshot accepted by the engine.
3. **Runtime state:** device tables, queues, clocks, and events produced by the engine.

Conversion is explicit and tested in both directions where supported. A React component may request `simulation.run()` and render returned events, but it may not implement ARP, switching, routing, or scoring logic.

For small demos, the engine can run in the main thread. For lab-sized work, use a Web Worker with a message protocol carrying commands, progress, typed events, and bounded errors. The worker is an optimization; it must not become a second implementation of the protocol rules.

## 9. Content and publishing architecture

- Content block schemas are versioned and validated before rendering.
- A published lesson references only public assets and public block data.
- Hidden lab checks are stored separately from public scenario data and are never serialized into a public lesson payload.
- Seed content should be reviewable in Git for the first release. A later admin editor may write drafts to Supabase, but publishing still performs schema and link validation.
- Search initially uses PostgreSQL full-text search over published titles, summaries, and lesson text. An external search service is not required for MVP.

## 10. Deployment architecture

### Vercel

- Hosts the Next.js application and request/response route handlers.
- Uses environment variables for public Supabase URL/key and server-only credentials.
- Does not require a long-running Node process.
- Uses cache tags/revalidation only for published public content; authenticated responses are dynamic and private.

### Supabase

- Auth: identity, sessions, and recovery.
- Postgres: content metadata, progress, attempts, topologies, and achievements.
- Storage: approved content assets and, later, user-owned exports.
- Realtime: not required for MVP; add only for a concrete feature such as collaborative work or live admin updates.
- Edge Functions: optional. Use one only when a trusted evaluation or webhook workload cannot fit cleanly in a Vercel route and after its operational cost is understood.

### Future external tools

GNS3, Containerlab, Packet Tracer, and Wireshark integrations are adapters behind explicit interfaces. They must not be coupled to the browser engine or assumed to be available in the MVP. A future adapter must state whether it imports a topology, exports a trace, or executes an external lab, and how credentials/network access are isolated.

## 11. Reliability, observability, and failure handling

Expected failures are typed and user-safe:

- `Unauthenticated`: ask the user to sign in.
- `Forbidden`: explain that the resource is not available without revealing whether a private ID exists.
- `NotFound`: render a normal not-found state.
- `ValidationError`: identify the field/action that can be fixed.
- `UnsupportedVersion`: offer reset/export guidance rather than silently changing behavior.
- `SimulationLimitExceeded`: show which bound was reached and offer reset or a smaller topology.
- `DependencyUnavailable`: preserve local work and provide retry behavior.

Log a correlation ID, route/use-case name, safe error code, latency, engine version, and evaluation ID where applicable. Do not log tokens, service keys, raw private topology payloads, or full packet traces by default.

## 12. Performance budgets and safeguards

Exact budgets should be measured during implementation, but the architecture must enforce:

- Maximum nodes, links, commands, packet payload bytes, and simulation events per run.
- Maximum persisted JSON size for a topology, with server-side enforcement.
- Maximum evaluation duration and a cancellation path.
- Pagination for content lists, attempts, and saved topologies.
- Lazy loading for topology/editor code and heavy visualization assets.
- No unbounded `select *` on public or user-owned tables.

The numbers are configuration, not magic constants spread across components; store them with the engine/evaluator version and test them at the boundary.

## 13. Key architectural risks and mitigations

| Risk | Consequence | Mitigation |
| --- | --- | --- |
| Engine rules leak into UI code | Inconsistent or untestable behavior | Framework-independent engine package and dependency checks |
| Client claims a lab pass | Cheating and unreliable progress | Server-authoritative replay with pinned versions |
| Public content leaks hidden answers | Labs become trivial | Separate public scenario and private checks; payload tests |
| RLS is added late | Existing data becomes hard to secure | Write policy tests with the first migration; deny by default |
| Realtime is assumed too early | Free-tier usage and complexity increase | Keep MVP request/response and local state; add Realtime only for a defined need |
| Large event traces exhaust browser/server limits | Frozen UI or failed requests | Event bounds, worker execution, summaries, pagination, trace sampling policy |
| Content changes break saved work | Learners lose topologies/attempt reproducibility | Version snapshots and migration functions |
| Provider quotas or pauses change | Unexpected unavailability or cost | Confirm current plan before launch; cache public data, cap writes, monitor usage, document restore procedure |
| External tools require privileged network access | Security and deployment complexity | Treat integrations as later isolated adapters |

## 14. Architecture decisions awaiting approval

- Approve the workspace layout with `apps/web` and `packages/network-engine`.
- Approve pnpm workspaces as the package-management convention.
- Approve PostgreSQL full-text search for MVP instead of an external search service.
- Approve local/Web Worker simulations plus trusted server evaluation rather than a required always-on simulator service.
- Approve English-first, version-controlled seed content before investing in a full CMS/editor.
- Confirm that the inspected Supabase `NETLAB` project is the intended project and that its plan/region are acceptable.
