# 03 — Work Management System (WM)

The WM is the heart of Nirmaan. It is the hosted record of every product, stage, round, artifact and decision. It is shown inside the Electron app on the **Work** page, built from our own React components that call the WM API. An optional small web/PWA can show the same data on a phone.

## 1\. Stages

### 1.1 Default stage template

| \# | Stage | Owner agent | The owner is mostly… | Purpose | Main outputs |
| :---- | :---- | :---- | :---- | :---- | :---- |
| 1 | **Research** | Research (Mira) | Guiding and judging | Is it worth making? For whom? What exists? What price? | Cited report, competitor table, price bands, top complaints, target customer, opportunity summary |
| 2 | **Design & Development** (includes a Prototype & Test checklist) | Design, with the Design Checker | Reviewing, correcting, physically testing | Turn approved research into a buildable design | CAD files (STEP/STL/3MF), drawings, BOM, cost estimate, renders, test plan and results |
| 3 | **Procurement** | Procurement | Approving messages | Find vendors, get quotes, negotiate, handle samples | Vendor shortlist, quote comparison, sample QC results, recommended vendor, draft order |
| 4 | **Finance** | Finance | Deciding go or no-go | Landed cost, pricing, margin, cash plan | Cost model, pricing per channel, cash plan, go/no-go memo, first order size |
| 5 | **Marketing & Sales** | Marketing & Sales | Approving content and spend | Images, copy, listings, campaigns | Launch kit, listings (own store \+ marketplaces), campaign plan |
| 6 | **Launch & Feedback** | Marketing & Sales | Watching | Orders, reviews, returns, improvement ideas | Weekly report, complaint clusters, v2 ideas sent back to Research and Design |

- **The template is data, not hard-coded.** Stages can be skipped (a digital product has no Procurement) or added later (Compliance & Certification, Packaging) without a rewrite.  
- **Why Finance comes after Procurement:** real costing needs real quotes. The **production order is placed only after Finance is approved.** Procurement prepares the order and the owner places it.

### 1.2 Flow and back-edges

```
Research ─► Design & Dev ─► Procurement ─► Finance ─► Marketing & Sales ─► Launch & Feedback
   ▲            ▲   │            ▲   │         │  │            │                 │  │
   │            │   └─missing info┘   │         │  │            │                 │  │
   │            └──── can't make at this price ─┘  │            │                 │  │
   │            └──── too costly: simplify design ─┘            │                 │  │
   │                             └──── margin too low: re-quote ┘(Finance→Proc)   │  │
   └──────────────────────── positioning unclear (Mktg→Research) ┘                │  │
   └──────────────────────── v2 ideas from reviews (Launch→Research) ─────────────┘  │
                ▲──────────────────── defects (Launch→Design) ───────────────────────┘
```

- Normal forward moves are **gates the owner approves**.  
- Back-edges are **change requests**. An agent proposes one, or the owner creates one, and the owner confirms it.

## 2\. Core objects

| Object | What it is | Example |
| :---- | :---- | :---- |
| **Product** | One thing being built, shown as one row in the sidebar | "Induction cooktop" |
| **Stage** | One phase of a product, with an owner agent and a status | "Induction cooktop · Finance · In review" |
| **Round** | One cycle: brief or feedback → agent works → result → owner decision | "Research · Round 2 (after asking for Flipkart pricing)" |
| **Run** | One execution of an agent inside a round. A round can have several runs if it was interrupted or resumed. | "run\_8f2… 12 min, ₹38" |
| **Artifact** | Anything produced: report, image, file, source link, table, CAD revision, quote, listing. Versioned and linked to its round. | "competitor-table v2", "body.step rev 5" |
| **Dossier** | The product's **single source of truth**: brief, requirements, key decisions, the approved output of each stage, open questions. Agents read the dossier, not chat history. | "Target ₹2,499, 1800 W, 4 kg max, India plugs" |
| **Handoff** | A structured summary written when a stage is approved: what was decided, what the next stage must do, risks, key artifacts. The owner can edit it before approving. | "Procurement → Finance handoff" |
| **Decision** | An owner decision at a gate: approve, request more, reject & redirect, send back | "Request more: add BIS rules" |
| **Action** | An external step needing approval: send an email or message, publish, spend | "Send RFQ to 6 vendors" |
| **Change request** | A later stage sending work back to an earlier stage | "Finance → Procurement: margin 18%, need ≥ 30%, re-quote" |
| **Consult** | A question from one stage to another that does **not** move the product | "Design asks Finance: is a ₹15k prototype OK?" |
| **Activity** | An append-only event log entry | "Research agent added 3 artifacts to Round 2" |
| **Guidance** | A note the owner adds to a round from the agent page or the stage page (instead of chat) | "Focus on leak complaints" |

