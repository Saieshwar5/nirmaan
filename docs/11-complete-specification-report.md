# Nirmaan — Autonomous Company Blueprint & Technical Specification (v5 — Final)

**Repository:** `Saieshwar5/nirmaan` (clean start)  
**Founder / sole owner:** Saieshwar (Arch/Fedora Linux workstation; Python 3.11+ & `bubblewrap` installed)  
**Basis:** All 11 Drive design docs (`00`–`10`), UI mockups, codebase audits of `ocean-v1`, `ayati-v1`, `ayati-a1`, and `cuckoo-workspace`, plus **all 100 founder decisions** across five scoping waves:
- **Q1–Q45:** Core architecture, 3-layer Agent/Harness/Computer stack, Cloudflare WM, E2B microVMs, Imaging Studio.
- **Q46–Q65:** Product engineering software beyond CAD (KiCad, Blender, FFmpeg, FreeCAD, Slicers, India compliance PDFs), deep UI/UX, human-like async agents, Cloud Studio Library.
- **Q66–Q85:** 24/7 Cloud Orchestrator, Telegram/WhatsApp CEO Bot, Company Charter, Director's Directive, 3-tier notification hygiene, 10-second Decision Cards, post-launch operations.
- **Q86–Q95:** 90/10 calibration — 3-Preset Autonomy Slider (`Cautious 70%` · **`Balanced 90%`** · `High-Auto 95%`), Dual-Mode Schedule & Manual Control, clear Wait-for-Me defaults.
- **Q96–Q100:** **The Autonomous Company Blueprint** — 12 specialist agents across 5 divisions, **Universal `Actor` & Delegation Protocol** (90/10 co-building today → 100% autonomous ready tomorrow), **Step-In / Co-Work / Hand-Back Relay** with locked **Founder Constraints**, and **Automatic Stall / No-Progress Detection**.

---

## 1. Vision: A Living Blueprint for a Future 100% Autonomous Physical-Product Company

**Nirmaan** ("making / building") is a **single-founder, 90% autonomous physical-product company today** architected as a **clean, zero-rewrite blueprint for a 100% autonomous company tomorrow**.

It is **product-agnostic** (₹100 everyday plastic accessory up to ₹25,000+ electronic device with PCBs, BIS certification, and retail packaging) and **India-first** (INR, GST/HSN, Legal Metrology MRP blocks, BIS/FSSAI/WPC/EPR, Amazon.in/Flipkart/Meesho), with global export & multi-currency built into every table.

### Three Core Design Truths
1. **Proactive 90% execution, deliberate 10% founder judgment — never reckless 100% blind autopilot today.** Agents proactively research, engineer, verify, source, cost, visualize, market, ship, and monitor — then pause cleanly at every checkpoint you control (Greenlights, Stage Gates, Cross-Department Requests, Real Money/POs, Legal, Complaints/Refunds, Physical World).
2. **Built for effortless human involvement — BOTH when you *want* to build AND when progress stalls.** Being 90% autonomous does *not* push you out of the workshop. You can pitch your own product ideas, jump into CAD Studio or Imaging Studio whenever inspiration strikes, or step in to rescue a stuck agent — and Nirmaan makes handing work back and forth feel seamless.
3. **Zero-rewrite path to 100% autonomy.** Every task, gate, review, and physical action is modeled on one **Universal `Actor` & Delegation Protocol** (`founder | agent | external_mcp_service`). Today you own the 10% judgment, taste, money, and physical slots; in the future, as models, virtual spend rails, and on-demand 3D-printing/QC partner APIs mature, any slot can graduate via policy configuration without rewriting Nirmaan's core architecture.

---

## 2. The Universal `Actor` Protocol, Human-AI Relay & Stall Detector

This is the architectural heart that makes human coordination and future 100% autonomy two faces of the same system:

