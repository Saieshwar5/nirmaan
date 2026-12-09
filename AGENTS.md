# Nirmaan — Engineering & Agent Rules

Nirmaan is a single-founder, local-first, 90% autonomous physical-product studio architected as a future-proof 100%-autonomous company blueprint. Read `docs/11-complete-specification-report.md`, `docs/12-master-build-plan.md`, and `docs/implementation-status.md` before major changes.

## Architectural Invariants

1. **No Chat page.** Every instruction belongs to a Product, Stage, Round, or Agent Task.
2. **Universal `Actor` & Delegation Protocol.** Every record tracks `actorType` (`founder | agent | external_service`) and `actorId`. Founder manual edits lock as `FounderConstraint`s until unlocked.
3. **3-Layer Agent Stack.** Always keep **Agent** (identity, skills, permissions), **Harness** (`claude`, `codex`, `gemini`, `agy`, `opencode`/`pi` + auto-fallback), and **Computer** (`local` bwrap vs pluggable microVM `e2b`) strictly decoupled.
4. **Human-Like Async Agents.** Never block an agent's front-desk while a long background task runs.
5. **Code-Enforced Safety Gateway.** Permissions (`allowed | ask | never`), daily/monthly compute caps, ROAS circuit breakers, ₹0 auto-PO hard blocks, and 1-tap cross-department inter-agent approvals are enforced in code — never by prompts alone.
6. **Zero Bot-Detection Evasion.** Never hide `navigator.webdriver`, spoof User-Agent/Client-Hints, synthesize human-like Bézier mouse paths, or solve CAPTCHAs. Detect walls via `challenge.ts`, lock the origin after 1 hit, pause, and let the founder Take Over → Hand Back.
7. **Cloud WM is Source of Truth.** Everything durable lives in Cloudflare D1 + R2 with atomic `batch()` activity logging, idempotency keys, soft deletes, and dual backups.

## Coding Standards

- Strict TypeScript ESM across packages; Python 3.11+ for `workers/cad` and `workers/print-pack`.
- Keep every source file **≤ 500 lines** (run `pnpm check:lines` before every commit).
- Group UI code by feature (`features/work`, `features/agents`, `features/activity`, `features/surfaces`, `features/settings`) using the `ayati-v1` design tokens in `apps/web/src/styles/tokens.css`.
- Electron security baseline: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, zero preload on agent browser views, Zod validation on every IPC channel, secrets in OS keychain (`safeStorage`) only.
- Zero fake stubs: every feature shipped must operate on real schemas, real state transitions, and real tests.

## Commands

- `pnpm build` — build all workspace packages
- `pnpm typecheck` — strict type-check across workspaces
- `pnpm test` — run all Vitest suites
- `pnpm check:lines` — verify every source file is ≤ 500 lines
