# NETLAB Product Requirements

**Status:** Approved baseline; Milestones 3, 4, and 5 implemented; learner persistence and complete product MVP remain in later stages
**Date:** 2026-11-28
**Decision gate:** The fixed two-PC/one-switch engine, Milestone 4 interactive simulator interface, and Milestone 5 public learning experience are approved and implemented. Milestone 6 learner persistence and MVP hardening is next. Supabase schema, authentication, persistence, evaluator, and deployment still require their separate approvals.

## 1. Product summary

NETLAB is a public, interactive networking education platform. It should take a learner from absolute beginner to advanced professional through structured explanations, visual models, browser-based simulations, practical laboratories, troubleshooting challenges, and knowledge assessments.

NETLAB is not only an article library. Every important topic must lead the learner through understanding before configuration:

```text
Understand → observe → experiment → configure → troubleshoot → assess → reflect
```

The first working product slice is deliberately narrow: two PCs communicating through one Ethernet switch. The deterministic engine for this slice is implemented and tested in Milestone 3, and the interactive simulator interface is implemented in Milestone 4. The complete learner workflow remains a later stage; the product still does not pretend to be a general network emulator.

## 2. Decisions incorporated from review

The revised plan now commits to the following:

- **MVP engine — approved and implemented:** exactly two PCs, one Ethernet switch, Ethernet interfaces, MAC addresses, Ethernet frames, MAC learning, broadcast/unicast forwarding, static IPv4 configuration, ARP request/reply, ICMP ping, deterministic events, snapshots, reset/step/run, and execution limits.
- **Milestone 4 interface — implemented:** expose the existing engine through a fixed topology view, controls, event timeline, accessible trace, and MAC/ARP inspectors. The interface consumes engine facts and does not implement protocol behavior.
- **Explicitly deferred from MVP:** routers, VLAN configuration, trunking, static routing, IPv6, DHCP, DNS, TCP/UDP, NAT, ACLs, OSPF, wireless, and all advanced protocol modules.
- **First laboratory — implemented in Milestone 5:** two computers communicating through a switch, including observable ARP and frame-forwarding behavior and a deliberate IPv4 fault to troubleshoot in the browser.
- **Learning architecture — implemented for the first concept:** the lesson follows the full educational experience contract defined in Section 4, with local assessment and completion feedback.
- **Persistence boundary:** Milestone 5 completion is a local educational result; trusted evaluator, authentication, saved progress, and official scoring remain Milestone 6 work.
- **Language:** English (`en`) is the initial curriculum language. The content model is locale-aware from the beginning and can add Somali (`so`) without duplicating networking rules.
- **External tooling:** browser simulation and real network emulation are separate products. GNS3, Containerlab, Packet Tracer, Wireshark, and similar infrastructure are future adapters only.
- **Curriculum quality:** the curriculum will cover beginner through advanced networking, including CCNA-level material and professional ISP/telecommunications topics. Practical Networking's CCNA index is a primary planning reference: <https://www.practicalnetworking.net/index/ccna/>.
- **Originality and accuracy:** NETLAB will create original explanations and examples. References inform content but are not copied. Technical claims require source review and, where simulated, engine tests.

## 3. Product goals

### Goals

- Make networking approachable without hiding the mechanics that matter.
- Make every important concept observable, testable, or troubleshootable.
- Establish a reliable progression from beginner fundamentals to CCNA-level, enterprise, ISP, fiber, FTTH, GPON, and automation topics.
- Show the causal sequence of frames, ARP messages, and ICMP packets rather than presenting opaque success/failure messages.
- Give learners a safe place to make mistakes, reset a scenario, and troubleshoot with evidence.
- Keep the simulation engine deterministic, versioned, independently testable, and separate from the UI.
- Support public visitors, registered students, educators/content authors, and administrators.
- Keep the first release deployable on a low-cost/free-tier setup and compatible with Vercel.

### Non-goals for the MVP