```mermaid
flowchart LR
  subgraph Relay["Seamless Human + AI Relay (Every Stage, Task & Surface)"]
    A["Agent Works Proactively<br/>(Front-Desk + Async Tasks)"]
    S{"Stall / No-Progress<br/>Detector (Watchdogs + Aarav)"}
    H["Founder Steps In<br/>(Voluntary Co-Build OR<br/>1-Click 'Jump In Here' Rescue)"]
    FC["Edits Auto-Locked as<br/>'Founder Constraints'<br/>(Exact Diff Recorded)"]
    HB["1-Click 'Hand Back'<br/>Agent Preserves Constraints<br/>& Continues Seamlessly"]
    A --> S
    S -->|"Healthy Progress"| A
    S -->|"Stalled / Looping /<br/>Agent Assist Request"| H
    A -. "Founder clicks 'Step In'<br/>anytime to co-build" .-> H
    H --> FC --> HB --> A
  end
```

1. **Universal `Actor` (`actor_type: 'founder' | 'agent' | 'external_service'`):**
   - Every task, artifact revision, CAD script, KiCad schematic, Imaging Studio layer, Research pitch, Cost cell, or Handoff carries an `actor_type` + `actor_id` and a `delegation_policy`.
   - Whether Mira discovers a product *or* you drop in your own idea, whether Vishwa writes CAD Rev 5 *or* you sculpt Rev 6 in CAD Studio / FreeCAD — the pipeline treats every contribution uniformly with full provenance.
2. **Step In → Co-Work → Hand Back (Locked Founder Constraints):**
   - Click **Step In** on any active task or Surface (or open a file in FreeCAD, KiCad, Blender, OrcaSlicer, or Inkscape via the native file-watcher).
   - Your edits save as a new revision (`by Founder`) and are **automatically locked as `Founder Constraints`** (e.g. exact fillet radius, ergonomics profile, hero image layout, target unit cost, brand copy).
   - Click **Hand Back**: the agent receives your exact diff, **respects and builds around your locked constraints** unless you explicitly unlock them or ask it to iterate on them, and keeps moving immediately.
3. **Automatic Stall / No-Progress Detector (Watchdogs + Aarav):**
   - Deterministic code Watchdogs + **Aarav (Chief of Staff)** continuously track **Progress Velocity** on every live task:
     - *Error / DFM Loop:* Same failure or Neel defect count repeating 3× without shrinking.
     - *Time Stall:* Zero new milestones, artifacts, or metric movement for N minutes.
     - *External Deadlock:* Repeated vendor silence, 2× marketplace listing rejection, or cost stuck below Charter margin after redesign attempts.
     - *Explicit Escalation:* Any agent calls `wm.request_founder_assist({ blocker, what_i_tried, options, surface_link })`.
   - Fires a P0 **"Stalled — Needs Your Help"** card containing: **(a) Exact blocker**, **(b) What the agent already tried** (so you never repeat failed attempts), **(c) 1-click "Jump In Here"** opening the exact Surface/CAD pin/Imaging layer/browser tab/cost cell, and 3 instant resolutions: **Step In & Hand Back**, **1-Line Direction/Hint**, or **Redirect / Pivot**.

---

## 3. The 12-Agent Autonomous Company Organization (5 Clean Divisions)

All 12 agents are defined in the repository and visible in Nirmaan from the start. **Dormant agents cost ₹0** and activate only when relevant to a product (e.g., **Kiran** sleeps completely on a non-electronic ₹100 plastic container!). Plain deterministic code always owns scheduling, gates, permissions, and budgets — **never** a black-box "manager agent".

