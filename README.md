# NETLAB

NETLAB is a public interactive networking education platform. The project is being built in small, verified stages so that every simulated behavior is accurate and every learning experience is understandable before configuration is expected.

## Current stage

This branch contains the approved application foundation, first networking lesson, and the framework-independent MVP network engine:

- Next.js App Router with TypeScript strict mode
- Tailwind CSS and shadcn/ui-compatible component conventions
- React Flow visual foundation for the future topology workspace
- English locale route at `/en/`
- Responsive public application shell and landing page
- First complete educational lesson at `/en/lessons/how-do-two-computers-communicate/`
- Deterministic two-PC/Ethernet-switch engine in `packages/network-engine`
- Automated engine unit and scenario tests
- Placeholder routes for courses, learning paths, and labs
- Accessible loading, error, and interactive knowledge-check states

The simulator interface, authentication, Supabase schema, course management, and real network emulation are intentionally deferred.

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
packages/             Future framework-independent domain packages
docs/                Product, architecture, database, engine, and roadmap plans
```

Read [`AGENTS.md`](./AGENTS.md) and the planning documents in [`docs/`](./docs/) before extending the project.
