# 04 — Agents: Framework

This document describes how **every** agent in Nirmaan is defined, run and supervised. Document 05 describes the six agents one by one.

> Note: the owner's **ocean-v1** project has the agent UI and agent behaviour that Nirmaan should follow. It is not attached to this project yet. Once it is, this document will be updated to match its patterns: the agent loop, browser control and UI layout.

## 1\. What an agent is made of

| Part | Description |
| :---- | :---- |
| **Identity** | `id`, display name (e.g. "Mira"), role ("Research"), avatar image, accent colour |
| **Role prompt** | Who the agent is, what "done" means for its stage, what it must never do, and the output format |
| **Skills** | Folders of step-by-step playbooks (`skills/<name>/SKILL.md`, with optional templates and scripts). An agent sees the skill names and descriptions and loads a skill's full content only when it needs it. |
| **Tools (MCP servers)** | Only the tools that agent needs, e.g. browser, product files, CAD, email, spreadsheet, search |
| **Permissions** | Each capability is set to **allowed**, **ask** (creates an Action in the inbox) or **never** |
| **Runtime** | How the agent runs: a CLI (Claude Code, Codex, agy, Gemini CLI) or a direct model API |
| **Budget** | Maximum minutes and maximum spend per round, plus a daily cap |
| **Right panel** | What its page shows on the right: `browser`, `cad`, `sheet` or `board` |
| **Browser profile** | Its own persistent browser session (Electron partition) if it uses a browser |

## 2\. Folder layout

```
~/Nirmaan/agents/
  research/
    agent.yaml
    avatar.png
    role.md                       # role prompt
    skills/
      competitor-scan/SKILL.md
      review-mining/SKILL.md
      market-sizing/SKILL.md
      source-citation/SKILL.md
      research-report/SKILL.md
        templates/report.md
  design/ ...
  design-checker/ ...
  procurement/ ...
  finance/ ...
  marketing/ ...
```

Agent folders are edited in the app (Agents → agent → Skills / Tools / Settings tabs) or in any text editor. They are **backed up to the WM** on every change.

## 3\. agent.yaml example

```
id: research
name: Mira
role: Research
avatar: avatar.png
accent: "#4F7CFF"
role_prompt: role.md
stage: research
runtime:
  kind: cli              # cli | api
  command: claude        # claude | codex | agy | gemini
  model: default
  args: []
budget:
  max_minutes_per_round: 45
  max_inr_per_round: 200
  max_inr_per_day: 600
right_panel: browser     # browser | cad | sheet | board
browser:
  partition: persist:agent-research
  start_url: about:blank
mcp:
  - id: nirmaan-browser      # controls the agent's embedded browser view
  - id: nirmaan-product-files
    scope: current_product   # file access only to ~/Nirmaan/products/<slug>/research
  - id: nirmaan-wm           # read dossier/handoff, add artifacts, propose consults
  - id: web-search
permissions:
  web.read: allowed
  web.search: allowed
  files.product.write: allowed
  wm.artifact.add: allowed
  wm.consult.ask: allowed
  paid_data.query: ask
  message.send: never
  money.spend: never
skills:
  - competitor-scan
  - review-mining
  - market-sizing
  - source-citation
  - research-report
```

## 4\. SKILL.md format

It follows the common Agent Skills format (YAML front matter \+ markdown), so skills stay compatible with Claude Code, Codex and agy.

```
---
name: competitor-scan
description: Find and compare existing products in a category on Indian marketplaces and brand sites. Use at the start of every Research stage.
---
# Competitor scan

## Steps
1. Read the dossier: category, target customer, target price.
2. Search Amazon.in, Flipkart, and the top 5 brand sites for the category.
3. For each of the top 15–25 products, record: name, brand, price, rating, review count, key specs, URL, screenshot.
4. Save the table as `competitor-table.csv` and add it as an artifact.
5. Note gaps: price bands with few products, features missing from all products.

## Rules
- Every row must have a source URL.
- Stop and ask if a site requires login or shows a CAPTCHA.
```

## 5\. Runtimes