```mermaid
flowchart TB
  Founder["FOUNDER (CEO & Co-Builder)<br/>Company Charter · Director's Directive · 3-Preset Slider (Balanced 90%)<br/>Step In Anytime · 1-Tap Decision Cards · Telegram/WhatsApp CEO Bot"]

  subgraph D1["1. Executive & Progress"]
    Aarav["Aarav (Eagle)<br/>Chief of Staff & Stall Monitor<br/>(Read-only synthesizer)"]
  end

  subgraph D2["2. Discovery & Compliance"]
    Mira["Mira (Owl)<br/>Research & Market Scout"]
    Rohan["Rohan (Tortoise)<br/>Compliance, Standards & IP"]
  end

  subgraph D3["3. Product Engineering"]
    Vishwa["Vishwa (Beaver)<br/>Mechanical & Industrial CAD"]
    Kiran["Kiran (Firefly)<br/>Electronics, PCB & Firmware<br/>(Electronics products only)"]
    Neel["Neel (Hawk)<br/>Design & Engineering Checker<br/>(Read-only QA)"]
    Maya["Maya (Weaverbird)<br/>Packaging & Print Design"]
  end

  subgraph D4["4. Supply Chain & Finance"]
    Arjun["Arjun (Fox)<br/>Procurement & Sourcing"]
    Vikram["Vikram (Crane)<br/>Logistics, Inventory & Batch QC"]
    Lakshmi["Lakshmi (Elephant)<br/>Finance & GST Ledger"]
  end

  subgraph D5["5. Growth & Customers"]
    Kavya["Kavya (Peacock)<br/>Marketing, Imaging & Sales"]
    Tara["Tara (Dolphin)<br/>Launch, Support & v2 Insights"]
  end

  Founder <--> D1
  D1 -. "Digests & Stall Alerts" .-> D2 & D3 & D4 & D5
  D2 -->|"Wait Gate"| D3 -->|"Wait Gate"| D4 -->|"Wait Gate"| D5
  D5 -. "1-Tap Cross-Dept Proposals<br/>(Defects / Reorders / v2)" .-> D2 & D3 & D4
```

| # | Agent | Division | Default Computer | Right Panel | Proactive 90% Ownership & 10% Control Boundary |
|---|---|---|---|---|---|
| **1** | **Aarav** *(eagle)* | Executive & Progress | **E2B** (24/7 Cloud) | Pulse & Stall Radar | **Read-only synthesizer** (code owns orchestration): monitors progress velocity across all 11 peers, generates morning/evening Executive Digests, turns plain-English Directives into Charter diffs, flags stalled tasks with Jump-In links. |
| **2** | **Mira** *(owl)* | Discovery & Compliance | **E2B** (24/7 Cloud) | Live E2B Browser | Proactively scouts Indian market gaps & trends (Exa + Parallel) → **WAITS for your 1-tap Greenlight** before full Research. Builds cited dossiers, competitor price/stock watches, detects electronics/compliance needs. |
| **3** | **Rohan** *(tortoise)* | Discovery & Compliance | **E2B** (24/7 Cloud) | Compliance Checklist & Patent Table | Runs patent/design freedom-to-operate & trademark scans *before* tooling spend; maps BIS ISI / FSSAI / WPC / EPR / India Legal Metrology requirements; audits packaging labels & prepares NDAs/compliance filings for your signature. |
| **4** | **Vishwa** *(beaver)* | Product Engineering | **Laptop (`bwrap`)** | **CAD Studio** | Parametric `build123d` mechanical CAD, ergonomics, DFM, BOM, headless Blender photoreal renders, OrcaSlicer checks, Prototype Test Plan. Auto-fixes Neel engineering fails (up to 5 cycles); preserves your locked **Founder Constraints**. |
| **5** | **Kiran** *(firefly)* | Product Engineering | **Laptop (`bwrap`)** | **CAD Studio (PCB/Schematic)** | **Activates only on electronic/smart products.** KiCad schematics & PCB layout, ERC/DRC, SPICE checks, Gerbers/CPL/e-BOM, firmware (PlatformIO/ESP-IDF), exports exact **3D PCB STEP** straight into Vishwa's mechanical enclosure. |
| **6** | **Neel** *(hawk)* | Product Engineering | **E2B** / local RO | **Check Report + 3D Pins** | **Strictly read-only QA.** Auto-runs on every mechanical/PCB/packaging revision: OCCT geometry, wall/clearance, KiCad ERC/DRC, Slicer overhangs, CalculiX FEA, BOM cost ceiling. **`fail` blocks submit** unless overridden. |
| **7** | **Maya** *(weaverbird)* | Product Engineering | **Laptop (`bwrap`)** | **Drawing & Print Pack** | Parametric box & foam-insert SVG/DXF dielines sized from CAD bounding box, volumetric shipping optimization, India Legal Metrology MRP blocks, EAN-13/QR barcodes, Typst/WeasyPrint manuals & unboxing inserts. |
| **8** | **Arjun** *(fox)* | Supply Chain & Finance | **Laptop (`bwrap`)** + Webhook | Live Browser / Quote Table | Discovers suppliers, maintains Cloud **Studio Vendor DB**, sends RFQs & follow-ups **automatically within configured templates & daily caps** (Gmail OAuth + WhatsApp Business API, future Voice), parses quotes, generates Typst RFQ PDFs. Prices/POs/payments **never** automatic. |
| **9** | **Vikram** *(crane)* | Supply Chain & Finance | **E2B** (24/7 Cloud) | Logistics & Inventory Board | Post-PO & live ops: generates pre-shipment factory QC checklists, tracks freight/customs & FBA/Flipkart/3PL inbound, monitors SKU stock velocity & triggers proactive reorder workflows (proposing 1-tap Arjun quote → Lakshmi cash check → PO for your signature). |
| **10** | **Lakshmi** *(elephant)* | Supply Chain & Finance | **E2B** (24/7 Cloud) | **Editable Cost Sheet** | Landed cost, India **GST/HSN**, channel margins, cash flow & break-even (`.xlsx`), Cloud **Studio Material/Cost DB**, reorder cash sizing, GST bookkeeping & marketplace settlements ledger for monthly CA P&L export. Payments **never** automatic. |
| **11** | **Kavya** *(peacock)* | Growth & Customers | **Laptop (`bwrap`)** | Live Browser / **Imaging Studio** | Co-edits in **Imaging Studio** (Sharp/SVG/AI + interactive Konva canvas), Blender/FFmpeg product videos, multi-channel listing packs & adapters. WAITS at Marketing→Launch gate; post-approval runs **guardrailed A/B image/copy, ad bid & ±% price optimization** with ROAS circuit breaker. |
| **12** | **Tara** *(dolphin)* | Growth & Customers | **E2B** (24/7 Cloud) | Feedback & Support Board | Monitors orders, reviews & returns; **auto-answers factual FAQ/tracking via approved templates**; **WAITS for Approve/Edit on complaints, defects & all refunds**; proposes 1-tap cross-department Decision Cards (defects → Vishwa/Kiran, v2 → Mira or **Spawn v2 Child Product**). |