- Replacing GNS3, EVE-NG, Containerlab, Packet Tracer, or Wireshark.
- Emulating routers, routing protocols, VLANs, trunking, or arbitrary vendor CLIs.
- Connecting a browser simulation to a real network interface or production network.
- Implementing the entire long-term curriculum before validating the first learning loop.
- Billing, subscriptions, or premium entitlements.
- Community forums, real-time multiplayer, or social ranking.
- Claiming protocol behavior that has not been implemented and tested.

## 4. Educational experience architecture

### 4.1 Concept experience contract

Every important topic must provide the following sequence. A topic is not considered complete merely because it has a written page or a working button.

1. **Simple conceptual explanation** — plain language, prerequisites, and the learner's reason to care.
2. **Technical explanation** — precise terminology, fields, state, assumptions, and limitations.
3. **Real-world analogy** — a clearly labeled analogy that aids intuition without replacing the technical model.
4. **Visual diagram** — an inspectable diagram with labels and an accessible text description.
5. **Animated step-by-step demonstration** — a paced causal sequence that can be paused, replayed, and reduced to a static/event view.
6. **Interactive experiment** — a safe sandbox where the learner changes one or more inputs and observes the result.
7. **Practical laboratory** — a goal-oriented task requiring configuration or prediction.
8. **Troubleshooting challenge** — a deliberately broken or ambiguous state where the learner uses evidence to find the cause.
9. **Knowledge assessment** — questions or a prediction task that checks understanding, not just button completion.

The learner should encounter these in progressive disclosure. Configuration controls should not be presented as the first explanation of a new topic.

### 4.2 Content block roles

The content system uses typed blocks rather than arbitrary HTML. A lesson can contain these roles:

```text
orientation
simple_explanation
technical_explanation
analogy
visual_diagram
animated_demonstration
interactive_experiment
practical_lab
troubleshooting_challenge
knowledge_assessment
reflection_and_next_step
```

A block has a stable ID, a teaching role, a locale, a schema version, and validated data. The same domain concept can be rendered in English or a future language without changing the engine's packet rules.

### 4.3 MVP learning sequence

The first concept/lab unit should teach communication through a switch:

1. Explain what a local network and Ethernet interface are.
2. Introduce MAC addresses and the switch's learning table.
3. Show the difference between broadcast and unicast forwarding.
4. Explain why IPv4 needs ARP to discover a local destination's MAC address.
5. Demonstrate an ARP request/reply and ICMP ping step by step.
6. Let the learner change valid IPv4 configuration or reset the fixed two-PC topology.
7. Break one configuration and ask the learner to diagnose it.
8. Assess whether the learner can predict which ports receive each frame.

## 5. Users and roles

| Role | Needs | MVP permissions |
| --- | --- | --- |
| Visitor | Browse, understand, and try public learning experiences before signing up | Read published content and run public browser simulations; no private persistence |
| Student | Learn, run labs, save work, and resume progress | Own profile, progress, submissions/results, and saved two-PC topologies; read published content |
| Educator/content author | Prepare accurate lessons and labs | Planned authoring workflow; permissions gated and auditable |
| Administrator | Manage publication, roles, and operational safety | Server-only/admin operations; no client-side role escalation |
| Future premium user | Access optional advanced packs or hosted features | Deferred; must not change MVP security boundaries |

An account is not required to read published content or try a public experiment. An account is required to save progress, save work, and submit an authenticated laboratory.

## 6. Curriculum architecture and quality

### 6.1 Curriculum progression

The complete curriculum is staged, but only the first stage is implemented initially:

1. **Beginner foundations:** network vocabulary, endpoints, interfaces, packets versus frames, LANs, and addressing intuition.
2. **LAN and IPv4 core:** Ethernet, MAC addresses, switching, ARP, IPv4 addressing, subnetting, and ICMP.
3. **CCNA-level infrastructure:** VLANs, trunking, inter-VLAN routing, static routes, dynamic routing, OSPF, DHCP, DNS, NAT, ACLs, wireless, and network security.
4. **Professional enterprise networking:** redundancy, design, operations, monitoring, troubleshooting methodology, and change safety.
5. **ISP and telecommunications:** provider architecture, fiber optics, FTTH, PON, GPON, OLT, ONT, optical budgets, access networks, and service delivery.
6. **Automation and advanced practice:** Python, APIs, configuration management, telemetry, packet analysis, and advanced troubleshooting.

