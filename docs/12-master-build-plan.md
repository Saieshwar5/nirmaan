# Nirmaan — Master Build & Execution Plan (v5 — Final 100-Decision Blueprint)

**Repo:** `Saieshwar5/nirmaan` (`/home/antigravity/Saieshwar5/nirmaan`)  
**Companion blueprint:** [nirmaan_specification_report.md](./11-complete-specification-report.md) (full v5 architecture & all 100 founder decisions).

---

## 1. Execution Philosophy (90/10 Human+AI Studio Today · 100% Autonomous Blueprint Tomorrow)

We are building a **real, 24/7, 12-agent autonomous physical-product studio** in `Saieshwar5/nirmaan` — zero fake stubs, zero throwaway HTML mockups, straight into production TypeScript + React + Python + Cloudflare Workers.

- **All 12 specialist agents across 5 divisions** are scaffolded in the repository and UI from the start (dormant agents cost ₹0 and activate only when relevant to a product), then progressively wired and acceptance-tested across Milestones `M3`–`M5`.
- **Universal `Actor` & Delegation Protocol (`founder | agent | external_service`):** Powers both today's **Step-In → Co-Work → Hand-Back** relay (auto-locking your manual edits as **Founder Constraints**) and future zero-rewrite graduation toward 100% autonomy.
- **Automatic Stall / No-Progress Detector:** Deterministic Watchdogs + **Aarav** catch looping errors, idle stalls, vendor silence, or explicit agent assist requests and surface **"Stalled — Needs Your Help"** cards with a 1-click **"Jump In Here"** link straight to the exact Surface/file/browser tab.
- **7 Vertical-Slice Milestones (`M0` → `M6`), each green & runnable.** Every milestone passes `pnpm build`, `pnpm test`, and `./scripts/check-file-lines.sh` (≤ 500 lines/file) and lands cleanly on feature branches.

---

## 2. Final Monorepo Layout (`Saieshwar5/nirmaan`)

