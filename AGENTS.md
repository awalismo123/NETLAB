# NETLAB Agent and Development Rules

## Mission

NETLAB is a public networking education platform. Build accurate learning experiences, not decorative dashboards. Every important topic should move learners from explanation to visual understanding, experiment, laboratory, troubleshooting, and assessment.

## Current implementation boundary

The application foundation and Milestone 3 network engine are complete. The engine contract below is approved and implemented in `packages/network-engine`; it is not a placeholder for future work.

The next stage is Milestone 4: an interactive simulator interface that consumes engine commands, events, and snapshots. The interface is not implemented yet. Do not move protocol behavior into React Flow, add a second protocol implementation, or treat the current lesson shell as a simulator.

The approved and implemented engine contract is fixed to:

- Two PCs.
- One Ethernet switch.
- Ethernet interfaces and two PC-to-switch links.
- MAC addresses and Ethernet frames.
- MAC learning.
- Broadcast, unknown-unicast, and known-unicast forwarding.
- Static IPv4 configuration, ARP request/reply, and ICMP ping.
- Deterministic virtual execution, event traces, snapshots, reset, stepping, and resource limits.

The engine is separate from the simulator interface, authentication, persistence, trusted evaluation, and real network emulation. Routers, VLANs, trunking, routing, IPv6, DHCP, DNS, TCP/UDP, NAT, ACLs, OSPF, external tools, and real laboratory infrastructure are deferred.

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