Each phase must add real domain behavior and practical experiences rather than only expanding terminology.

### 6.2 Reference and accuracy process

Practical Networking's CCNA index is one of the primary curriculum references. It is a reference, not a source to copy. Each technical lesson should maintain a small source ledger containing:

- Reference URL/title and the topic it supports.
- Date reviewed and reviewer.
- Any relevant RFC, IEEE concept, standards document, or vendor-neutral reference.
- Which claims are conceptual simplifications.
- Which claims are implemented by the NETLAB engine and backed by tests.

The content workflow is:

1. Define learner objectives and prerequisites.
2. Compare the topic against the primary reference and authoritative technical sources.
3. Write original explanations, diagrams, examples, and questions.
4. Have a technically qualified reviewer check terminology and edge cases.
5. Add or update engine scenarios when the topic is simulated.
6. Review the complete learner experience, including failure states and assessment.
7. Record the content and engine versions before publication.

NETLAB must not present a simplified animation as a standards-complete implementation.

### 6.3 Multilingual content architecture

- English uses locale `en` and is the initial publication language.
- Somali is planned as locale `so`; the schema should accept BCP-47 locale tags without making English assumptions part of the domain model.
- Lessons, paths, labs, and user-visible blocks use stable logical keys shared by translations. Translated prose is a separate localized content record, not a fork of the protocol rules.
- Technical terms have stable glossary IDs. The glossary records the canonical term, definition, approved translations, and usage notes. Protocol names such as Ethernet, ARP, MAC, IPv4, and ICMP are kept consistent through the glossary; localized explanatory text may surround them.
- The first implementation should keep the glossary version-controlled with the content schema rather than introduce a database CMS table prematurely.
- Locale-aware routes should be designed from day one, for example `/en/...` and later `/so/...`, with an explicit English fallback only when a translation is unavailable.
- Machine translation may help draft a translation but must not publish technical content without human linguistic and networking review.

## 7. Functional requirements

Priority meanings: **P0** is required for the first usable MVP, **P1** follows the first release, and **P2** is a later expansion.

### Public content and education

| ID | Priority | Requirement | Acceptance signal |
| --- | --- | --- | --- |
| PRD-01 | P0 | Visitors can view a landing page explaining NETLAB and the learning loop. | A first-time visitor understands the next learning action without signing in. |
| PRD-02 | P0 | Visitors can browse a published English learning path and its ordered lessons. | Draft/archived content never appears in public navigation. |
| PRD-03 | P0 | The first concept unit provides all nine experience roles in Section 4.1. | The learner can progress from explanation to assessment without being forced to configure first. |
| PRD-04 | P0 | Published content has stable locale-aware URLs, prerequisites, objectives, navigation, and accessible loading/error states. | `/en/...` content can later have an `/so/...` counterpart without changing the concept identity. |
| PRD-05 | P1 | Visitors can search published lessons, labs, and paths. | Results are relevant, locale-scoped, paginated, and have useful empty states. |
| PRD-06 | P1 | Authorized authors/admins can draft, preview, publish, unpublish, and revise localized content. | Publication validates blocks, links, references, locale, and hidden-lab boundaries. |

### MVP browser simulator

