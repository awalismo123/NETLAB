# NETLAB Product Requirements

**Status:** Draft for approval
**Date:** 2026-11-28
**Decision gate:** No product implementation should begin until the MVP scope and the approval items in this document are accepted.

## 1. Product summary

NETLAB is a public, interactive networking education platform. It should take a learner from absolute beginner to advanced professional through structured explanations, visual models, deterministic browser simulations, practical labs, and troubleshooting challenges.

The product is not just a library of articles. Each important concept should have a corresponding way to see, manipulate, test, or troubleshoot the concept. The learning loop is:

1. Explain a concept in plain language.
2. Show the concept with an animated or inspectable visual.
3. Let the learner interact with a small, truthful simulation.
4. Ask the learner to configure, predict, or repair something.
5. Record evidence of progress and point to the next concept.

The initial release is an educational product, not a general-purpose network emulator. It will deliberately support a small, well-tested protocol slice before expanding coverage.

## 2. Product goals

### Goals

- Make networking approachable without hiding the mechanics that matter.
- Give every core lesson a practical or visual learning experience.
- Make packet and event flow inspectable instead of presenting opaque success/failure messages.
- Provide a safe place to make mistakes, reset a scenario, and troubleshoot.
- Give learners a clear progression from fundamentals to professional topics.
- Support public visitors, registered students, educators/content authors, and administrators.
- Keep the simulation engine deterministic, versioned, independently testable, and separate from the UI.
- Use Supabase for authentication, durable user data, content data, storage, and row-level security without exposing privileged credentials.
- Keep the first release deployable on a low-cost/free-tier setup and compatible with Vercel.

### Non-goals for the MVP

- Replacing GNS3, EVE-NG, Containerlab, Packet Tracer, or Wireshark.
- Emulating arbitrary operating systems, vendor CLIs, or the public Internet.
- Supporting live production-network access.
- Billing, subscriptions, or premium entitlements. The data model should leave room for them later, but no payment provider is required now.
- A community forum, real-time multiplayer, or social ranking system.
- Implementing every protocol named in the long-term vision before launch.
- Claiming protocol behavior that has not been implemented and covered by tests.

## 3. Users and roles

| Role | Needs | MVP permissions |
| --- | --- | --- |
| Visitor | Browse, search, and understand the curriculum before signing up | Read published content and run public demos; no private persistence |
| Student | Learn, run labs, save work, and resume progress | Own profile, progress, attempts, and saved topologies; read published content |
| Educator/content author | Prepare accurate lessons and labs | Planned authoring workflow; permissions are gated and auditable |
| Administrator | Publish content, manage users/roles, review health and audit events | Server-only/admin operations; no client-side role escalation |
| Future premium user | Access optional advanced packs or hosted features | Deferred; must not alter MVP security boundaries |

The public web should not require an account for reading published lessons or trying an explicitly public simulation. An account is required to save progress, submit authenticated attempts, and save topologies.

## 4. Learning and content model

### Curriculum hierarchy

```text
Learning path
  └── ordered lesson
        ├── explanation blocks
        ├── diagram/animation blocks
        ├── interactive simulation block
        ├── knowledge checks
        └── linked practical lab
```

A learning path has a level and a sequence. A lesson has a stable slug and a publishable status. Content blocks are typed rather than arbitrary HTML so the application can validate, render, search, and migrate them safely.

The long-term curriculum should be staged approximately as follows:

1. Networking fundamentals and terminology.
2. OSI and TCP/IP models.
3. Ethernet, frames, and MAC addressing.
4. IPv4, IPv6, and subnetting.
5. ARP and Neighbor Discovery.
6. Switching, VLANs, and trunking.
7. Routing, static routes, and OSPF.
8. DHCP, DNS, TCP, and UDP.
9. NAT, ACLs, and network security.
10. Wireless and enterprise networking.
11. ISP networking, fiber, FTTH, GPON, OLT, and ONT.
12. Automation with Python and advanced troubleshooting.

The MVP should publish only a coherent, deep vertical slice rather than shallow pages for every topic.

### Content quality requirements

Every published lesson must have:

- A stated learner prerequisite and measurable learning objectives.
- A short explanation, an accurate visual or simulation, and a hands-on action where applicable.
- Correct terminology, examples, and limitations.
- A reset path for interactive work.
- A link to the next lesson or prerequisite.
- An owner/reviewer and a content version.
- An accessible text alternative for diagrams and animations.

Lessons must distinguish conceptual simplifications from behavior implemented by the engine. A diagram that is illustrative must not be presented as packet-accurate simulation output.

## 5. Functional requirements

Priority meanings: **P0** is required for MVP, **P1** is important after the first usable release, and **P2** is a later expansion.

### Public discovery and content