| Runtime | When to use | Notes |
| :---- | :---- | :---- |
| **Claude Code CLI** (`claude`) | Strong at tool use, skills and long tasks | Runs on the owner's subscription on the laptop. MCP and skills are supported natively. |
| **Codex CLI** | Code-heavy work (CAD scripts) | Supports MCP |
| **agy / Gemini CLI** | Alternative or cheaper runs, large context | Supports MCP |
| **Direct API** (Anthropic / OpenAI / Google) | Small, structured, cheap calls: summaries, quote parsing, checks | Usage is metered. Keys are kept in the keychain. |

- The daemon starts a CLI runtime in a **per-run working directory** that contains the product folder, a generated MCP config for that agent (only its allowed tools), and its skills. On Linux, it runs inside a **bubblewrap (bwrap) sandbox**, reusing the approach from cuckoo-workspace's `runner.ts`.  
- **Adapter interface (same for all runtimes):** `start(runSpec) → events stream (step, tool_call, tool_result, message, artifact, cost, done, error)`, plus `pause()`, `resume()`, `stop()`.

## 6\. Run lifecycle

```
queued → starting → running ⇄ waiting_on_owner → submitting → done
                       │                                    ↘ failed
                       ├→ paused (owner) ──→ running
                       └→ interrupted (crash/offline) ──→ resumable
```

1. **Queued:** the owner confirms a brief (or a new round starts after "Request more").  
2. **Starting:** the daemon builds the run context:  
   - The role prompt  
   - The dossier  
   - The previous handoff  
   - The round brief  
   - All guidance for the round  
   - Previous round summaries and decisions (short)  
   - A list of available skills  
3. **Running:** the agent works. Every step and tool call streams to the agent page timeline and is stored locally. A short version goes to WM Activity.  
4. **Waiting on owner:** the agent asked a question, hit a login or CAPTCHA, or needs an Action approved. A "Needs me" item is created and the run pauses.  
5. **Submitting:** the agent writes the round summary, checks it against the acceptance criteria, uploads artifacts, and the round becomes `submitted` (in review).  
6. **Done:** the run finishes. The owner reviews it on the Work page.

**Checkpoints:** after each significant step, the daemon saves a checkpoint (summary so far \+ artifacts so far), so an interrupted run can resume without starting over.

## 7\. Scheduling and concurrency

- **Orchestration is plain code in the daemon**, not an agent. It decides which run starts, enforces budgets, routes consults and change requests, and marks stages stale.  
- **Agents run asynchronously.** Several agents can run at the same time, for example Research on product A while Design works on product B.  
- **Limits:**  
  - At most one active run per agent (others wait in that agent's Queue).  
  - A global maximum, e.g. 3 concurrent runs, to protect laptop resources and subscription rate limits.  
- **Queue order:** owner-prioritised products first, then oldest first.  
- When the laptop sleeps, runs pause, and they resume or are marked interrupted on wake.

## 8\. How agents talk to each other

They don't chat freely. All communication goes through WM objects:

- **Consult:** a question to another stage. The other agent answers in its next run, or immediately if it is idle. The answer is stored on the consult.  
- **Change request:** a proposal to reopen an earlier stage. The owner must accept it.  
- **Handoff:** written at stage approval.

This keeps everything visible, auditable and tied to products.

## 9\. The tool gateway (permissions in code)

- Every tool call passes through the daemon's **gateway**, which checks the agent's permission for that capability.  
- **allowed:** runs immediately and is logged.  
- **ask:** creates an **Action** (email draft, listing, spend…) in the WM inbox. The run either continues with other work or waits. The Action executes only after the owner approves it, and the owner can edit it first.  
- **never:** blocked and logged. The agent is told to prepare the step for the owner instead.  
- Agents never see raw secrets. The gateway holds credentials (from the keychain) and makes the external call itself.

## 10\. Context and memory

- **Per product:** the dossier and handoffs (in the WM).  
- **Per round:** the brief, guidance and earlier round summaries.  
- **Per agent (optional, later):** a small `notes.md` of lessons learned, e.g. "vendor X never replies on email, use WhatsApp". It is edited by the owner or proposed by the agent.  
- No long chat transcripts are passed between runs.

## 11\. Costs and budgets

- Each run reports token usage and an estimated cost (API runtimes report exact cost. CLI subscription runs report time and tokens where available).  
- Budgets are enforced by the daemon: the run is stopped at the limit and a "Needs me: budget reached — continue?" item is created.  
- The Activity page shows cost per agent, per product and per day.