```
nirmaan/
  AGENTS.md  README.md  package.json  pnpm-workspace.yaml  tsconfig.base.json
  docs/
    00..12-*.md                          # Synced Drive docs + v5 blueprint & build plan
    implementation-status.md             # Working / Tested / Incomplete / Next
    decisions/                           # Real integration checks (D1, Durable Objects, ACP, E2B, build123d, KiCad, Blender, Sharp)
  packages/
    shared/
      src/
        wm/                              # 25-table Zod contracts, Universal Actor & Delegation, Founder Constraints, Stall Alerts,
                                         # 3-Preset Autonomy, Charter, Directives, Decision Cards, Studio Library, Ops Ledger
        agents/                          # 12-Agent 5-Division Registry, HarnessChain, ComputerProvider, AsyncTask, Gateway, 3-Tier Alerts
        ipc/                             # Main <-> Renderer & Main <-> Daemon Zod IPC contracts
        surfaces/                        # CAD, KiCad, Drawing, Board, Imaging Studio scene-graph schemas
    mcp-servers/
      wm/                                # Dossier, handoffs, async task spawn/progress, request_founder_assist, Founder Constraints,
                                         # Decision Cards, cross-dept proposals, Studio Library, Ops Ledger
      product-files/                     # Scoped stage folder R/W
      browser/                           # Unified browser MCP (Electron CDP OR E2B Desktop) + ocean-v1 wall detection (NO evasion)
      web-search/                        # Pluggable Exa + Parallel.ai search MCP
      toolchain/                         # Headless Toolchain MCP (build123d, KiCad, Blender, FFmpeg, FreeCAD, OrcaSlicer,
                                         # CalculiX, Typst/WeasyPrint + gated laptop install / free E2B install)
      sheet/                             # Editable cost model, ExcelJS .xlsx, India GST/HSN + FX + CA P&L export
      imaging/                           # Image-gen APIs + Sharp/SVG/Pillow code editor + Imaging Studio scene graph
      outreach/                          # Pluggable Gmail OAuth + WhatsApp Business API + future Voice interface
  apps/
    wm-api/                              # Cloudflare Worker: WM REST API + 24/7 Cloud Orchestrator + CEO Bot
      wrangler.toml                      # D1, R2 Primary, R2 Backup, Durable Objects, Cron Triggers
      src/
        index.ts                         # Hono router + scheduled cron (respects schedule ON/OFF + Compute Cap + Stall Watchdog)
        db/schema.ts                     # 25 Drizzle tables (incl. founder_constraints, stall_alerts, universal actor columns)
        db/transitions.ts                # Pure state-machine + atomic D1 batch() + 3-Preset/Per-Gate evaluator + Stale marker
        orchestrator/                    # Durable Object 24/7 loop: E2B dispatch, Stall Detector, self-healing retries,
                                         # ROAS & Compute Cap breakers, Gmail/WhatsApp/Marketplace webhooks
        ceo-bot/                         # Telegram (+ WhatsApp) webhook: P0 inline Approve/Redirect/Pause/Jump-In + P1 Digest
        auth/                            # One-time setup codes + SHA-256 device tokens
        routes/                          # charter, directives, schedules (+ run-now), stalls, constraints, products (+ spawn-v2),
                                         # stages, rounds, tasks, runs, artifacts, annotations, decisions, inter-agent requests,
                                         # actions, studio-library, ops-ledger, notifications, activity, needs-me, changes, auth, backups
      migrations/
    daemon/                              # Local Linux Workstation Node Process (survives UI close/crash)
      src/
        index.ts                         # Single-instance lockfile, 127.0.0.1 RPC, endpoint.json + boot token
        scheduler/                       # Human-like Async Front-Desk + concurrent Background Tasks + internal Engineering↔Neel loop
                                         # + local Stall Velocity Watchdog + Step-In/Hand-Back Constraint injector
        harnesses/                       # interface.ts (+ Auto-Fallback), acp.ts, claude-code.ts, codex.ts, agy.ts, opencode-api.ts
        computers/                       # interface.ts (ComputerProvider), local.ts (bwrap), e2b.ts (Desktop), registry.ts
        toolchain/                       # Headless tool discovery, managed venv/prefix installer, native-app file-watcher (auto-locks edits)
        browser/                         # challenge.ts (ocean-v1, NO evasion), wall-lock.ts, cdp-driver.ts
        gateway/                         # Code-enforced allowed/ask/never, configured RFQ/FAQ rules, ROAS/compute/PO locks, keychain
        mcp-host/                        # Per-task scoped MCP configs + remote E2B MCP bridge
        wifi-upload/                     # Ephemeral token-auth local LAN QR photo uploader for prototypes & samples
        sync/                            # Local SQLite cache + idempotent outbox + R2 upload + nightly backup puller
        storage/                         # better-sqlite3 local DB
    desktop/                             # Hardened Electron Main + Preload
      src/
        main/                            # index.ts (tray + click-to-open OS notifications + Jump-In deep links), browser-views.ts,
                                         # daemon-supervisor.ts, keychain.ts (safeStorage), native-launcher.ts, ipc-router.ts
        preload/                         # Strict contextBridge allowlist (window.nirmaan.*)
    web/                                 # React + Vite + Tailwind (ayati-v1 tokens, system light/dark, compact toggle)
      src/
        shell/                           # Quiet grey rail, rounded white frame, Ctrl+K Command Palette, offline banner, Global Pause
        components/                      # 10-second Decision Cards, Stalled Jump-In Cards, 3-Preset Slider, Step-In/Hand-Back Banner,
                                         # Founder Constraint Lock Badges, Visual Diffs, Annotation Pins, Inline Editor, Wi-Fi QR Modal
        features/
          work/                          # CEO Cockpit / Company Pulse + Director's Directive + Schedules + Executive Digest +
                                         # All-Products Portfolio Matrix + Single-Product Workspace + Studio Library + Live Flow
          agents/                        # 12-Agent 5-Division Directory (active vs standby ₹0) + Async Agent Page
          activity/                      # Needs me (+ Stalled & Your Hands Physical lanes + hotkeys), Timeline, Runs, Costs, Live Flow
          surfaces/
            cad-studio/                  # Three.js (click-to-measure, 3D pins, ghost diff), dynamic sliders, build123d/KiCad drawer,
                                         # Step-In / Hand-Back with Founder Constraint locks, Neel overlay
            drawing/                     # 2D sketch + CAD ortho SVGs + Maya box dielines & India compliance PDF preview
            board/                       # Visual reference & Blender render pinboard (source URL + licence)
            imaging-studio/              # Layers + Interactive Konva canvas + Sharp/SVG/AI/Blender drawer + Marketplace previews
          settings/                      # WM pairing, Company Charter & 3-Preset Autonomy, Schedules, CEO Bot, Backups, Harnesses,
                                         # Computers (E2B), Toolchain, Search, Outreach, Channels, Theme/Density
  workers/
    cad/                                 # Local Python venv: build123d + trimesh + OCCT metrics + KiCad/Blender/Slicer wrappers
    print-pack/                          # India Legal Metrology MRP, BIS/FSSAI, EAN-13/QR, manuals, RFQ/QC PDFs & SVG dielines
  agents/                                # All 12 default agent packs across 5 divisions (copied to ~/Nirmaan/agents on first boot)
    chief-of-staff/                      # 1. Aarav (eagle)
    research/                            # 2. Mira (owl)
    compliance/                          # 3. Rohan (tortoise)
    design/                              # 4. Vishwa (beaver)
    electronics/                         # 5. Kiran (firefly) — activates on electronic products
    design-checker/                      # 6. Neel (hawk)
    packaging/                           # 7. Maya (weaverbird)
    procurement/                         # 8. Arjun (fox)
    logistics/                           # 9. Vikram (crane)
    finance/                             # 10. Lakshmi (elephant)
    marketing/                           # 11. Kavya (peacock)
    launch-support/                      # 12. Tara (dolphin)
  scripts/
    check-file-lines.sh
    restore-drill.ts
```