---

## 4. The 3-Preset Autonomy Slider (`Balanced 90%` Default)

One clean **3-Preset Autonomy Slider** in the CEO Cockpit & Settings keeps control effortless (paired with per-schedule ON/OFF + **"Run Now"** toggles and optional per-gate upgrades):

| Checkpoint / Action | `Cautious 70%` | **`Balanced 90%` (Day-1 Default)** | `High-Auto 95%` |
|---|---|---|---|
| **Mira's Proactive Product Pitches** | Wait for Greenlight | **Wait for Greenlight** | Auto-Research; Wait before Design |
| **5 Major Stage-to-Stage Gates** | All 5 Wait for Me | **All 5 Wait for Me** *(individually flippable to Auto)* | Research→Design & Proc→Finance Auto; Design, Finance, Launch Wait |
| **Round Brief after Stage Approval** | Wait for Brief OK | **Auto-start from Handoff** *(Wait on manual/redirect)* | Auto-start from Handoff |
| **Internal Engineering Loop (Vishwa/Kiran/Maya ↔ Neel)** | Auto (up to 3 cycles) | **Auto (up to 5 cycles)** | Auto (up to 5 cycles) |
| **Cross-Department Requests** | Wait for Me | **Wait for Me (1-tap Decision Card)** | Wait for Me (1-tap Decision Card) |
| **Vendor RFQs & Follow-ups (Arjun)** | Wait on every message | **Auto within configured templates & daily caps** | Auto within configured templates & daily caps |
| **Post-Launch A/B, Ads & ±% Price Tuning** | Wait for Me | **Auto within Charter bounds + ROAS breaker** | Auto within Charter bounds + ROAS breaker |
| **Customer Support & Refunds (Tara)** | Wait on 100% | **Auto FAQ/tracking; Wait on complaints/refunds** | Auto FAQ/tracking; Wait on complaints/refunds |
| **Daily/Monthly Compute Cap (E2B + APIs)** | Strict cap → Pause & Wait | **Configured cap → Pause & Wait for top-up** | Configured cap → Pause & Wait for top-up |
| **Laptop Headless Tool Installs** | Wait for Me | **Wait for Me** *(disposable E2B installs free)* | Wait for Me *(disposable E2B installs free)* |
| **Real Money / POs / Legal / BIS / CAPTCHAs / Stalls** | **HARD LOCK — Always Human** | **HARD LOCK — Always Human** | **HARD LOCK — Always Human** |