| ID | Priority | Requirement | Acceptance signal | Current status |
| --- | --- | --- | --- | --- |
| PRD-07 | P0 | The learner opens a fixed topology containing exactly two PCs, one Ethernet switch, one Ethernet interface per connection, and links from each PC to the switch. | The MVP cannot add a router, second switch, VLAN, trunk, or arbitrary device type. | Engine validation and Milestone 4 learner-facing interface implemented |
| PRD-08 | P0 | The engine models MAC addresses, Ethernet frames, MAC address learning, broadcast forwarding, and known/unknown unicast forwarding. | The event trace shows the switch's learning and egress decisions. | Implemented and covered by unit/scenario tests |
| PRD-09 | P0 | The engine models static IPv4 configuration, ARP request/reply, and ICMP ping between the two PCs. | A successful ping includes ARP and frame delivery; no direct scripted success path exists. | Implemented and covered by first/second-ping tests |
| PRD-10 | P0 | The UI can play, pause, step, reset, and inspect simulation events and switch state. | Controls change real simulation state or explain why an action is unavailable. | Implemented in Milestone 4; covered by focused interaction tests |
| PRD-11 | P0 | The first lab demonstrates the two PCs communicating through the switch and includes a deliberate configuration fault. | The learner fixes the fault using observable evidence and receives engine-derived local completion feedback. | Implemented in Milestone 5; trusted evaluation remains deferred |
| PRD-12 | P1 | Learners can construct larger or more varied topologies after the fixed MVP proves stable. | Topology-builder capability is added only with new engine rules, limits, and tests. | Deferred |

The engine implementation is complete for PRD-07 through PRD-09, the Milestone 4 interface implements PRD-10 over that engine, and Milestone 5 implements the public browser-only PRD-11 learning loop. Trusted evaluation, persistence, and PRD-12 topology expansion remain later capabilities.

Routers, VLAN configuration, trunking, static routing, IPv6, DHCP, DNS, TCP/UDP, NAT, ACLs, OSPF, and advanced protocols are not MVP capabilities and must not appear as implemented controls.

### Accounts and learner persistence

| ID | Priority | Requirement | Acceptance signal |
| --- | --- | --- | --- |
| PRD-13 | P0 | A learner can sign up, sign in, sign out, and recover access using the approved auth flow. | Auth errors are actionable and privileged keys never reach the browser. |
| PRD-14 | P0 | An authenticated learner can mark lesson progress and resume. | Progress is private and survives a new session. |
| PRD-15 | P0 | An authenticated learner can save, rename, load, and delete a bounded two-PC/switch workspace. | Saved JSON is owner-scoped, validated, and versioned. |
| PRD-16 | P0 | A learner can submit the first lab and receive deterministic feedback. | The trusted evaluator replays a valid submission against known versions. |
| PRD-17 | P1 | The platform awards defined achievements. | Awards are server-side and idempotent; no achievement table is needed for the first simulator slice. |
| PRD-18 | P1 | Learners can share a saved topology explicitly. | Private is the default and sharing is reversible. |

### Administration and safety

| ID | Priority | Requirement | Acceptance signal |
| --- | --- | --- | --- |
| PRD-19 | P0 | Admin access is distinct from a student account. | Role changes are server-controlled; the first content release may use reviewed seed content rather than an admin editor. |
| PRD-20 | P0 | Database changes use reviewed migrations. | No production schema is edited ad hoc from the browser. |
| PRD-21 | P0 | The product has user-facing errors, safe structured logs, and a way to identify failed evaluations. | Failures are diagnosable without exposing secrets or private learner data. |
| PRD-22 | P1 | Admins can inspect content status and basic operational health. | Health data does not expose credentials, hidden rules, or private submissions. |

## 8. Primary user journeys

### Visitor to first concept

1. Visitor opens the home page.
2. Visitor chooses the English beginner path.
3. Visitor reads the simple explanation and real-world analogy.
4. Visitor inspects the diagram and runs the animated two-PC demonstration.
5. Visitor changes an experiment input and observes the resulting event trace.
6. Visitor is invited to sign in when saving progress or starting the lab is useful.

### Student completes the first lab

1. Student signs in and opens the lesson-linked two-PC/switch lab.
2. The app loads the public scenario and the pinned engine version.
3. Student observes the initial communication and inspects ARP/MAC/frame events.
4. Student repairs the deliberately broken IPv4 configuration.
5. Student runs the bounded simulation and submits the canonical workspace.
6. A trusted evaluator validates the submission, replays it, and stores a result separately from the submission.
7. The student sees evidence-based feedback and can retry or reset.

### Student saves work

