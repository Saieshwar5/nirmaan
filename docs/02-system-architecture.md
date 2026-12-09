# 02 — System Architecture

## 1\. Overview: local-first, with a hosted work management system

```
┌──────────────────────────── OWNER'S LAPTOP ─────────────────────────────┐
│                                                                          │
│  Electron app (React UI)   ◄──IPC──►   Agent daemon (separate process)   │
│  Work · Agents · Activity                ├─ Scheduler / run supervisor   │
│  Surfaces · Settings                     ├─ Agent runtimes (CLI / API)   │
│        │                                 ├─ MCP host (tools)             │
│        │                                 ├─ Outbox sync (SQLite)         │
│        │                                 └─ Product working folders      │
│        │                                                                 │
│  Embedded agent browsers (one per agent, Electron WebContentsView)       │
│  CAD worker (Python, build123d) · other local tools                      │
└────────┬─────────────────────────────────────────────────────────────────┘
         │ HTTPS (device token)
         ▼
┌──────────────────────────── CLOUD (small, cheap) ───────────────────────┐
│  WM API (TypeScript, Hono)  →  WM database  →  backups (point-in-time +  │
│                             →  artifact file storage (versioned)  nightly)│
└──────────────────────────────────────────────────────────────────────────┘
         ▲
         │ (optional) phone browser: Work + Needs me only
```

## 2\. What runs where

| Cloud (WM) — source of truth | Laptop |
| :---- | :---- |
| Products, stages, rounds | Electron app UI |
| Owner decisions (approve / request more / reject / send back) | Agent daemon, agent processes (Claude Code / Codex / agy / Gemini CLIs or API models) |
| Dossiers, handoffs, consults, change requests | Embedded agent browsers and their login sessions |
| Approved and in-progress artifacts (files, images, CAD, quotes, reports) | CAD worker, MCP servers, local tools |
| Activity log (summaries of runs, tool calls, costs) | Full raw run logs, scratch files, caches |
| Approval inbox ("Needs me") | Secrets: API keys and passwords, kept in the OS keychain |
| Backup copy of agent definitions (agent.yaml, skills) | Working copy of agent definitions |

**Why:** the owner wants to never lose product data by mistake. The WM holds the irreplaceable data, so it lives in the cloud with backups. Heavy, interactive and secret-holding parts stay local. That makes it cheaper, keeps it private, and lets them use local subscriptions and tools.

**Rule:** a piece of work only counts once it is saved in the WM. If the laptop dies, reinstall the app, log in, and every product, decision and approved artifact is still there. Only in-progress runs and scratch files are lost.

## 3\. The Electron app

### 3.1 Why Electron

| Need | Why Electron fits |
| :---- | :---- |
| A browser on the right of each agent page, controlled by the agent | `WebContentsView` embeds Chromium. Control it through the Chrome DevTools Protocol (`webContents.debugger`), or Playwright `connectOverCDP`. |
| The owner takes over on a CAPTCHA or login | It is the same visible view. The owner just clicks into it. |
| Starting local CLIs, the CAD worker and MCP servers | Node `child_process` / `utilityProcess` |
| Background running, tray, notifications | Built in |
| Reusing a React UI | The renderer is a normal React/Vite app |
| Owner experience | The owner has already built Electron apps (ayati-desktop, perpetual-v1, ocean-v1) |

**Alternatives considered:**

- **Tauri** uses the system webview, which makes an embedded, CDP-controllable Chromium per agent much harder. Rejected.  
- **Pure web app** can't embed and drive a real browser or start local tools. Rejected.

### 3.2 Process model

| Process | Responsibility | Notes |
| :---- | :---- | :---- |
| **Main** | Windows, tray, menus, `WebContentsView`s for agent browsers, keychain (`safeStorage`), IPC routing, starting and reconnecting the daemon | Small and stable |
| **Preload** | A small typed bridge (`window.nirmaan.*`) between renderer and main | Uses `contextBridge` only |
| **Renderer** | The React UI | No Node access |
| **Agent daemon** | Scheduler, run supervisor, agent runtimes, MCP host, outbox sync, local SQLite | A **separate long-lived Node process**. It survives UI crashes and window closes. Reconnects on window reopen, a pattern already in ayati-desktop. |
| **Agent browser views** | One `WebContentsView` per browser-using agent, each with its own persistent `partition` (`persist:agent-research`, …) | Separate cookies and logins per agent, and separate from the owner's personal browser |
| **CAD worker** | Python process running build123d. Compiles CAD scripts, exports STEP/STL/3MF/SVG and measures geometry. | Started by the daemon and called through an MCP server |
| **MCP servers** | Tools: browser, product files, CAD, email, sheets, search… | Started by the daemon per agent, with limited permissions |

### 3.3 How an agent controls the embedded browser