---

## 3. Seven Vertical-Slice Milestones (`M0` → `M6`)

```mermaid
flowchart LR
  M0["M0: Scaffold, 12-Agent<br/>Blueprint & Shell"] --> M1["M1: 25-Table Cloud WM,<br/>24/7 Orchestrator,<br/>Stall Watchdog & Bot"]
  M1 --> M2["M2: CEO Cockpit,<br/>Step-In Relay,<br/>Diffs & Sync"]
  M2 --> M3["M3: Async Daemon,<br/>Harnesses/E2B, Browser,<br/>Aarav · Mira · Rohan"]
  M3 --> M4["M4: Toolchain,<br/>CAD/Drawing/Board,<br/>Vishwa · Kiran · Neel · Maya"]
  M4 --> M5["M5: Imaging Studio,<br/>Arjun · Vikram · Lakshmi<br/>· Kavya · Tara"]
  M5 --> M6["M6: Hardening,<br/>Backups &<br/>10-Suite Verify"]
```

### Milestone 0 — Monorepo Foundation, 12-Agent Blueprint & Hardened Electron Shell
- Initialize `Saieshwar5/nirmaan` pnpm workspace, strict TypeScript, Vitest, `AGENTS.md`, `scripts/check-file-lines.sh`, and sync all docs into `docs/`.
- Scaffold **all 12 agent packs across 5 divisions** under `agents/` (with real role prompts, core `SKILL.md` templates, default computer/permission maps, and activation rules so dormant agents cost ₹0).
- Build `packages/shared` Zod contracts (Universal `Actor` & Delegation Protocol, Founder Constraints, Stall Alerts, 3-Preset Autonomy resolver) and `ayati-v1` CSS tokens (light/dark/system + compact density + tabular numerals).
- Build hardened `apps/desktop` (tray, click-to-open Jump-In OS notifications, preload allowlist) + `apps/web` shell (quiet grey rail, rounded white frame, `Ctrl+K` Command Palette, Global Pause, 5 nav views).
- **Verified when:** Electron opens on Linux showing the 12-agent 5-division directory and 5 views in light/dark themes, with green build/test/line-count checks.