1. Student selects Save and supplies a bounded name.
2. The client validates the fixed topology snapshot.
3. The server repeats validation and persists it through an RLS-protected path.
4. The student can later load or delete only their own workspace.

## 9. Information architecture and route intent

Locale-aware content routes should be planned from the first implementation:

```text
/                              Public landing page
/[locale]/paths                 Published learning paths
/[locale]/paths/[pathSlug]     Path overview and ordered lessons
/[locale]/lessons/[lessonSlug] Lesson reader and experience blocks
/[locale]/labs/[labSlug]       Browser lab workspace and results
/search                        Published-content search (P1)
/login                         Auth entry
/account                       Private profile/settings
/progress                      Private learning progress
/topologies                    Private saved workspaces
/admin                         Admin/content operations (P1)
```

The initial supported locale is `en`. A later `so` route uses the same concept keys, engine behavior, and assessment intent. Every route needs explicit loading, empty, not-found, authorization, and dependency-error states.

## 10. Non-functional requirements

### Correctness and trust

- The engine is the source of truth for simulated outcomes.
- Every supported MVP behavior has unit and scenario tests.
- Unsupported router/VLAN/trunk/advanced behavior is omitted or explicitly labeled, never silently approximated.
- Lab scoring is deterministic for the same input, scenario, and engine/evaluator versions.

### Security and privacy

- Supabase RLS protects every user-owned table.
- The publishable/anon key is usable in the browser only with correct RLS; the service-role key is server-only.
- Hidden evaluation rules never enter public lesson payloads, browser bundles, search results, or client-readable tables.
- Student submissions and evaluator results have separate write permissions.
- Inputs from content, users, and topology JSON are validated at every boundary.

### Accessibility and usability

- Keyboard navigation, visible focus, semantic structure, reduced-motion behavior, and adequate contrast are required.
- Diagrams and animations have text alternatives and a step/event list.
- Color is not the only signal for protocol state or correctness.
- Learners can complete the concept explanation and assessment without using a pointer.

### Performance and resilience

- Published content is cacheable; private pages are not accidentally cached.
- MVP simulation runs are bounded by fixed topology, event count, payload size, and execution time.
- A Web Worker may improve responsiveness but is not a second protocol implementation.
- The app preserves or exports local work when a worker or backend dependency is unavailable.

### Compatibility

- Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, React Flow (`@xyflow/react`), Framer Motion, and Supabase are the planned baseline.
- The application remains deployable to Vercel without an always-on simulator server.
- English is initial; locale-aware content and glossary contracts support future Somali translations.

## 11. Milestone 3 engine status and product MVP acceptance

### 11.1 Milestone 3 engine acceptance — complete

The deterministic engine milestone is complete because all of the following are true:

- The framework-independent `packages/network-engine` package validates exactly two PCs, one two-port switch, two PC-to-switch links, interfaces, MACs, IPv4 addresses, and subnet masks.
- The engine calculates Ethernet frames, source-MAC learning, broadcast/unknown/known-unicast forwarding, ARP request/reply/cache behavior, static IPv4 local/remote decisions, and ICMP echo request/reply.
- A fresh first ping uses actual ARP and switch rules; a second ping reuses the ARP cache rather than using a scripted success path.
- Wrong-network, no-gateway, malformed-frame, duplicate-address, down-interface, missing-link, invalid-command, and resource-limit paths are bounded and explainable.
- The engine provides deterministic virtual time, stable event ordering/IDs, read-only snapshots, `step`, `run`, `reset`, typed results/errors, and execution limits.
- The engine rejects routers, gateways, routes, VLANs, trunks, extra devices, extra links, and unknown topology fields.
- Four engine Vitest files and twenty-two tests cover the implemented value, switch, protocol, runtime, failure, ordering, limit, immutability, and cloned-error behavior.

Milestone 3 did not include the simulator interface, React Flow controls, Web Worker adapter, persistence, authentication, Supabase, evaluator, or deployment. The simulator interface is delivered separately in Milestone 4.