- **Option A (preferred):** main attaches `webContents.debugger` (CDP) to the agent's `WebContentsView` and exposes a small browser-control API over IPC to the daemon. A **browser MCP server** in the daemon turns those calls into tools such as `navigate`, `click`, `type`, `read_page`, `screenshot` and `extract`.  
- **Option B:** start Electron with a remote debugging port bound to localhost only, and let Playwright `connectOverCDP` attach to the specific target. This is more mature tooling, but the attach logic needs care.  
- In both options the view stays **visible in the agent page**. A badge shows "Agent controlling" or "You're controlling", and **Take over** pauses the agent's input.  
- **Reuse:** the owner's **ocean-v1** repo already implements an agent UI with a browser on the right. Its approach should be studied and reused once the repo is attached to the project.

### 3.4 Electron security baseline

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` for the renderer and all browser views.  
- A strict, typed preload API with no generic `ipcRenderer` exposure. Every IPC payload is validated with Zod in main.  
- No remote content in privileged windows. Agent browser views get no preload.  
- Secrets live in the OS keychain via `safeStorage` and are never sent to the renderer or to agent prompts.  
- The remote debugging port, if used, binds to `127.0.0.1` only.  
- Auto-update is signed (later).

## 4\. The hosted WM

### 4.1 Hosting options

| Option | Approx. cost | Pros | Cons |
| :---- | :---- | :---- | :---- |
| **A. Cloudflare Workers \+ D1 (SQLite) \+ R2** (preferred) | Free tier up to a few USD/month | No server to maintain. D1 Time Travel gives point-in-time restore (about 30 days). R2 has no egress fees. | Workers runtime limits. Tied to the Cloudflare platform. |
| B. Small VPS (Hetzner / DigitalOcean, about USD 5\) \+ SQLite \+ Litestream → R2 | About USD 5 | Ordinary Node server, full control, continuous replication | Patching and maintenance |
| C. Supabase / Neon Postgres \+ R2 | Free up to USD 25 | Managed Postgres | Free tiers pause or limit usage. Heavier than needed. |

The WM API is written in **TypeScript with Hono** and **Zod** schemas, so the same code runs on Cloudflare Workers or on Node. That keeps a move from A to B easy.

### 4.2 Authentication (single owner)

- **Desktop:** a long-lived **device token**, issued once after login and stored with Electron `safeStorage`. It can be revoked per device.  
- **Web/phone (optional):** passkey login or Cloudflare Access, with an HttpOnly, Secure, SameSite session cookie. No tokens in JavaScript-readable storage.  
- Every API request is authorized on the server. There is only one owner, but the API is on the internet.

### 4.3 Backups (required)

1. Provider point-in-time restore (D1 Time Travel or Litestream).  
2. **Nightly export** (DB dump \+ artifact manifest) to a second location, such as a separate R2 bucket or account, **plus** a copy pulled to the laptop.  
3. Artifact storage with versioning / soft delete.  
4. Soft delete everywhere in the app. Products are archived, not deleted.  
5. A **monthly restore test**. Settings shows "last backup" and "last restore test".

Hosting is not a backup. Hosting protects against losing the laptop. Backups protect against mistakes, bugs, bad migrations and provider problems.

## 5\. Sync between laptop and WM

- The daemon never waits on the network. Results go to a **local outbox** (SQLite) first and are then pushed to the WM, with retries and backoff.  
- Every write carries an **idempotency key**, so retries can't create duplicates.  
- **Artifact upload:**  
  1. Ask the WM for a short-lived signed upload URL.  
  2. Upload the file directly to storage.  
  3. Confirm it with the WM, which attaches it to the round.  
- The local cache holds recent WM data for fast UI and offline reading. The UI shows "offline · N changes waiting".  
- **Conflicts:** rare, since there is one user. Records carry a `version`. On a conflict, for example the owner editing the dossier on the phone while an agent updates it, both versions are kept and the owner picks one.  
- The WM never calls the laptop. The laptop polls, or holds a light event stream (SSE), for changes made from the phone, such as approvals.

## 6\. Local file layout

```
~/Nirmaan/
  agents/                 # agent definitions (also backed up to WM)
    research/ agent.yaml, avatar.png, skills/<skill>/SKILL.md
    ...
  products/
    <product-slug>/
      research/           # working files for the stage
      design/             # CAD scripts, exports, renders
      procurement/
      finance/
      marketing/
  data/
    nirmaan.sqlite        # local cache + outbox + run index
    runs/<run-id>/        # raw logs, transcripts, screenshots
  browser-profiles/       # Electron partitions per agent
```

## 7\. Failure handling

| Failure | Behaviour |
| :---- | :---- |
| Laptop offline | Agents keep working where possible. Results queue in the outbox. The UI shows offline status. |
| UI crash or window closed | The daemon keeps running, and the UI reconnects on reopen |
| Daemon crash | Main restarts it. Interrupted runs are marked "interrupted" with the last checkpoint, and the owner can resume or restart them. |
| Agent stuck or looping | A per-round budget (time and cost) stops it, and a "needs you" item is created |
| Site shows a CAPTCHA or login | The run pauses, a "Needs me" item is created, and the owner takes over in the visible browser |
| WM API error | Retry with backoff. After repeated failure, show an error with context. Never drop data. |
| Laptop lost | Reinstall, log in, and data restores from the WM. Agent definitions restore from the WM backup. |