| ID | Priority | Requirement | Acceptance signal |
| --- | --- | --- | --- |
| PRD-01 | P0 | Visitors can view a landing page explaining NETLAB and its learning approach. | A first-time visitor understands what to do next without signing in. |
| PRD-02 | P0 | Visitors can browse published learning paths and lessons by level and topic. | Draft or archived content is never shown as published content. |
| PRD-03 | P0 | A lesson can render text, code/configuration, diagrams, and an interactive block. | A lesson remains useful if a simulation fails to load. |
| PRD-04 | P0 | Published content has stable URLs, metadata, navigation, and accessible loading/error states. | Refreshing or sharing a lesson URL returns the same published lesson. |
| PRD-05 | P1 | Visitors can search published lessons, labs, and paths. | Results are relevant, scoped to published content, and have useful empty states. |
| PRD-06 | P1 | Educators/admins can draft, preview, publish, unpublish, and revise content. | Publishing is auditable and never exposes hidden lab answers. |

### Interactive learning and simulations

| ID | Priority | Requirement | Acceptance signal |
| --- | --- | --- | --- |
| PRD-07 | P0 | The learner can create or open a bounded topology containing hosts, a switch, links, and IPv4 configuration. | Invalid topology operations are rejected with a reason. |
| PRD-08 | P0 | The engine can calculate an end-to-end IPv4 ping path using Ethernet, MAC learning, ARP, routing where applicable, and ICMP echo behavior. | The event trace shows the actual request/reply sequence; it is not a scripted animation. |
| PRD-09 | P0 | The UI can play, pause, step, reset, and inspect simulation events. | The controls change simulation state or clearly report why an action is unavailable. |
| PRD-10 | P0 | The learner can intentionally break a configuration and troubleshoot it using evidence. | At least one MVP lab has a real failed state and a verifiable fix. |
| PRD-11 | P1 | The learner can inspect frames, packets, device state, ARP tables, MAC tables, and route tables where supported. | Inspectors reflect engine state at a selected event, not made-up values. |
| PRD-12 | P2 | The platform supports advanced protocol modules and integrations with external tools. | Each protocol/integration has its own capability and accuracy contract. |

### Accounts, persistence, and progress

| ID | Priority | Requirement | Acceptance signal |
| --- | --- | --- | --- |
| PRD-13 | P0 | A learner can sign up, sign in, sign out, and recover access using the selected auth flow. | Auth errors are actionable and no privileged key reaches the browser. |
| PRD-14 | P0 | An authenticated learner can mark lesson progress and resume a lesson. | Progress is private to the learner and survives a new session. |
| PRD-15 | P0 | An authenticated learner can save, rename, load, and delete a topology. | Saved data is owner-scoped by RLS and has bounded, versioned JSON. |
| PRD-16 | P0 | A learner can submit a lab attempt and receive deterministic feedback. | The authoritative evaluator replays a valid submission against a known engine version. |
| PRD-17 | P1 | The platform awards achievements for defined learning milestones. | Achievements are idempotent and cannot be self-awarded by a client. |
| PRD-18 | P1 | Learners can optionally share a saved topology through an explicit visibility setting. | Private is the default and changing visibility is intentional and reversible. |

### Administration and operational safety

| ID | Priority | Requirement | Acceptance signal |
| --- | --- | --- | --- |
| PRD-19 | P0 | Admin access is distinct from a normal student account. | Role changes are server-controlled and audited. |
| PRD-20 | P0 | Database changes are applied through reviewed migrations. | No production schema is edited ad hoc from the browser. |
| PRD-21 | P0 | The product has a user-facing error path, structured server logs, and a way to identify failed lab evaluations. | A failure is diagnosable without exposing secrets or learner data. |
| PRD-22 | P1 | Admins can inspect content status and basic operational health. | Health information does not expose credentials or private submissions. |

## 6. Primary user journeys

### Visitor to first lesson

1. Visitor lands on the home page.
2. Visitor chooses a beginner path or searches a topic.
3. Visitor opens a published lesson and reads the objectives.
4. Visitor runs a public interactive demo or follows a diagram.
5. Visitor is invited to create an account only when persistence is useful.

### Student completes a lab

1. Student signs in and opens a lesson-linked lab.
2. The app loads the public scenario definition and the correct engine version.
3. Student inspects the topology, changes configuration, and runs the bounded simulation.
4. The UI displays events and evidence, not just a score.
5. Student submits a topology/configuration snapshot.
6. A trusted evaluator validates the input, replays it, and stores a result.
7. The student sees feedback and can retry or reset.

### Student saves work

1. Student selects Save and supplies a name.
2. The client validates the topology shape and size before sending it.
3. The server persists a versioned snapshot through an RLS-protected path.
4. The student can load or delete only their own saved topology.

### Admin publishes a lesson

1. An authorized admin edits or imports a draft.
2. Validation checks required metadata, block schemas, links, and hidden lab data boundaries.
3. A preview is rendered using the same components as production.
4. The admin publishes a new version.
5. The publication and actor are recorded in an audit event.

## 7. Information architecture and route intent

The exact visual design is an approval item, but the initial route map should be:

