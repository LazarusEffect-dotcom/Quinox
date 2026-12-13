# Quinox UI — Redesigned Architecture & Design System

This Next.js (`16.0.10`) + React (`19.2.0`) + Tailwind CSS v4 application in `ui/` is the redesigned web experience and local publish receiver for **Quinox (`quinox`)** — the automated Track 1 Coding Task Factory CLI for `colinhacks/zod` (`v4.6.7`).

## 1. Visual & Interaction System

- **Palette (`ui/app/globals.css`):** Warm architectural paper ground (`#F8F7F3`), crisp specification sheets (`#FFFFFF`), deep obsidian ink (`#121311`), quiet hairlines (`#E2DED5`), obsidian CLI terminals (`#141513`), and strictly semantic verification accents (`#0E6B4B` verified, `#9A5513` caution, `#B0362A` alert, `#224C7A` dynamic).
- **Typography (`ui/app/layout.tsx`):** `Instrument Sans` for crisp UI and headlines, `Newsreader` (italic optical serif) for restrained editorial emphasis, and `IBM Plex Mono` (`tabular-nums`) for commands, commit SHAs, file paths, and Harbor reward metrics.
- **Motion & Accessibility:** Purposeful `150ms–480ms` transitions (`cubic-bezier(0.22, 1, 0.36, 1)`), global `prefers-reduced-motion` compliance, skip-to-content link, visible focus rings, and non-color-only semantic badges.

## 2. Pages & Routes

1. `/` (`ui/app/page.tsx`) — **Landing Monograph:** Editorial hero paired with the rotating Unicode `AnimatedSphere` (`ui/components/quinox/animated-sphere.tsx`) and live interactive 5-stage pipeline terminal + 2×2 proof matrix, Duolingo-inspired 4-step milestone quickstart (`curated`, `dynamic`, `spec` modes), interactive pipeline stage inspector, searchable 8-task preview, Harbor validation proof snapshot, and Dockerfile reproducibility section.
2. `/tasks` (`ui/app/tasks/page.tsx`) — **Tasks Explorer:** Full-text search, multi-facet filters (origin, Zod surface, difficulty, mutation strength), sorting, Card/Table view toggle, active filter chips, and actionable empty states.
3. `/tasks/[id]` (`ui/app/tasks/[id]/page.tsx`) — **Task Specification Sheet:** Statically generated pages for all 8 Zod tasks with Requirements, Acceptance Criteria, Edge Cases, Non-goals, 3-pass Harbor validation breakdown, changed files, reproduction commands, and interactive `quinox.task.v1` payload tester.
4. `/validation` (`ui/app/validation/page.tsx`) — **Harbor Validation Dashboard:** KPI summary strip, toggleable Mutation Sensitivity / Docker Duration visual comparison, sortable matrix table with expandable mutation notes, and the 6 documented engineering failure resolutions.
5. `/cli` (`ui/app/cli/page.tsx`) — **CLI Workbench & Live API Receiver:** Interactive flag builder with real syntax/URL/integer validation matching `src/cli.ts`, plus a live local `POST /api/v1/tasks` tester and session payload feed.
6. `/api/v1/tasks` (`ui/app/api/v1/tasks/route.ts`) — **Local Dev Publish Receiver:** Implements `GET`, `POST` (with Bearer auth enforcement, schema validation, and blind-mode tracking), and `DELETE` against an honest in-memory local dev store.

## 3. Global Navigation & Keyboard Workflow

- Persistent `SiteShell` (`ui/components/quinox/site-shell.tsx`) with a global fixed Antigravity-inspired black `InteractiveDotField` background canvas (`ui/components/quinox/interactive-dot-field.tsx`), sticky translucent `SiteHeader`, accessible mobile navigation drawer, `SiteFooter`, and Linear-style `⌘K` / `Ctrl+K` `CommandPalette` for instant keyboard navigation across pages, tasks, and CLI commands.

## 4. Running & Verifying Locally

```bash
cd ui
npm install
npm run typecheck
npm run build
npm run dev
```

All changes remain strictly confined to `ui/`. Zero CLI source files, Harbor task packages, or root workspace files were modified.
