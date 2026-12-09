# 01 — Vision, Scope and Principles

## 1\. The problem

Taking a physical product from idea to sales involves many jobs:

- Market research  
- Industrial design and CAD  
- Prototyping  
- Finding and negotiating with vendors  
- Costing and pricing  
- Product photos and copy  
- Listing on stores and marketplaces  
- Handling feedback afterwards

A solo founder has to do all of these. Each job needs different tools and skills, and the information is spread across browser tabs, chats, spreadsheets and folders. Decisions get lost, and later stages work from outdated information.

## 2\. The vision

**One person plus a team of specialist AI agents, run like a small product company.**

- Each stage of the product journey has **one responsible agent**, with the right tools and skills for that job.  
- The owner is the **decision-maker at every gate**. Agents do the work and the owner judges it.  
- Everything the agents produce is stored with the product in one place: reports, sources, images, CAD files, quotes, cost models, listings.  
- That place is the **work management system (WM)**. It is **hosted in the cloud so nothing is lost**, while the heavy work (agents, browsers, CAD) runs on the owner's laptop.  
- The product should be **beautiful but simple**. It should feel calm and focused, not like an enterprise tool.

## 3\. Who it is for

- **Exactly one user:** the owner, working alone.  
- No teams, invitations, roles or permissions between people, and no channels or DMs.  
- The owner works mainly on a Linux laptop. The phone is optional, for reviewing and approving.

## 4\. What a typical journey looks like

1. The owner adds a product, for example "portable induction cooktop", with a short brief: who it is for, the target price, and what to research.  
2. The **Research agent** confirms a research brief, browses and searches, then produces a cited report, a competitor table, a price-band analysis, the top customer complaints and an opportunity summary.  
3. The owner reviews it, asks for more ("add Flipkart pricing and BIS rules"), and Round 2 follows. The owner approves, and a handoff is written.  
4. The **Design agent** reads the handoff and dossier and builds the product in CAD with a BOM and cost estimate. The **Design Checker** reviews each revision. The owner prints or tests a prototype, and the result is logged. The owner approves.  
5. The **Procurement agent** finds vendors, drafts RFQs (each one approved by the owner before sending), collects quotes and compares them. A vendor says the wall thickness is too costly, so Procurement **sends a change request back to Design**.  
6. The **Finance agent** builds the landed cost, pricing, margin and cash plan, and recommends go or no-go and the first order size. The owner places the order.  
7. The **Marketing & Sales agent** creates images and copy and prepares listings for the owner's own store and for marketplaces. Publishing and ad spend need approval.  
8. **Launch & Feedback:** reviews and returns are collected and turned into improvement ideas for Research and Design.

## 5\. Goals

| \# | Goal | How we will know |
| :---- | :---- | :---- |
| G1 | Never lose product data or decisions | All products, rounds, decisions and approved artifacts survive a laptop wipe and a reinstall. Backups are restore-tested monthly. |
| G2 | The owner stays in control | No message, publication, spend or commitment happens without approval |
| G3 | Agents produce work that is actually useful | Real products pass through Research with cited, checkable outputs |
| G4 | Simple, calm, beautiful UI | Five pages, consistent design system, light and dark themes |
| G5 | Cheap to run | Cloud cost close to free to a few dollars a month. Agents use the owner's existing subscriptions or API keys. |
| G6 | Built step by step | Each stage is usable on a real product before the next stage is built |

## 6\. Non-goals (for now)

- Multi-user, teams, sharing, roles  
- Chat page, channels, DMs  
- Hosting agents in the cloud  
- A generic project management tool (Jira/Linear replacement)  
- Mobile apps (a small web/PWA view for approvals is optional)  
- Automatically committing money: placing orders, paying, accepting prices  
- Bypassing bot detection or CAPTCHAs  
- A general-purpose agent marketplace or plugin store

## 7\. Product principles

1. **The WM is the source of truth.** Work counts only when it is saved in the WM.  
2. **One agent per stage, one owner for every decision.**  
3. **Dossier over chat.** Agents start from a clean, approved, human-checked summary, not a long conversation.  
4. **Every instruction is tied to a product and a round.** That is why there is no free-floating chat.  
5. **Safety is enforced by code, not by prompts.** A gateway checks permissions, and a prompt can be ignored while the gateway can't.  
6. **Non-linear is normal.** Send back, consult, and mark later stages stale.  
7. **Show the work.** Every agent run has a visible timeline: steps, tool calls, pages visited, cost and time.  
8. **Async by default.** Agents keep working in the background, and the owner checks in when they choose.  
9. **Small core, real tools.** Reuse stable open-source tools (build123d, Playwright, MCP servers) instead of rebuilding them.  
10. **Build only what the next real product needs.** No speculative features.

## 8\. Lessons from cuckoo-workspace

| What went wrong | What Nirmaan does instead |
| :---- | :---- |
| Too many subsystems at once (chat, RBAC, triggers, budget, gateway, CAD, business) | Build one stage at a time |
| Simulated features (regex "AI", hardcoded CAD box, fake gateway) | Only real integrations. A feature doesn't exist until it works on real data. |
| Multi-user complexity for a single user | Single owner from day one |
| Chat-centric design | Product- and stage-centric design |
| Everything local, so data could be lost | WM hosted, with backups |