### Milestone 1 — 25-Table Cloud WM, 24/7 Cloud Orchestrator, Stall Watchdog & CEO Bot
- Implement all **25 Drizzle tables** & D1 migrations (core pipeline + `company_charter`, `directives`, `triggers_schedules`, `notifications_digest`, `stall_alerts`, `founder_constraints`, `studio_vendors`, `studio_materials`, `inventory_skus`, `shipments`, `ledger_entries`).
- Implement pure, unit-tested **state machine & 90/10 governance engine** (`db/transitions.ts`) with atomic **D1 `batch()`**: 3-Preset defaults (`Balanced 90%`) + per-gate overrides, auto-start from approved Handoff, 1-tap cross-department approval gate, auto stale marking, Founder Constraint lock/unlock, `spawn-v2`.
- Implement **24/7 Cloud Orchestrator** (Durable Object + Cron): per-schedule ON/OFF + `Run Now`, 24/7 E2B dispatch within **daily/monthly Compute Cap**, **Stall / No-Progress Watchdog**, self-healing retries, ROAS breaker, Gmail/WhatsApp/Marketplace webhooks.
- Implement **Telegram (+ WhatsApp) CEO Bot** webhook (P0 inline `Approve / Redirect / Pause / Jump-In` + batched P1 Executive Digest), **one-time setup code → SHA-256 device auth**, **R2 signed URLs**, and **nightly dual-R2 backup cron**.
- **Deploy live to Cloudflare** once Cloudflare token is provided.
- **Verified when:** Full Vitest suite passes (transitions, Actor/Delegation, Founder Constraints, Stall Detector, 3-preset resolver, compute cap breaker, auth, idempotency, digest tiering) and live Cloudflare + CEO Bot respond end-to-end.

### Milestone 2 — CEO Cockpit, Step-In Relay, Visual Diffs, QR Upload & Sync
- Build `apps/daemon` core (lockfile, `127.0.0.1` RPC, SQLite cache + **idempotent outbox sync** + `/changes` poller) + Electron `daemon-supervisor`, `safeStorage` keychain, and **One-Time Setup Code pairing**.
- Build **Work Page (CEO Cockpit + Zoom-In Workspace)**: Director's Directive bar · **3-Preset Autonomy Slider** · Global Pause · Schedule ON/OFF & **"Run Now"** · **10-Second Decision Cards** & **"Stalled — Needs Your Help" Jump-In Cards** · Executive Digest · **All-Products Portfolio Matrix** · **Studio Library** · calm **Live Flow** (12 agents / 5 divisions) · Single-Product Workspace with **Step In / Hand Back** banner, **Founder Constraint lock badges**, **Rich Visual Diffs**, **Inline Annotations**, and **Inline Editing Everywhere**.
- Build **Activity Page** (`Needs me` with *Stalled* & *Your Hands Physical* lanes + hotkeys), **Settings Page**, **`Ctrl+K` Command Palette**, and **Local Wi-Fi QR Photo Uploader**.
- **Verified when:** App pairs with live Cloudflare WM, flips presets & schedules, triggers `Run Now`, tests Step-In / Founder Constraint locking, uploads prototype photos via phone QR to R2, and queues offline edits cleanly.

### Milestone 3 — Human-Like Async Daemon, 3-Layer Harnesses/E2B, Live Browser & Wave-1 Agents (Aarav · Mira · Rohan)
- Build **Human-Like Async Agent Engine** (`scheduler/`): always-responsive Front-Desk + concurrent Background Tasks (parallel across divisions), local Stall Velocity Watchdog, Founder Constraint prompt injector, checkpoints, crash recovery.
- Build **Layer 2 (Harnesses)** + **Auto-Fallback Chain**: generic **ACP**, **Claude Code CLI** (`stream-json`/ACP, native tools disabled), **Codex CLI**, **Antigravity CLI (`agy`)**, **OpenCode + Pi API** (`OpenRouter`/`Fireworks`).
- Build **Layer 3 (Pluggable `ComputerProvider`)**: **`LocalLaptopProvider`** (`bwrap`) + **`E2BProvider`** (`@e2b/desktop`, destroyed immediately post-run) + **Hybrid Mode**.
- Build **Tool Gateway** + core MCP servers (`wm`, `product-files`, `web-search` with **Exa + Parallel.ai**, `browser`) + **Dual-Mode Live Browser** (Electron `WebContentsView` + E2B Desktop noVNC + `ocean-v1` `challenge.ts` & 1-hit wall lock, **zero evasion**).
- Build **Agents Page** (5-division 12-agent directory + Async Agent Page) and fully wire Wave-1 agents: **Aarav** (Chief of Staff: Executive Digests, Directive→Charter diffs, Stall synthesis), **Mira** (Research + Proactive Trend Scout waiting on Greenlight), and **Rohan** (Compliance, Patent/IP scan, BIS/FSSAI/WPC/EPR/Legal Metrology checklists).
- **Verified when:** Mira scouts proactively & waits for Greenlight; runs real E2B Research with live browser Take-Over; Rohan delivers a real patent/BIS/FSSAI compliance check; Aarav compiles an Executive Digest and raises a 1-click Jump-In card on a simulated stall.

