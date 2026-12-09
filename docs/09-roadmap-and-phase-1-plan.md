# 09 — Roadmap and Phase 1 Build Plan

**Rule:** each phase ends with **using it on a real product**. Don't start the next phase until then.

## 1\. Phases

| Phase | What gets built | Done when |
| :---- | :---- | :---- |
| **0\. Setup** | Repo `nirmaan-v1`, AGENTS.md, docs, pnpm monorepo, lint/test/check scripts, design tokens | The empty Electron app opens with the rail and frame in light and dark themes |
| **1\. Foundation \+ Research** | Hosted WM core, Electron shell (Work / Agents / Activity / Settings), agent daemon, runtime adapter (Claude Code CLI first), MCP host, tool gateway, outbox sync, backups, **Research agent with its embedded browser** | The owner adds a product, Research produces a cited dossier with images, the owner requests more, Round 2 follows, the owner approves. Everything survives an app reinstall and a restore test. |
| **2\. Design \+ Surfaces** | Real build123d CAD worker \+ CAD MCP, CAD Studio / Drawing / Board surfaces, Design agent \+ Design Checker, revisions, BOM, Prototype & Test checklist, **change requests, consults, stale marking** | A product reaches "Design approved" with CAD files, renders and a BOM. A real part is printed from it. One send-back round trip works. |
| **3\. Procurement** | Vendor discovery, studio email (+ WhatsApp Business later), RFQ drafts, **Action approvals**, quote parser, comparison, vendor CRM, sample tracking | Three real quotes compared side by side. Every message was approved by the owner. |
| **4\. Finance** | Cost model sheet \+ MCP, landed cost, pricing per channel, cash plan, go/no-go memo, consults from other agents | A Finance gate decision based on real quotes. The owner places the first order. |
| **5\. Marketing & Sales** | Image pack, listing copy, own store listing, marketplace APIs, publish and spend approvals with caps | The first listing goes live, approved by the owner |
| **6\. Launch & Feedback** | Reviews, returns and sales data, complaint clusters, v2 ideas back to Research and Design | The first improvement idea created from real feedback |
| Later | Phone PWA, more surfaces, more agents (Compliance, Support), auto-allowed routine actions, auto-update | When there is a real need |

## 2\. Phase 1 in detail

### 2.1 WM (hosted)

1. Hono API project with Drizzle schema: products, stage\_templates, stages, rounds, runs, artifacts, dossiers, handoffs, decisions, guidance, actions, activity, devices, idempotency\_keys.  
2. Server-side state transitions (rounds and stages) with tests for invalid transitions.  
3. Artifact upload via signed URLs to R2. Download URLs.  
4. Device-token auth. Token stored hashed. Revocation.  
5. Needs-me endpoint and changes feed.  
6. Deploy (Cloudflare Workers \+ D1 \+ R2, or a VPS).  
7. Backups: provider point-in-time restore \+ nightly export to a second bucket \+ laptop copy. **Do a restore drill.**

### 2.2 Desktop app

1. Electron main with a secure window config, tray, daemon supervisor, and keychain via safeStorage.  
2. Typed preload bridge. Zod-validated IPC.  
3. React shell: rail \+ frame \+ themes (ayati tokens).  
4. **Work page:** product list, new product dialog, stage pipeline, stage tabs (Overview with review gate, Rounds, Artifacts, Dossier, Handoff, Activity), Needs me panel.  
5. **Agents page:** list \+ agent page (header, Run / Queue / Skills / Tools / Settings tabs, guidance box, resizable right panel).  
6. **Embedded browser:** a WebContentsView per agent with a persistent partition, positioned in the agent page's right panel, address bar, Take over / Hand back. Follow ocean-v1's implementation.  
7. **Activity page:** Needs me, Timeline, Runs (with run detail), Costs.  
8. **Settings:** WM connection, devices, backup status, runtimes and keys, browser profiles, theme.

### 2.3 Agent daemon

1. A separate Node process, with IPC to main, local SQLite (cache, outbox, run index).  
2. Scheduler: one active run per agent, global concurrency limit, queue.  
3. Runtime adapter interface \+ **Claude Code CLI adapter** (others later), running in a bwrap sandbox with a per-run MCP config.  
4. MCP host \+ servers: `browser` (via main/CDP), `product-files`, `wm`, `web-search`.  
5. Gateway: permission checks, Actions for `ask`, blocking for `never`, secrets from the keychain.  
6. Run lifecycle, checkpoints, budgets, pause/resume/stop, interrupted-run recovery.  
7. Outbox sync with idempotency keys, offline handling, changes feed pickup.

### 2.4 Research agent

1. agent.yaml, role prompt, avatar.  
2. Skills: competitor-scan, review-mining, price-band-analysis, standards-and-compliance-check, image-references, source-citation, research-report.  
3. CAPTCHA/login detection → pause → Needs me → take over → resume.  
4. Report template with citations. Competitor CSV. Image board.

### 2.5 Phase 1 acceptance tests

- Add a product, the brief is confirmed, a run streams its timeline, artifacts are uploaded, and the round is submitted for review.  
- Request more creates Round 2 with guidance. Approve writes a handoff that the owner can edit.  
- Kill the UI mid-run: the run continues, and the UI reconnects.  
- Go offline mid-run: results queue and sync later with no duplicates.  
- A CAPTCHA page pauses the run, and take over / hand back works.  
- An "ask" permission creates an Action that only runs after approval. A "never" action is blocked.  
- Delete the local app data, reinstall, log in: all products and artifacts are back.  
- A restore drill from backup succeeds.

## 3\. Working practices

- Use a focused branch per feature. Write descriptive commits that record the problem, the reason, the validation and what remains.  
- Keep `docs/implementation-status.md` current: working / tested / incomplete / next.  
- Files of 500 lines or fewer. Run `scripts/check-file-lines.sh`.  
- Test according to risk: state transitions, auth, sync/idempotency, the gateway and permissions get real tests.  
- Record important dependency choices in `docs/decisions/` with the tested version and limits.