---

## 5. System Topology, 3-Layer Stack & Headless Toolchain

### 5.1 24/7 Hybrid Cloud Orchestrator + Local Linux Workstation

```mermaid
flowchart TB
  subgraph Cloud["Cloudflare — 24/7 Always-On Control Plane & WM"]
    Orch["Cloud Orchestrator (Workers + Durable Objects + Cron)<br/>• Per-schedule ON/OFF + Run-Now · Stall Watchdogs · Compute Cap & ROAS Breakers<br/>• Gmail/WhatsApp/Marketplace Webhooks · 24/7 E2B MicroVM Dispatcher<br/>• 3-Tier Notification Router & Executive Digest Builder"]
    API["WM REST API (Hono + Zod · 25 Drizzle Tables)"]
    D1[("D1 SQLite<br/>(Pipeline, Charter, Constraints,<br/>Stalls, Studio Library, Ops Ledger)")]
    R2A[("R2 Primary (Versioned Artifacts)")]
    R2B[("R2 Backup (Nightly Cron)")]
    Bot["Telegram / WhatsApp CEO Bot<br/>P0 Inline Approve/Redirect/Pause/Jump-In<br/>+ Morning/Evening P1 Digest"]
    Orch <--> API
    API --> D1
    API --> R2A
    API -. "Nightly Cron" .-> R2B
    Orch <--> Bot
  end

  subgraph RemoteVM["E2B Desktop MicroVMs (Pluggable ComputerProvider)"]
    VM["Ephemeral Firecracker Linux + Chromium<br/>• Runs 24/7 within Compute Cap even while laptop sleeps<br/>• Interactive noVNC stream for Take Over · Destroyed post-run"]
  end

  subgraph Laptop["Your Linux Workstation (Arch/Fedora — Awake)"]
    Electron["Electron App (React + ayati-v1 UI · Close-to-Tray · Keychain · Local WebContentsViews)"]
    Daemon["Nirmaan Daemon (Separate Node Process)<br/>Human-Like Async Scheduler · 3-Layer Harness/Computer Engine · Auto-Fallback<br/>Tool Gateway · MCP Host · Stall Watchdog · Outbox Sync · Wi-Fi QR Uploader"]
    Toolchain["Headless Toolchain + Native App File-Watcher<br/>build123d · KiCad · Blender · FFmpeg · FreeCAD<br/>OrcaSlicer · CalculiX · Typst/WeasyPrint · Sharp"]
    Electron <-->|"Typed Preload + Zod IPC"| Daemon
    Daemon <--> Toolchain
  end

  Orch -->|"24/7 E2B task dispatch"| VM
  Daemon <-->|"HTTPS · Hashed Device Token · Idempotency-Key"| API
  Daemon <-->|"Hybrid Mode: local subscription CLI driving E2B tools"| VM
  Daemon -. "Nightly local backup pull" .-> R2B
```