## 3\. Statuses

### 3.1 Stage status

`not_started → briefing → working ⇄ waiting_on_owner → in_review → approved`

- `in_review → working`: Request more (a new round)  
- `in_review → briefing`: Reject & redirect  
- `approved → reopened → working`: a change request from a later stage  
- `approved → stale`: an earlier stage changed after this one used it, so it needs a re-check  
- `skipped`: the stage is not used for this product

### 3.2 Round status

`draft_brief → confirmed → running → submitted → decided(approved | more | rejected)`, plus `paused` and `interrupted`.

### 3.3 Product status

`active`, `on_hold`, `archived` (never hard-deleted), `launched`.

## 4\. The review gate

When an agent submits a round, the owner sees:

- The agent's summary  
- The new and changed artifacts  
- The acceptance criteria from the brief, as a checklist  
- Cost and time used  
- Open questions  
- Any proposed change requests or consults

| Choice | Result |
| :---- | :---- |
| **Approve → next stage** | The stage locks. The agent drafts a handoff and the owner edits and confirms it. The dossier is updated. The next stage starts at `briefing`. |
| **Request more** | The owner writes what is missing. A new round starts, and the agent keeps all previous work. |
| **Reject & redirect** | The owner explains why. The old work is kept and marked rejected, and the stage returns to `briefing` with a new direction. |
| \*\*Send back to \*\* | Creates a change request. The earlier stage reopens, and later stages are marked stale. |

Agents can keep working until the owner approves, with two safeguards: every round has a **budget** (time and cost), and the agent **stops and asks** when stuck instead of looping.

## 5\. Starting a stage

1. **From the agent page:** the owner opens an agent and gives guidance: "Target urban office workers in India, category is induction cooktops, check Amazon.in and Flipkart, focus on safety complaints." The agent turns this into a **brief** (goal, scope, sources, acceptance criteria, budget) and the owner confirms it.  
2. **From a new product:** the "New product" form has a name, a one-line idea, target customer, target price and the research question. The Research agent drafts the brief and the owner confirms it.

The confirmation step is cheap and stops an hour of work on the wrong question.

## 6\. Non-linear flow

- **Send back (change request):** for example, Procurement → Design: "0.8 mm steel adds ₹40/unit, can Design use 0.6 mm?" The owner approves the request, Design reopens and runs a new round, the owner approves revision 6, and Procurement gets an updated handoff and re-quotes.  
- **Consult:** one agent asks another stage a question and keeps working. Consults show in both agents' timelines and in Activity. A consult answer that would change an approved decision becomes a change request.  
- **Stale downstream:** when an approved stage changes, every later stage that used the old version is flagged **"Needs re-check"** with a short note about what changed. This works like a spreadsheet recalculating its dependent cells.  
- **Parallel work:** allowed where useful. For example, Procurement does an early feasibility consult ("can this be made for under ₹900?") while Design is still running.

## 7\. Database schema (first version)

All tables have `id` (ULID), `created_at`, `updated_at`, `version` (integer, for optimistic concurrency) and `deleted_at` (soft delete).

