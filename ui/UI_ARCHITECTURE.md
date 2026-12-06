# Quinox UI — Architecture & Documentation

This Next.js (`16.0.10`) + Tailwind CSS + shadcn/ui application in `ui/` is the web showcase for the **Quinox (`quinox`)** CLI — the automated Innodata AI Hackathon Track 1 Coding Task Factory for `colinhacks/zod` (`v4.6.7`).

## 1. Existing UI Structure

- `ui/app/layout.tsx` & `ui/app/globals.css` — Root layout (`Instrument Sans`, `Instrument Serif`, `JetBrains Mono`) and light editorial theme tokens.
- `ui/app/page.tsx` — Main landing page composing the 13 sections from `ui/components/landing/`.
- `ui/components/ui/` — Reusable shadcn/ui primitives (`button.tsx`, etc.).

## 2. Updated Website Architecture

The generic SaaS template was customized in-place while preserving the original colour palette, typography, spacing, and `AnimatedSphere` hero visual:
- Replaced `testimonials-section.tsx` with `generated-tasks-section.tsx` (**Generated Tasks Explorer**).
- Replaced `pricing-section.tsx` with `validation-matrix-section.tsx` (**Harbor 0.25.0 Validation Matrix**).
- Centralized all project metadata, task packages, validation results, and CLI commands in `ui/lib/quinox-data.ts`.

## 3. Section-by-Section Component Mapping

1. `navigation.tsx` — Quinox CLI navbar with smooth-scroll anchors (`Pipeline`, `Tasks`, `Validation`, `Architecture`, `CLI`).
2. `hero-section.tsx` — Hero banner with `AnimatedSphere`, Zod `v4.6.7` / Harbor `0.25.0` eyebrow, and primary CTAs.
3. `features-section.tsx` — 6 core capabilities (Repository Inspection, Task Discovery, Task Specification, Reference Implementation, Automated Validation, Task Packaging).
4. `how-it-works-section.tsx` — 8-step automated pipeline from `quinox inspect` to `quinox publish`.
5. `infrastructure-section.tsx` — Conceptual flow diagram, pinned base commit (`b500a2ee...`), detached Git worktrees, and Docker/Vitest isolation.
6. `metrics-section.tsx` — Verified project metrics (`8 / 8` validated tasks, `0.0 -> 1.0` Harbor reward matrix, `8 / 8` mutation controls caught, `13 / 13` CLI unit tests passing).
7. `integrations-section.tsx` — Actual toolchain (`Zod`, `Harbor 0.25.0`, `Docker`, `Git`, `TypeScript`, `Vitest`, `Node.js`).
8. `security-section.tsx` — Reliability & hygiene safeguards (pinned commit, isolated worktrees, no solution leakage, credential-safe handling).
9. `developers-section.tsx` — Interactive **Quinox CLI Command Center** (`quinox run`, `inspect`, `discover`, `plan`, `generate`, `check --mutate`, `publish`) with copy-to-clipboard and local quickstart.
10. `generated-tasks-section.tsx` — Filterable (`All`, `Curated`, `Dynamic`) and expandable explorer for all 8 Zod tasks.
11. `validation-matrix-section.tsx` — Harbor `nop` (`0.0`), `oracle` (`1.0`), and semantic mutation explanation + 8-task validation table.
12. `cta-section.tsx` — Final call-to-action linking to Generated Tasks and Validation Matrix.
13. `footer-section.tsx` — Quinox branding and repository links.

## 4. Data Organization

All presentation data lives in `ui/lib/quinox-data.ts` (`PROJECT_META`, `TASKS`, `CLI_COMMANDS`, `METRICS`) with TypeScript interfaces (`TaskPackage`, `CliCommand`).

## 5. Source of Technical Information

Every task ID, reward value, regression/feature test count, mutation note, and CLI command is sourced directly from:
- `README.md`
- `VALIDATION_EVIDENCE.md`
- `docs/validation-summary.json`
- `docs/dynamic-validation-summary.json`

## 6. Running the UI Locally

```bash
cd ui
npm install   # or pnpm install
npm run dev
```

To build for production:

```bash
cd ui
npm run build
```

## 7. Scope Confirmation

All modifications are strictly confined to `ui/`. Zero CLI source files, task packages, or root configuration files were modified.