### 5.2 3-Layer Execution Stack + Human-Like Async Agents + Zero-Evasion Browsers
- **Layer 1 (Agent):** Portable `agent.yaml`, `role.md`, `skills/*/SKILL.md`, capability permission map, MCP bindings — backed up to Cloud WM.
- **Layer 2 (Harness + Auto-Fallback):** Normalized `HarnessAdapter` (T3 Code / ACP model) supporting **Claude Code CLI** (`stream-json`/ACP), **Codex CLI** (`app-server`/`codex-acp`), **Gemini CLI** (`--acp`), **Antigravity CLI (`agy`)**, and **OpenCode + Pi API** (`OpenRouter` / `Fireworks`). Automatic checkpoint + continuation on the next configured harness if a subscription hits a usage cap. Built-in unconstrained harness tools disabled so all calls pass through Nirmaan's **Tool Gateway**.
- **Layer 3 (Pluggable `ComputerProvider`):** `LocalLaptopProvider` (`bubblewrap` sandbox + Electron `WebContentsView` + local Toolchain) and `E2BProvider` (`@e2b/desktop`, destroyed immediately post-run; easy to swap to Daytona/Modal/Fly/self-hosted later). Supports **Hybrid Mode** (subscription CLI runs safely on laptop inside `bwrap` while driving remote E2B tools so OAuth tokens never leave your machine!).
- **Human-Like Async Agents:** Every agent pairs a **fast always-responsive Front-Desk loop** with **0..N concurrent Background Tasks** so agents never lock up during 30-minute scans or renders.
- **Dual-Mode Live Browser (ZERO Evasion):** Laptop Electron `WebContentsView` (clean CDP) + E2B Desktop interactive noVNC stream. Ported `ocean-v1` `challenge.ts` + 1-hit origin lock → pauses on CAPTCHA/login → P0 alert → **Take over → Hand back** → unlocks & resumes. Strictly zero `AutomationControlled`, UA/Client-Hint, or Bézier mouse faking.

### 5.3 Headless Product-Engineering Toolchain Manager
Curated headless tools exposed via `mcp-servers/toolchain`: **`build123d`** (generic dynamic-parameter Python CAD + OCCT metrics), **`KiCad`** (`kicad-cli` schematics/PCB/ERC/DRC/Gerbers/3D STEP), **Headless `Blender`** (`bpy` exact-geometry PBR renders, exploded views, 360° turntables), **`FFmpeg`** (product reels/videos), **`OrcaSlicer`/`PrusaSlicer` CLI**, **`FreeCAD`**, **`CalculiX`**, **`Typst`/`WeasyPrint`** (India Legal Metrology MRP, BIS/FSSAI, EAN-13/QR, manuals, RFQ/QC PDFs, SVG box/insert dielines), **`Sharp` + SVG / `Pillow`**, **`ExcelJS`** + India GST/HSN DB. Agents install extra open-source tools freely inside disposable E2B VMs or via `Wait for Me` on laptop; 1-click **"Open in native app"** (`FreeCAD`, `KiCad`, `Blender`, `OrcaSlicer`, `Inkscape`) auto-imports saves as a new revision (locked as a Founder Constraint!).

---

## 6. Cloud Work Management (WM) — 25-Table Schema on Cloudflare

Hosted on **Cloudflare Workers + D1 (Drizzle ORM) + R2 (primary + nightly backup bucket)**. All tables use ULIDs, optimistic `version`, soft delete (`deleted_at`), `actor_type`/`actor_id`, and atomic D1 `batch()` activity logging:

- **Governance, Charter & Velocity (5):** `company_charter` (3-preset slider, per-gate overrides, financial/margin/ROAS/±% price/compute cap rules, approved templates), `directives`, `triggers_schedules` (per-schedule ON/OFF, frequency, manual `Run Now`), `notifications_digest` (3-tier P0/P1/P2 router + Telegram/WhatsApp sync + Executive Digest), `stall_alerts` (velocity watchdog events, what was tried, exact Jump-In surface link).
- **Core Pipeline & Human-AI Relay (13):** `products` (with `parent_product_id` for v2 spawns), `stage_templates`, `stages`, `rounds`, `tasks` (concurrent async jobs + universal `delegation_policy`), `runs`, `artifacts` (versioned R2), `annotations` (3D CAD pins, image pins, report highlights), `founder_constraints` (locked manual edits preserved by agents on Hand Back), `dossiers`, `handoffs`, `decisions` (10-second Decision Cards), `guidance`.
- **Inter-Agent & Safety Governance (3):** `actions` (Tool Gateway inbox with exact payload, idempotency key, 7-day expiry), `change_requests` (1-tap founder approval + auto stale downstream marking), `consults` (1-tap cross-department approval).
- **Cloud Studio Library (2):** `studio_vendors` & `vendor_contacts` + `studio_materials` (shared across all products).
- **Post-Launch Operations (3):** `inventory_skus`, `shipments`, `ledger_entries` (GST/settlements/CA P&L).
- **Audit, Backup & Auth:** `activity`, `agents_backup`, `devices`, `setup_codes` (one-time setup code → SHA-256 device token), `idempotency_keys`.

