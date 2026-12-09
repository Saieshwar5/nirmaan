# 06 — UI and Design System

## 1\. Visual direction

Nirmaan borrows the **ayati-v1 / Cuckoo design system**: calm, simple and beautiful, built for one person.

| Rule | Detail |
| :---- | :---- |
| Shell | A **quiet grey navigation rail** on the light grey outer canvas (no capsule, border or shadow). The selected item uses a graphite tile. |
| Work frame | All page content sits inside **one rounded white surface**: 12 px inset on desktop, **18 px radius**, soft shadow (light: `0 8px 24px` ink at 10%; dark: black at 32%). On phones: 6 px inset, 14 px radius. |
| Meaning of colour | Grey outside \= global navigation. White inside \= the current page. |
| Tokens | `--canvas` (outer), `--surface` (work area), `--soft` (subtle inset/search/hover), `--selection` (selected), `--muted` (\#5F6670 meta text), `--raised` (raised boxes) |
| Borders | `--border` (\#E5E7EA) for rows and dividers, `--border-panel` (\#D1D6DD) for bordered panels and tiles, `--border-control` (\#AEB8C5) for inputs and outlined buttons. Always 1 px. |
| Hierarchy | Spacing, type, alignment and thin dividers first. Avoid boxes inside boxes. |
| Lists | **Flat rows** for agents, products and activity. Bordered panels only where they help (review cards, artifact tiles). |
| Actions | Dark filled primary buttons, borderless icon buttons, soft search fields, pale grey selection and hover |
| Status colours | Small and meaningful, always paired with text: blue \= working, amber \= needs you, green \= done, red \= failed or stale, grey \= idle |
| Themes | Light and dark, both fully supported |
| Accessibility | Keyboard navigation, visible 2 px focus outline, accessible names, modal focus restoration, reduced-motion support, 4.5:1+ contrast |
| Type | Inter (or system UI), comfortable sizes, modest padding, no oversized headers |

## 2\. Navigation rail

`Work · Agents · Activity · Surfaces` at the top, `Settings` and the owner avatar at the bottom.

- **Work** shows a count of products waiting on review.  
- **Activity** shows the "Needs me" count.  
- **There is no Chat page.**

## 3\. Work page

```
┌rail┐┌──────────────────────────── white work frame ─────────────────────────────┐
│Work││ Products      🔍 │ Induction cooktop                         │ Needs me (3) │
│Agnt││ ● Cooktop        │ [Research✓][Design✓][Procure✓][FINANCE][Mktg🔒][Launch🔒]│
│Actv││ ● Desk lamp      │ Overview · Rounds · Artifacts · Dossier · Handoff · Activity │
│Surf││ ● Bottle         │ ┌ Finance · Round 1 — Landed cost & pricing ────┐│ • Approve RFQ│
│    ││ + New product    │ │ summary · key numbers · criteria checklist    ││ • Login      │
│    ││                  │ │ artifacts: cost-model.xlsx, vendor-quotes.pdf ││   needed     │
│Sett││                  │ │ [Approve → Marketing] [Request more] [Send back]││ • Budget   │
└────┘└────────────────────────────────────────────────────────────────────────────┘
```

| Area | Content |
| :---- | :---- |
| Product list (left, \~260 px) | Search, products with a status dot and the current stage, "+ New product" |
| Stage pipeline (top) | One step per stage: done ✓, current (highlighted), waiting on you, locked, stale ⚠, skipped |
| Stage tabs | **Overview** (latest summary \+ review gate), **Rounds** (history with decisions), **Artifacts** (grouped by round, with previews and versions), **Dossier**, **Handoff**, **Activity** |
| Review gate | Summary, acceptance checklist, cost and time, artifacts, then **Approve → next**, **Request more** (note box), **Reject & redirect**, **Send back to…** |
| Needs me (right, \~300 px, collapsible) | All pending reviews, actions, questions, blocked runs and change requests |
| New product | A short dialog: name, one-line idea, target customer, target price, research question |

## 4\. Agents page

### 4.1 Agents list

Six flat rows or cards with: avatar, name, role, status (Idle / Running · 12 min / Waiting on you / Blocked / Paused), current product and stage, today's cost. Clicking one opens the agent page.

### 4.2 Agent page (each agent has its own)

```
┌rail┐┌─────────────────────────── white work frame ────────────────────────────┐
│    ││ (owl) Mira — Research   ● Running · 12 min   [Pause][Stop]               │
│    ││ Run · Queue · Skills · Tools · Settings  │ ◀ ▶ ⟳ [ url ...........] Agent ●│
│    ││ ┌ Current task ────────────────────────┐ │                                │
│    ││ │ Cooktop — competitor scan, Round 2   │ │     LIVE EMBEDDED BROWSER      │
│    ││ └──────────────────────────────────────┘ │   (agent controlling / you)   │
│    ││ Run timeline                             │                                │
│    ││ ✓ Searched marketplaces        10:04     │                                │
│    ││ ✓ Opened 14 product pages      10:06     │                                │
│    ││ ◉ Extracting specs & prices              │                                │
│    ││ ⚠ Waiting: login required [Take over]    │                                │
│    ││ [ Add guidance for this task…        ⏎ ] │                                │
└────┘└──────────────────────────────────────────────────────────────────────────┘
```

| Part | Detail |
| :---- | :---- |
| Header | Avatar, name, role, status pill, elapsed time, Pause / Resume / Stop |
| **Run** tab | Current task card (product, stage, round, brief link). A live **timeline** of steps and tool calls (expandable to show inputs, outputs and screenshots). Artifacts produced so far. Cost and time. |
| **Queue** tab | Upcoming tasks for this agent across products. Reorder, pause or remove. |
| **Skills** tab | List of SKILL.md files: view, edit, enable/disable, add a new skill |
| **Tools** tab | MCP servers and capabilities, each set to Allowed / Ask / Never |
| **Settings** tab | Name, avatar, runtime/model, budget, browser profile (clear session), role prompt |
| Guidance box | "Add guidance for this task…". Attached to the current round, **not a chat**. |
| **Right panel** | Depends on the agent: **live browser** (Research, Procurement, Marketing), **CAD viewport** (Design), **check report** (Design Checker), **cost model sheet** (Finance) |
| Browser controls | Back/forward/reload, URL, badge "Agent controlling" / "You're controlling", **Take over** / **Hand back** |
| Async | Agents keep working when their page is closed. The browser keeps running in the background and is only shown when the page is open. |
| Resizable split | Default 45 / 55\. Remembered per agent. |

The owner's **ocean-v1** project has a UI of this kind (agent work on the left, browser on the right). Nirmaan's agent page should follow its layout and interactions once that repo is reviewed.

## 5\. Activity page

| Part | Detail |
| :---- | :---- |
| Tabs | **Needs me** (approvals inbox) · **Timeline** · **Runs** · **Costs** |
| Needs me | Actions (email/WhatsApp drafts, listings, ad spend, budget releases, paid data), round reviews, agent questions, blocked runs (CAPTCHA/login), change requests. Each has **Approve / Edit / Reject** or **Open**. |
| Timeline | All events across agents and products. Filters: agent, product, stage, type, "failed". Paginated. |
| Runs | Each run: agent, product/stage/round, duration, cost, status. Opens a run detail with the full log, tool calls and screenshots. |
| Costs | Per agent, per product, per day. Budget usage. |

## 6\. Surfaces page

Design tools where the owner builds **together with the agents**. Each surface opens **in the context of a product** and saves its output as an artifact in the current Design round.

| Surface | Purpose | Notes |
| :---- | :---- | :---- |
| **CAD Studio** | Parametric 3D parts and assemblies (build123d) | Reuses the CadViewport idea from cuckoo-workspace: viewport, feature tree, parameters panel, revision history, measurements, exports. The Design agent's edits appear live. |
| **Drawing** | Sketches and 2D dimensioned drawings | The owner sketches on top of a model or a blank sheet. The agent reads the sketches with vision. |
| **Board** | Mood boards, references, packaging and listing layouts | Shared by Research (references), Design and Marketing |
| Later | Sheets (costing), Packaging/Label editor, Photo studio | Only when needed |

## 7\. Settings

Connection to the WM and devices, backup status ("last backup 2 h ago · last restore test 12 days ago"), runtimes and API keys (stored in the keychain), browser profiles, MCP servers, theme, notifications, data export.

## 8\. Empty, loading and error states

- **Empty:** a short sentence plus one action, e.g. "No products yet — New product".  
- **Loading:** skeleton rows. Never block the whole screen.  
- **Offline:** a thin banner, "Offline · 3 changes waiting to sync", with Retry.  
- **Errors:** what failed and what to do next, without exposing secrets.

## 9\. Mockups

These are illustrative only, not final designs. They are stored in the `images` folder:

- `work_finance_gate.jpg`: the Work page at the Finance review gate  
- `agent_page_browser.jpg`: the Research agent page with the live browser on the right  
- `product_stage_page.jpg`, `work_project_board.jpg`, `cad_studio_surface.jpg`: earlier explorations (some labels outdated)

## 10\. Frontend engineering rules (from the AGENTS.md guidelines)

- React \+ TypeScript \+ Vite. Group code by feature (`features/work`, `features/agents`, `features/activity`, `features/surfaces`, `features/settings`).  
- Keep temporary state local. Derive computed values during render. Use stable IDs as list keys.  
- Typed API boundary (shared Zod schemas). Fetch independent data in parallel. Cancel or ignore stale responses.  
- Mutations only from explicit user actions. Guard against double submission, show pending/success/failure, and keep drafts on failure.  
- Effects only for external systems (streams, IPC, timers), always with cleanup. Strict Mode on.  
- Isolate frequent run-timeline updates to the agent page. Don't re-render the whole app on each event.  
- Lazy-load Surfaces (CAD viewport, drawing) and paginate Activity.  
- Files of 500 lines or fewer.