### Milestone 4 — Headless Toolchain, Design Surfaces & Wave-2 Engineering Agents (Vishwa · Kiran · Neel · Maya)
- Build **Headless Toolchain Manager** (`apps/daemon/src/toolchain/` + `mcp-servers/toolchain/`):
  - **`workers/cad`** (local Python venv `build123d` + `trimesh`, dynamic `PARAMETERS` JSON, STEP/STL/3MF/SVG/DXF, OCCT metrics).
  - **KiCad** (`kicad-cli` ERC/DRC/Gerbers/BOM/3D PCB STEP), **Headless Blender** (`bpy` PBR renders/exploded views/360° turntables), **FFmpeg**, **OrcaSlicer/PrusaSlicer CLI**, **FreeCAD**, **CalculiX**, **`workers/print-pack`** (Typst/WeasyPrint India MRP/BIS/FSSAI/EAN-13/QR/manuals/RFQ/QC PDFs + parametric SVG box/insert dielines).
  - Dynamic installs (free in E2B; `Wait for Me` on laptop) + **1-click "Open in native app"** file-watcher (automatically locks founder saves as **Founder Constraints**!).
- Build **CAD Studio** (Three.js click-to-measure, 3D pins, 3D ghost diff, dynamic sliders, `build123d`/`KiCad` code drawer, Step-In/Hand-Back Constraint locks, Neel overlay), **Drawing** (2D sketch + ortho SVGs + Maya dielines/compliance PDFs), and **Board**.
- Fully wire Wave-2 Engineering agents: **Vishwa** (Mechanical CAD), **Kiran** (Electronics/PCB/Firmware — auto-dormant on non-electronic products, exports 3D PCB STEP into Vishwa), **Maya** (Packaging & Print), and **Neel** (read-only Engineering QA auto-looping up to 5 cycles before Design gate).
- **Verified when:** Approved Research → Vishwa builds real parametric CAD (+ Kiran builds KiCad PCB STEP on an electronic test product; stays dormant on a plastic product) → Maya builds box dieline & India MRP pack → Neel checks & loops → you Step In, tweak a parameter/sketch, lock it as a Founder Constraint, Hand Back, and verify Vishwa preserves your exact constraint.

### Milestone 5 — Imaging Studio & Wave-3 Supply Chain, Finance & Growth Agents (Arjun · Vikram · Lakshmi · Kavya · Tara)
- Build **Imaging Studio** + `mcp-servers/imaging`: Layers (left) · Interactive Konva canvas + **Live Amazon.in/Flipkart/Instagram/A+ Preview Switcher** (center) · Sharp/SVG/Pillow/AI/Blender Code Drawer (right) backed by shared `scene.nirmaan-img.json` with Step-In/Hand-Back Constraint locks.
- Wire Wave-3 agents:
  - **Arjun (Procurement)** + `mcp-servers/outreach` (Gmail OAuth + WhatsApp Business API + future Voice stub) + Cloud **Studio Vendor DB** + configured template/cap RFQ & follow-up engine + hard PO/payment lock.
  - **Vikram (Logistics, Inventory & Batch QC)** + pre-shipment QC packs, freight/FBA/Flipkart/3PL shipment tracking, stock velocity & proactive reorder proposals.
  - **Lakshmi (Finance & GST Ledger)** + `mcp-servers/sheet` (editable cost grid + **ExcelJS `.xlsx`**, Cloud **Studio Material/Cost DB**, India GST/HSN + FX, reorder cash calc, monthly CA P&L/GST export).
  - **Kavya (Marketing & Sales)**: multi-channel listing packs & adapters, Marketing→Launch Wait gate, post-approval guardrailed A/B image/copy/bid/±% price optimization with ROAS breaker.
  - **Tara (Launch & Support)**: auto-FAQ/tracking replies via approved templates, Wait on complaints/defects/refunds, review clustering, 1-tap cross-department Decision Cards & **Spawn v2 Child Product**.