---

## 7. CEO Cockpit, Surfaces & UI/UX Blueprint

Built directly in **React + TypeScript + Vite + Tailwind** using **`ayati-v1` tokens** (quiet grey rail, single rounded white work frame with 12px inset & 18px radius, flat rows, system light/dark theme, comfortable default + **Compact density toggle**, tabular monospace numbers, `Ctrl+K` Command Palette + `J`/`K`/`A`/`M`/`E`/`T` hotkeys):

- **Work (Opens on Company Pulse / CEO Cockpit):**
  - Top **Director's Directive** bar · **3-Preset Autonomy Slider** (`Cautious 70%` / `Balanced 90%` / `High-Auto 95%`) · **Global Pause** · Schedule ON/OFF & **"Run Now"** strip.
  - **The 10% Waiting Queue:** Grouped into *Stalled — Needs Your Help (1-Click Jump-In)* · *Greenlights & Stage Gates* · *Inter-Agent Requests* · *Actions / Compute Caps* · *Your Hands (Physical)* (2-minute checklists + **Local Wi-Fi QR phone photo upload**). Every card is a **10-Second Decision Card** (*What · Why · ₹/Time Impact · Approve / Redirect / Jump In / Undo*).
  - **"While You Were Away" Executive Digest** (P1 morning/evening; P0 instant Desktop + Telegram/WhatsApp; P2 silent Activity).
  - **All-Products Studio Portfolio Matrix** + **Studio Library** drawer + calm **Live Flow** radar (all 12 agents across 5 divisions).
  - **Zoom In → Single-Product Workspace:** Simple New Product modal (or your own direct pitch), stage pipeline, 6 tabs, **Rich Visual Diffs** (image swipe slider, text diff, sheet deltas, 3D ghost overlay), **Direct Inline Annotations**, **Step In / Hand Back** banner with locked **Founder Constraints**, and **Inline Editing Everywhere**.
- **Agents:** Grouped cleanly by the **5 Divisions** (12 agents; dormant agents clearly badged *Standby — ₹0*) → **Async Agent Page** (45/55 split: Active Tasks strip, Milestone + **Live Inspector** toggle, Always-Open Guidance bar, manual controls, Skills, Tools, Settings · Dynamic Right Panel).
- **Activity:** `Needs me` (+ `Stalled` & `Your Hands` lanes), `Timeline` (P0/P1/P2), `Runs`, `Costs & Compute Cap`, `Live Flow`.
- **Surfaces (4 Built-In Co-Editing Studios):** **CAD Studio** (Three.js + click-to-measure + 3D pins + ghost diff + dynamic sliders + `build123d`/`KiCad` drawer + Founder Constraint locks + native app launcher) · **Drawing** (2D sketch + CAD ortho SVGs + Maya's dielines & India compliance PDFs) · **Board** (references & Blender renders) · **Imaging Studio** (Layers left · Interactive Konva canvas + Live Amazon.in/Flipkart/Instagram/A+ Preview center · Sharp/SVG/AI/Blender Code Drawer right).
- **Settings:** WM Pairing · Company Charter & 3-Preset Autonomy · Schedules · Telegram/WhatsApp CEO Bot · Backups & Restore Drill · Harnesses & Fallback · Computers (Local `bwrap` + E2B) · Headless Toolchain · Search (Exa/Parallel) · Outreach (Gmail/WhatsApp) · Channels · Theme & Density.
