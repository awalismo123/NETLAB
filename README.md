# NETLAB

NETLAB is a public interactive networking education platform. The project is being built in small, verified stages so that every simulated behavior is accurate and every learning experience is understandable before configuration is expected.

## Current stage

**Milestones 3, 4, and 5 are complete:** the deterministic two-PC/switch engine, interactive simulator, first complete lesson, and guided troubleshooting lab are implemented. **Milestone 6 is next:** learner persistence and MVP hardening.

- Next.js App Router with TypeScript strict mode
- Tailwind CSS and shadcn/ui-compatible component conventions
- React Flow fixed topology presentation for the simulator
- English locale route at `/en/`
- Responsive public application shell and landing page
- First complete educational lesson at `/en/lessons/how-do-two-computers-communicate/`
- Guided troubleshooting lab at `/en/labs/two-pc-switch-troubleshooting/`
- Framework-independent deterministic engine in `packages/network-engine`
- Engine-backed simulator controls, event timeline, ARP/MAC inspectors, and accessible static trace
- Progressive lab hints, actual engine failure/success evidence, reset/retry, and local completion state
- Automated engine, lesson-scenario, simulator, and troubleshooting interaction tests
- Placeholder routes for courses and learning paths; the labs route links to both the experiment and guided lab
- Accessible loading, error, empty, validation, keyboard, reduced-motion, hint, and completion states

The simulator is presentation-only and does not duplicate protocol behavior. Authentication, Supabase schema/migrations, persistence, course management, trusted evaluator, scoring, and real network emulation remain intentionally deferred. Routers, VLANs, trunks, routing, IPv6, DHCP, DNS, TCP/UDP, and other deferred capabilities remain out of scope.

The first complete concept/troubleshooting experience is implemented as a public browser-only learning loop. Hidden evaluation, persistence, authentication, learner accounts, and official scoring remain deferred to Milestone 6 and later approved stages.

## Prerequisites

- Node.js 22 or newer
- Corepack-enabled pnpm 12

## Install and run locally

```bash
corepack enable
corepack pnpm install
corepack pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/en/`.

## Verification commands

```bash
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm format
corepack pnpm build
```

## Environment

Copy `.env.example` to `.env.local` when environment configuration is needed. The foundation does not connect to Supabase yet. Never commit `.env.local` or any credential-bearing environment file.

## Project structure

```text
app/                 Next.js routes, layouts, loading, and error boundaries
components/          Reusable UI, site shell, and visual foundations
lib/                 Small shared utilities and locale contracts
content/             Reviewed seed content for later implementation
packages/             Framework-independent domain packages, including the completed network engine
docs/                Product, architecture, database, engine, and roadmap plans
```

Read [`AGENTS.md`](./AGENTS.md) and the planning documents in [`docs/`](./docs/) before extending the project.
