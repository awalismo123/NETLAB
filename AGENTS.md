# NETLAB Agent and Development Rules

## Mission

NETLAB is a public networking education platform. Build accurate learning experiences, not decorative dashboards. Every important topic should move learners from explanation to visual understanding, experiment, laboratory, troubleshooting, and assessment.

## Current implementation boundary

The application foundation, Milestone 3 network engine, Milestone 4 interactive simulator interface, and Milestone 5 first complete learning experience are complete. The engine contract below is implemented in `packages/network-engine`; the learner-facing simulator at `/en/labs/network-simulator/` and guided lab at `/en/labs/two-pc-switch-troubleshooting/` consume that contract through typed commands, events, traces, and snapshots.

React Flow is presentation only. The simulator and lab keep runtime state separate from visual nodes and edges, render the engine's chronological events, and do not add a second protocol implementation. Milestone 6 learner persistence and MVP hardening remain deferred. Do not move protocol behavior into React Flow or treat local lab completion as persistence, trusted evaluation, or a real-network product.

The approved and implemented engine contract is fixed to:

- Two PCs.
- One Ethernet switch.
- Ethernet interfaces and two PC-to-switch links.
- MAC addresses and Ethernet frames.
- MAC learning.
- Broadcast, unknown-unicast, and known-unicast forwarding.
- Static IPv4 configuration, ARP request/reply, and ICMP ping.
- Deterministic virtual execution, event traces, snapshots, reset, stepping, and resource limits.

Milestone 4 now provides:

- A fixed React Flow view of exactly two PCs, one Ethernet switch, and two links.
- Static IPv4/subnet configuration, ping, step, run/continue, pause, reset, and typed feedback.
- Read-only PC ARP-cache and switch MAC-table inspectors.
- Chronological beginner/technical event explanations, accessible static trace, and reduced-motion behavior.

Milestone 5 now provides:

- A prerequisite/objective-led lesson sequence with simple and technical explanations, analogies, static diagrams, a guided engine-backed experiment, practical lab link, troubleshooting instructions, final assessment, completion summary, and next-step navigation.
- A public two-PC/switch troubleshooting scenario with a deliberately wrong PC B IPv4 address, progressive hints, engine-derived failure evidence, repair guidance, reset/retry behavior, and local completion only after the required PC A → PC B ping succeeds.
- Scenario definitions separated from UI presentation in `content/labs/en/` and focused engine/model plus interaction tests.

The engine is separate from the simulator interface, lesson presentation, authentication, persistence, trusted evaluation, and real network emulation. Routers, VLANs, trunking, routing, IPv6, DHCP, DNS, TCP/UDP, NAT, ACLs, OSPF, external tools, and real laboratory infrastructure are deferred.

## Stack and boundaries

- Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, React Flow, Framer Motion, and Supabase are the approved stack.
- Keep the network engine framework-independent. It must not import React, Next.js, Supabase, DOM APIs, wall-clock time, uncontrolled randomness, or network APIs.
- Keep React Flow state as a view model. It must never implement protocol behavior.
- Keep browser simulation separate from future GNS3/Containerlab/Wireshark-style adapters.
- Use reusable components and clear feature boundaries. Avoid catch-all utility modules.

## Security and data

- Never expose Supabase service-role credentials, database passwords, or secrets in client code, Git, logs, screenshots, or errors.
- Do not create or apply Supabase migrations, modify tables/RLS/Auth/Storage, create cloud resources, or deploy without explicit stage approval.
- When persistence is approved, use Supabase RLS for every user-owned table.
- Keep public content, private student data, public lab definitions, hidden evaluator rules, student submissions, and evaluator results separate.
- A student must never be able to write their own score, result status, evaluator version, or hidden checks.
- Validate untrusted input at both client and server boundaries.

## Education and content

- English is the initial locale at `/en/`; the architecture must support Somali at `/so/` later.
- Use stable concept/lab/terminology keys across translations.
- Use Practical Networking's CCNA index as a primary planning reference, but write original explanations and examples.
- Maintain source/reviewer metadata for technical content. Distinguish conceptual simplifications from engine-implemented behavior.
- Do not publish machine-translated technical content without human language and networking review.

## Quality requirements

- Use strict TypeScript; do not use `any` as an escape hatch.
- Do not add fake packet traces, fake progress, or inert buttons.
- Provide loading, empty, error, not-found, unauthorized, unsupported, and retry states where applicable.
- Provide keyboard access, visible focus, semantic markup, reduced-motion behavior, and text alternatives for diagrams/animations.
- Test behavior, not only component presence. Engine behavior must have deterministic unit and scenario tests.
- Keep simulations bounded by topology, payload, command, event, time, and execution limits.

## Git and verification

- Work only on the current session branch. Do not switch, create, rename, or push another branch.
- Review `git status` and `git diff` before commits.
- Keep generated output, credentials, large traces, and datasets out of Git.
- Before reporting completion, run the available lint, typecheck, format, and production build checks and report their actual results.
- Stop at the requested stage. Do not continue into later features without approval.
