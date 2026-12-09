# 08 — Tech Stack, Repo Structure and Open-Source References

## 1\. Tech stack

| Layer | Choice | Why |
| :---- | :---- | :---- |
| Language | **TypeScript** everywhere except the CAD worker (Python) | One language for app, daemon and API. Shared types. |
| Desktop | **Electron** \+ electron-builder | Embedded controllable Chromium, local processes, tray. The owner has prior experience. |
| UI | **React \+ Vite \+ Tailwind CSS**, ayati design tokens | Familiar, fast. Matches the existing design system. |
| UI primitives | Radix UI (or similar accessible headless components) for dialogs, menus, tabs | Accessibility without building it ourselves. To be verified before adoption. |
| Server data in UI | Start with small typed hooks. Adopt **TanStack Query** if caching and invalidation become substantial. | Avoid a bespoke cache |
| Validation | **Zod** shared schemas (`packages/shared`) | One contract for API, daemon, UI and IPC |
| WM API | **Hono** (runs on Cloudflare Workers and Node) | Small, fast, portable |
| WM database | **Cloudflare D1** (SQLite) or SQLite \+ Litestream on a VPS. Use **Drizzle ORM** for schema and migrations. | Cheap, simple, point-in-time restore |
| File storage | **Cloudflare R2** (S3 API) | Cheap, no egress fees, versioning/soft delete via lifecycle rules |
| Local DB | **SQLite** (better-sqlite3) in the daemon | Cache, outbox, run index |
| Agent runtimes | Claude Code CLI, Codex CLI, agy / Gemini CLI, plus direct model APIs | Use existing subscriptions on the laptop |
| Tools protocol | **MCP** (Model Context Protocol), official TypeScript SDK | Standard. Works across all runtimes. |
| Browser control | Electron `WebContentsView` \+ CDP (`webContents.debugger`), or Playwright `connectOverCDP` | The agent drives a visible, embedded browser |
| CAD | **build123d** (Python, OCCT) in a local worker. Viewer in React (three.js). | Real parametric CAD, STEP export |
| Sandboxing | **bubblewrap** on Linux | Already proven in cuckoo-workspace's runner |
| Testing | Vitest (unit), Playwright (UI/e2e), real integration checks for dependencies | Test according to risk |
| Package manager | pnpm workspaces | Monorepo |

## 2\. Repository structure (`nirmaan-v1`)

```
nirmaan-v1/
  AGENTS.md                      # coding rules (adapted from ayati-v1)
  README.md
  docs/                          # these project documents, implementation-status.md, decisions/
  apps/
    desktop/                     # Electron main + preload
      src/main/                  # windows, tray, browser views, daemon supervisor, IPC router, keychain
      src/preload/               # typed bridge
    web/                         # React UI (renderer) — also builds the optional phone PWA
      src/features/work/
      src/features/agents/
      src/features/activity/
      src/features/surfaces/
      src/features/settings/
      src/shell/                 # rail, frame, theme
    daemon/                      # agent daemon
      src/scheduler/
      src/runtimes/              # claude-cli, codex-cli, agy-cli, api adapters
      src/gateway/               # permissions, actions, secrets
      src/mcp-host/
      src/sync/                  # outbox, WM client, changes feed
      src/storage/               # local SQLite
    wm-api/                      # hosted WM (Hono + Drizzle)
      src/routes/
      src/db/
      migrations/
  packages/
    shared/                      # Zod schemas, types, constants
    mcp-servers/
      browser/                   # controls agent browser views via the desktop app
      product-files/
      wm/                        # read dossier, add artifacts, consults, change requests
      sheet/                     # Finance cost model
  workers/
    cad/                         # Python build123d worker
  agents/                        # default agent definitions (copied to ~/Nirmaan/agents on first run)
    research/ design/ design-checker/ procurement/ finance/ marketing/
  scripts/
    check-file-lines.sh
```

## 3\. What to reuse from earlier projects

| From | Reuse |
| :---- | :---- |
| cuckoo-workspace | The CadViewport and CAD Studio layout ideas, the `runner.ts` approach (CLI execution \+ bwrap), the Zod shared schema pattern, the "Needs me" and Activity concepts |
| ayati-v1 | The design system (tokens, rail \+ frame, rows, themes), AGENTS.md coding rules, agent avatar style |
| ayati-desktop (ayati-a1) | The Electron daemon client \+ reconnect \+ tray \+ window manager pattern |
| perpetual-v1 desktop | electron-builder packaging, bwrap sandbox setup |
| **ocean-v1** | **Agent UI with a browser on the right, and agent behaviour.** To be reviewed once the repo is attached. |

## 4\. Open-source work management systems reviewed

| Project | License | Weight | Verdict |
| :---- | :---- | :---- | :---- |
| **Paperclip** (paperclipai/paperclip) | MIT | Node \+ React | **Closest to Nirmaan's idea, and the one to study closely.** Tasks with approvals and review gates, agent profiles, skills (Skill Studio), MCP actions with Allowed / Ask first / Off, budgets, heartbeats, artifacts, adapters for Claude Code / Codex / Gemini / agy. Borrow concepts, and code where it fits (MIT). It is built for an "AI company org chart", not a product pipeline. |
| **Plane** | AGPL-3.0 (MCP server MIT) | Heavy: about 8 services (Next.js, Django, Celery, Postgres, Redis, RabbitMQ, MinIO…) | Great **UX reference**. Too heavy and costly to host cheaply. AGPL is a problem if embedded or modified in the product. |
| **Vikunja** | AGPL-3.0 | Light: one Go binary \+ SQLite | Cheap, with a good API, but generic to-do/kanban. Stages, rounds and gates would be awkward. AGPL. |
| **Vibe Kanban** (BloopAI) | Apache-2.0 | Rust \+ React | Kanban for coding agents, with good "task ↔ agent run" ideas. Being wound down and handed to the community. |
| **OpenProject** | GPL-3.0 | Heavy (Rails) | Gantt charts and classic project management. Not a fit. |
| **Planka** | "Fair-code" license | Light | Not OSI open source anymore. Avoid as a base. |
| **Focalboard** | MIT/AGPL | — | Maintenance mode. Avoid. |
| Kanboard, Leantime, Taiga, Huly, Backlog.md, Archon | various | — | Not evaluated in depth |

**Decision: build our own small WM.** Nirmaan's core model (product → stages → rounds → gates → handoffs → send-backs) is specific and small, about 15 tables. Borrow agent ideas from Paperclip and look and feel from Linear and Plane.

## 5\. Dependency rules

- Prefer stable, maintained libraries that make Nirmaan simpler.  
- For important dependencies (MCP SDK, build123d, Hono/D1, Electron CDP control), do a **small real integration check** and record the tested version and limits in `docs/decisions/`.  
- Check licence compatibility before copying code (MIT/Apache fine. AGPL avoided in the product).  
- Keep lockfiles committed.