```text
/                         Public landing page
/paths                    Published learning paths
/paths/[pathSlug]         Path overview and ordered lessons
/lessons/[lessonSlug]     Lesson reader and interactive blocks
/labs/[labSlug]           Lab setup, workspace, and results
/search                   Published-content search
/login                    Auth entry
/account                  Private profile and settings
/progress                 Private learning progress
/topologies               Private saved topologies
/topologies/[id]          Private topology editor/viewer
/admin                    Admin-only content and operations area
```

Routes must have explicit loading, empty, not-found, and authorization states. A link should not exist until the route has a defined behavior.

## 8. Non-functional requirements

### Correctness and trust

- The engine is the source of truth for simulated outcomes.
- Every supported behavior has unit tests and at least one scenario-level test.
- Unsupported behavior is visible as unsupported; it is never silently approximated.
- Lab scoring is deterministic for the same input, scenario, and engine/evaluator versions.

### Security and privacy

- Supabase Row Level Security protects every user-owned table.
- The anon/publishable key may be used in the browser only with correct RLS; the service-role key is server-only.
- Private user data is never included in public static payloads or logs.
- Inputs from content, users, and topology JSON are validated at boundaries.
- Admin actions are authenticated, authorized, and auditable.

### Accessibility and usability

- Keyboard navigation, visible focus, semantic structure, and reduced-motion behavior are required.
- Interactive diagrams have text summaries and non-pointer alternatives.
- Color is not the only signal for protocol state or correctness.
- The core lesson and lab flows work on a small screen, even if topology editing is more comfortable on desktop.

### Performance and resilience

- Published content should be cacheable; private pages must not leak personalized responses through caching.
- Simulation runs are bounded by event count, payload size, topology size, and execution time.
- Large simulations should move to a Web Worker or server evaluation boundary without changing domain behavior.
- The app must provide a useful fallback when Realtime, storage, or a simulation worker is unavailable.

### Compatibility

- Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, React Flow (`@xyflow/react`), Framer Motion, and Supabase are the planned baseline.
- The application must remain deployable to Vercel without requiring a long-running server.
- English is the initial content language. The content model should not make future localization impossible.

## 9. MVP boundary and acceptance summary

The MVP is complete only when it delivers a coherent, public vertical slice containing:

- A public landing page, at least one published learning path, and a small set of accurate lessons.
- A documented lesson experience with text, visual explanation, and an interactive simulation.
- A deterministic engine slice covering hosts, Ethernet switching, ARP, IPv4, and ICMP echo behavior, with event inspection.
- At least one troubleshooting lab with a real broken configuration, reset, bounded execution, and authoritative evaluation.
- Email/password or another approved auth flow, private progress, private saved topologies, and lab attempts.
- RLS tests proving anonymous, student, and admin access boundaries.
- Automated engine, application, and end-to-end tests for the critical paths.
- Accessible loading/error/empty states and no decorative controls.
- An `.env.example`, reviewed Supabase migrations, deployment instructions, and no secrets in the repository.

The detailed phase exit criteria are in [`ROADMAP.md`](./ROADMAP.md).

## 10. Success measures after launch

These should be measured only after privacy and consent decisions are approved:

- Percentage of visitors who start a lesson.
- Lesson completion rate by path and prerequisite.
- Percentage of learners who run an interactive example.
- Lab start-to-submit and submit-to-pass rates.
- Median time to recover from a deliberately broken lab.
- Repeat learning sessions and return-to-progress rate.
- Simulation error rate and median event/render latency.
- Accessibility defects and support issues by flow.

These metrics are diagnostic, not a replacement for qualitative learner feedback or content review.

## 11. Decisions requiring approval

The following decisions block implementation or materially change the architecture:

1. **MVP curriculum slice:** Recommended default is fundamentals through Ethernet/ARP/IPv4/ICMP plus one switching/troubleshooting lab. Approve or select a different slice.
2. **Authentication:** Recommended default is email/password with recovery first; decide whether OAuth providers are required at launch.
3. **Content authoring:** Decide whether MVP content is managed from version-controlled files, a minimal admin editor, or both. Recommended default is version-controlled seed content plus a narrow publish workflow later.
4. **Admin role assignment:** Recommended default is manual, server-controlled assignment; no self-service role changes.
5. **Topology sharing:** Recommended default is private-only in the first usable slice; public sharing is P1.
6. **Language and licensing:** Approve English-first content and choose the content/code license and attribution policy.
7. **Telemetry:** Decide whether privacy-preserving product analytics are allowed. No analytics dependency should be added without approval.
8. **Supabase plan and region:** The inspected NETLAB project is in `eu-west-2`; approve its use and confirm the intended plan/quota budget before storing user data.
9. **Repository workflow:** Approve the proposed workspace layout and package manager before scaffolding.
10. **Accuracy bar:** Approve the protocol capability matrix in [`NETWORK_ENGINE.md`](./NETWORK_ENGINE.md) as the MVP contract.