### 11.2 Milestone 4 simulator interface acceptance — complete

- The interface exposes exactly two PCs, one Ethernet switch, and two visible links through the existing engine.
- Static IPv4/subnet configuration, ping, step, run/continue, pause, and reset call the engine rather than a second protocol path.
- The timeline preserves engine event order and presents only engine-derived frame, ARP, MAC, IPv4, ICMP, completion, failure, and limit facts.
- PC ARP caches and the switch MAC table are read-only snapshot views.
- Keyboard selection, reduced-motion behavior, and an accessible static event trace are implemented and covered by focused interaction tests.
- No router, VLAN, trunk, route, persistence, evaluator, authentication, Supabase change, or real network behavior was added.

### 11.3 Milestone 5 first complete learning experience acceptance — complete

- The public English lesson includes prerequisites, objectives, simple and technical explanations, analogy, inspectable diagrams with text captions, a paced engine-backed experiment, a practical lab, a troubleshooting challenge, a final assessment, a completion summary, and previous/next navigation.
- The lesson explains the concept before presenting configuration controls and links directly to the existing simulator and guided lab.
- The public lab starts with exactly two PCs and one switch, a deliberate PC B IPv4 fault, correct physical links, progressive hints, engine-derived failure evidence, repair controls, reset/retry, and local completion feedback.
- Completion requires the expected IPv4 state and a successful PC A → PC B ICMP result from the actual engine snapshot and chronological trace.
- The scenario definition is separate from UI presentation, and no router, VLAN, trunk, routing, persistence, authentication, Supabase change, trusted evaluator, or real network behavior was added.
- Focused scenario and interaction tests cover the faulty start, failure, repair, required-direction success, reset, hint progression, and completion gating.

### 11.4 Remaining product MVP acceptance — not yet complete

The product MVP is complete only when the following later-stage criteria are also true:

- A published learning path contains the complete concept unit with approved content metadata and review records.
- No router, VLAN, trunk, static-routing, or advanced-protocol capability is presented as implemented.
- Authenticated learners can track progress, save bounded two-PC workspaces, submit a lab, and read the resulting evaluation.
- Public content, private student data, public lab definitions, hidden evaluation rules, submissions, and results have separate access boundaries.
- RLS, hidden-rule leakage, engine determinism, execution limits, and critical end-to-end flows are tested.
- Content has English locale metadata, stable concept keys, technical terminology identifiers, and an accuracy/source review record.
- No real network emulator or external lab infrastructure is deployed for the MVP.
- The repository includes `.env.example`, reviewed migration files when implementation is approved, deployment instructions, and no secrets.

## 12. Success measures after launch

Only collect these after privacy and telemetry decisions are approved:

- Visitor-to-first-concept start rate.
- Completion rate for the complete concept experience.
- Percentage of learners who run the experiment and first lab.
- Lab troubleshooting success rate and median recovery time.
- Accuracy/helpfulness feedback on explanations and assessments.
- Repeat sessions and return-to-progress rate.
- Simulation error rate and median event/render latency.
- Accessibility defects and support issues.

## 13. Remaining decisions requiring approval

1. **Authentication:** Recommended default is email/password with recovery; decide whether OAuth is required at launch.
2. **Content authoring:** Recommended default is version-controlled English seed content before a broad CMS.
3. **Admin role assignment:** Recommended default is manual, server-controlled assignment.
4. **Locale URLs:** Recommended default is `/en/...` from day one, with `/so/...` added later.
5. **Translation workflow:** Approve human technical/language review for Somali and the version-controlled glossary approach.
6. **Content license and attribution policy:** Required before publishing original or adapted examples.
7. **Telemetry:** Decide whether privacy-preserving product analytics are allowed.
8. **Supabase project/plan:** Confirm use of the inspected `NETLAB` project in `eu-west-2` and its quota budget.
9. **Repository workflow:** Confirm the proposed pnpm workspace and package boundaries before scaffolding.
10. **First lab fault:** Choose the first deliberate fault, with incorrect IPv4 configuration recommended over an invented switch failure.