- **Verified when:** All 12 agents operate seamlessly in their divisions; Imaging Studio co-edits preserve Founder Constraints; Finance exports real `.xlsx` + GST ledger; Vikram triggers a proactive reorder Decision Card; Tara auto-replies to a tracking query, holds a refund, and spawns a linked v2 product.

### Milestone 6 — Hardening, Dual Backups, Restore Drill & 10-Suite Acceptance Verification
- Wire daemon **nightly backup puller** (`~/Nirmaan/backups/`) + `scripts/restore-drill.ts`.
- Execute all **10 Acceptance Suites**:
  1. End-to-end 90/10 journey across all 5 divisions (Mira pitch → Greenlight → Research + Rohan Compliance → Vishwa/Kiran/Maya + Neel internal loop → Arjun + Vikram + Lakshmi → Kavya + Tara → Guardrailed A/B + Reorder + v2 Spawn).
  2. **Step-In / Co-Work / Hand-Back & Founder Constraints test:** Manually edit CAD, Imaging Studio, Dossier, and Cost Sheet (and native app save) → Hand Back → verify agents strictly preserve locked Founder Constraints.
  3. **Stall / No-Progress Detector test:** Force a looping DFM/tool failure → verify Watchdog + Aarav surface a P0 **"Stalled — Needs Your Help"** card with what was tried + working 1-click **"Jump In Here"** deep link.
  4. **90/10 Control & Slider test:** Verify `Cautious 70%` / `Balanced 90%` / `High-Auto 95%`, Schedule ON/OFF + `Run Now`, cross-department 1-tap approval on Desktop & Telegram CEO Bot, and Global Pause.
  5. **24/7 Cloud Orchestrator & Compute Cap test:** Laptop daemon stopped → Cloud Orchestrator dispatches E2B job, halts cleanly on daily Compute Cap, pings CEO Bot, syncs on laptop wake.
  6. **Human-like async & dormant-cost test:** Agent handles a 2nd concurrent request while a background task runs; Kiran stays dormant (₹0) on a non-electronic product.
  7. **Harness auto-fallback & Computer swap tests** (rate-limit recovery + Local `bwrap` ↔ E2B switch).
  8. **Dual-browser CAPTCHA Take-Over / Hand-Back** (Electron `WebContentsView` + E2B Desktop).
  9. **Gateway & Financial Hard-Lock test** (₹0 auto-PO lock, configured RFQ/FAQ rules, ROAS auto-pause, laptop tool-install wait).
  10. **Resilience & Backup Restore Drill** (close-to-tray, renderer kill + reconnect, offline outbox sync, local wipe + re-pair restore, verified backup restore drill).

---

## 4. Account / Key Checklist (Entered Securely Only When Needed)

- **Needed at M0:** None — ready to start building immediately!
- **Needed at M1:** Cloudflare Account ID + API Token (Workers, D1, R2, Durable Objects) + Telegram Bot Token (`@BotFather`) for the 24/7 CEO Bot.
- **Needed at M3:** E2B API key, Exa API key (+ optional Parallel.ai key), OpenRouter/Fireworks key, plus local CLI sign-ins on your Linux laptop (`claude`, `codex`, `gemini`, `agy`).
- **Needed at M5:** Gemini/OpenAI image key (for Imaging Studio AI generation), Gmail OAuth client creds & WhatsApp Business API token (draft/pack mode works immediately even before OAuth/Meta approval).
