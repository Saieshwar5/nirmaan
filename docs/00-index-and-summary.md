# Nirmaan — Project Index and Summary

**Nirmaan** (Sanskrit/Hindi: "making, building") is a single-user, local-first studio. A team of AI agents takes a physical product from an idea to the market, with the owner approving every stage.

- **Status:** Design complete, nothing built yet. New project, started from scratch.  
- **Owner / only user:** Saieshwar  
- **Planned repository:** `Saieshwar5/nirmaan-v1` (not created yet)  
- **Written:** December 2026

---

## 1\. Nirmaan in one paragraph

Nirmaan is a desktop app (Electron) that runs on the owner's laptop. Each **product** moves through **stages**: Research → Design & Development → Procurement → Finance → Marketing & Sales → Launch & Feedback. **One specialist agent owns each stage**, and each agent has its own name, avatar, skills, tools and its own page in the app. The owner briefs an agent, reviews what it produced, and then does one of three things:

- **Approves** it, and the product moves to the next stage.  
- **Asks for more**, and the agent does another round.  
- **Rejects and redirects** it.

Work can also be **sent back** to an earlier stage, and an agent can **consult** another stage. Only the **work management system (WM)** is hosted in the cloud, so products, decisions and approved artifacts are never lost. Everything else runs on the laptop: agents, browsers, CAD and design tools.

## 2\. The documents

| \# | Document | What it covers |
| :---- | :---- | :---- |
| 00 | Index and Summary | This page |
| 01 | Vision, Scope and Principles | Why Nirmaan exists, who it is for, goals, non-goals, product principles |
| 02 | System Architecture | Local-first design, what runs in the cloud vs the laptop, Electron process model, sync, hosting, backups |
| 03 | Work Management System | Data model, stages, rounds, gates, send-backs, consults, API, sync rules |
| 04 | Agents — Framework | How agents are defined, run, scheduled, given tools and skills, and supervised |
| 05 | Agents — The Six Agents | Detailed spec of each agent: role, skills, tools, outputs, approvals |
| 06 | UI and Design System | Pages, layouts, agent page with right-side browser, visual style, mockups |
| 07 | Safety, Permissions and Browser Policy | What agents can and can't do, the approval inbox, how the browser is used |
| 08 | Tech Stack, Repo Structure and Open-Source References | Technology choices, monorepo layout, libraries, what to borrow from other projects |
| 09 | Roadmap and Phase 1 Build Plan | Phases with acceptance criteria and a detailed Phase 1 task list |
| 10 | Decisions Log and Open Questions | Decisions already made with reasons, and the questions still open |
| images/ | Mockups | Illustrative UI mockups (not final designs) |

## 3\. Key decisions at a glance

| Topic | Decision |
| :---- | :---- |
| Users | **One user only** (the owner). No teams, no RBAC, no Slack-style channels. |
| Chat | **No chat page.** You guide an agent from the task itself, so every instruction is tied to a product and a round. |
| Pages | Work · Agents · Activity · Surfaces · Settings |
| Hosting | **Only the WM is hosted**, kept cheap and simple. Everything else runs on the laptop. |
| App type | **Electron desktop app**, which can embed a browser the agents control |
| Agents | **Six:** Research, Design, Design Checker, Procurement, Finance, Marketing & Sales |
| Stages | Research → Design & Dev → Procurement → Finance → Marketing & Sales → Launch & Feedback, with back-edges |
| Orchestration | Plain code, not a "manager agent". It is predictable and testable. |
| Memory | A per-product **Dossier** plus **Handoff** notes, not long chat histories |
| Safety | Search, read, draft and analyse freely. Messages, publishing and spend need approval. Prices, orders and payments are always done by the owner. |
| Browser | No bot-detection evasion. The agent pauses on a CAPTCHA or login and the owner takes over. |
| WM software | **Build our own small WM.** Borrow ideas from Paperclip (MIT) and look and feel from Linear and Plane. |
| Visual style | ayati-v1 design system: quiet grey rail, one rounded white work frame, flat rows, light and dark themes |
| Build order | One stage at a time, starting with Research, and each used on a real product before moving on |

## 4\. Where the idea came from

Nirmaan replaces the earlier **cuckoo-workspace** project, which tried to do too much too early: about 18.4k lines of code, multi-user support, channels, and mostly simulated features (fake AI, a hardcoded CAD box, a fake gateway and budget). Nirmaan keeps the good ideas and starts clean:

- The CAD Studio surface  
- The "Needs me" approval inbox  
- The agents page  
- The ayati-style UI

## 5\. Pending input from the owner

- Attach the **ocean-v1** repository to the project. It has the agent UI with a browser on the right, which Nirmaan's agent pages should copy.  
- Answer the open questions in document 10\.