| Table | Key columns |
| :---- | :---- |
| `products` | name, slug, idea, target\_customer, target\_price, currency, status, template\_id, current\_stage\_id |
| `stage_templates` | name, stages (ordered JSON: key, label, owner\_agent\_id, optional) |
| `stages` | product\_id, key, label, order, owner\_agent\_id, status, stale\_reason |
| `rounds` | stage\_id, number, status, brief (JSON: goal, scope, sources, acceptance\_criteria, budget), summary, cost\_inr, duration\_s |
| `runs` | round\_id, agent\_id, status, started\_at, ended\_at, cost\_inr, tokens, log\_ref (local path or uploaded log), interrupted\_reason |
| `artifacts` | product\_id, stage\_id, round\_id, kind (report, image, file, link, table, cad, quote, listing, sheet), title, version, storage\_key, mime, size, source\_url, licence\_note, supersedes\_id, status (draft, submitted, approved, rejected) |
| `dossiers` | product\_id, content (markdown \+ structured JSON sections), version |
| `handoffs` | from\_stage\_id, to\_stage\_id, content, edited\_by\_owner, approved\_at |
| `decisions` | round\_id, kind (approve, more, reject, send\_back), note, target\_stage\_id |
| `guidance` | round\_id, text, created\_from (agent\_page, stage\_page, phone) |
| `actions` | product\_id, stage\_id, run\_id, kind (email, whatsapp, publish, ad\_spend, budget\_release, paid\_data), payload (JSON), status (pending, approved, edited, rejected, executed, failed), decided\_at |
| `change_requests` | from\_stage\_id, to\_stage\_id, reason, status (proposed, accepted, done, declined) |
| `consults` | from\_stage\_id, to\_stage\_id, question, answer, status |
| `activity` | product\_id, stage\_id, round\_id, agent\_id, type, summary, data (JSON) — append-only |
| `agents_backup` | agent\_id, definition (agent.yaml), skills (JSON of files), avatar\_key, version |
| `devices` | name, token\_hash, last\_seen\_at, revoked\_at |
| `idempotency_keys` | key, request\_hash, response, created\_at |

## 8\. API (first version)

REST \+ JSON, validated with shared Zod schemas. All writes accept an `Idempotency-Key` header.

| Area | Endpoints |
| :---- | :---- |
| Products | `GET /products`, `POST /products`, `GET /products/:id`, `PATCH /products/:id`, `POST /products/:id/archive` |
| Stages | `GET /products/:id/stages`, `PATCH /stages/:id` (status changes go through the actions below) |
| Rounds | `POST /stages/:id/rounds` (draft brief), `POST /rounds/:id/confirm`, `POST /rounds/:id/submit`, `GET /rounds/:id` |
| Decisions | `POST /rounds/:id/decision` `{kind, note, targetStageId?}` |
| Guidance | `POST /rounds/:id/guidance` |
| Runs | `POST /rounds/:id/runs`, `PATCH /runs/:id` (status, cost, summary) |
| Artifacts | `POST /artifacts/upload-url`, `POST /artifacts` (confirm), `GET /artifacts/:id`, `GET /artifacts/:id/download-url` |
| Dossier / handoff | `GET/PUT /products/:id/dossier`, `GET/PUT /handoffs/:id` |
| Actions (inbox) | `GET /actions?status=pending`, `POST /actions`, `POST /actions/:id/decision` |
| Change requests / consults | `POST /change-requests`, `POST /change-requests/:id/decision`, `POST /consults`, `POST /consults/:id/answer` |
| Activity | `GET /activity?product=&agent=&type=&cursor=` (paginated) |
| Needs me | `GET /needs-me` (round reviews \+ pending actions \+ questions \+ blocked runs \+ change requests) |
| Changes feed | `GET /changes?since=` or SSE `/events` (for the laptop to pick up phone-side decisions) |
| Agents backup | `GET/PUT /agents/:id/backup` |
| Auth | `POST /auth/device`, `POST /auth/device/:id/revoke`, passkey endpoints for web |

**Rules:**

- State transitions are validated on the server. For example, you can't approve a round that isn't `submitted`.  
- Every decision and action writes an `activity` row in the same transaction.  
- Activity, artifacts and rounds use pagination. Never download the whole history.

## 9\. The Work page in the app (summary — see doc 06\)

- **Left:** the product list, with a coloured dot for status: blue \= agent working, amber \= needs you, grey \= idle, red \= stale or failed.  
- **Top:** the stage pipeline (done ✓, current, locked, stale ⚠, skipped).  
- **Middle:** the selected stage, with tabs **Overview** (current summary \+ review gate), **Rounds**, **Artifacts**, **Dossier**, **Handoff**, **Activity**.  
- **Right:** the "Needs me" panel across all products.  
- **"New product"** opens a short brief form.