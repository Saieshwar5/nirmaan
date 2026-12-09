# 10 — Decisions Log and Open Questions

## 1\. Decisions made

| \# | Decision | Reason | Date |
| :---- | :---- | :---- | :---- |
| D1 | Start a new project named **Nirmaan** instead of reshaping cuckoo-workspace | cuckoo-workspace was over-engineered and mostly simulated. A clean start is simpler. | 2026-12-09 |
| D2 | **Single user** (the owner). No teams, RBAC or channels. | Only the owner will use it | 2026-12-09 |
| D3 | **No chat page.** Guidance is given on tasks or rounds. | Keeps every instruction tied to a product. The owner retracted the earlier chat idea. | 2026-12-09 |
| D4 | Pages: **Work, Agents, Activity, Surfaces, Settings** | Owner's request | 2026-12-09 |
| D5 | **Only the WM is hosted.** Agents, browsers and tools run on the laptop. | Never lose data, keep costs low, use local subscriptions and tools | 2026-12-09 |
| D6 | **Electron** desktop app | An embedded browser the agents control, local processes, the owner's experience | 2026-12-09 |
| D7 | Agents run in a **separate daemon process** | Runs survive UI crashes and window closes | 2026-12-09 |
| D8 | **Six agents:** Research, Design, Design Checker, Procurement, Finance, Marketing & Sales | One agent per stage plus a checker. Finance added at the owner's request. | 2026-12-09 |
| D9 | Stages: Research → Design & Dev → Procurement → **Finance** → Marketing & Sales → Launch & Feedback | Finance needs real quotes. The order is placed only after Finance is approved. | 2026-12-09 |
| D10 | Stage template is data, not hard-coded | Allows skipping or adding stages | 2026-12-09 |
| D11 | Orchestration is plain code, not a manager agent | Predictable and testable | 2026-12-09 |
| D12 | Dossier \+ handoffs instead of chat history | Agents start from approved, human-checked context | 2026-12-09 |
| D13 | Three autonomy levels (free / ask / never), enforced by a gateway | Safety in code, not prompts | 2026-12-09 |
| D14 | No bot-detection or CAPTCHA evasion. Pause and let the owner take over. | Protects accounts. Follows site terms. | 2026-12-09 |
| D15 | Build our own small WM. Borrow from Paperclip (MIT) and Plane/Linear UX. | Specific domain model. Avoid heavy or AGPL systems. | 2026-12-09 |
| D16 | ayati-v1 design system | Owner wants a beautiful, simple, consistent UI | 2026-12-09 |
| D17 | Each agent has its own page with a right-side browser or tool view, following ocean-v1 | Owner's request | 2026-12-09 |
| D18 | Build one stage at a time, Research first | Research is the safest stage (read-only) and every later stage depends on it | 2026-12-09 |

## 2\. Open questions for the owner

| \# | Question | Why it matters | Default if no answer |
| :---- | :---- | :---- | :---- |
| Q1 | Attach the **ocean-v1** repo to the project so its agent UI and browser can be studied and reused | Agent pages should follow it | Build the agent page from this spec |
| Q2 | Sixth agent: **Design Checker** or **Launch & Support**? | Agent roster | Design Checker |
| Q3 | Hosting: **Cloudflare (Workers \+ D1 \+ R2)** or a **small VPS**? Monthly budget? India data region? | WM deployment | Cloudflare |
| Q4 | Review and approve from the **phone** (small PWA)? | Auth and UI scope | Later phase |
| Q5 | Agent runtime: subscription CLIs (Claude Code / Codex / agy), API keys, or a mix? | Cost, adapters to build first | Claude Code CLI first, API for small tasks |
| Q6 | Earlier, the owner said the WM would have "**feathing**". Did it mean *fetching* or something else? | Possibly a missing requirement | Assume "fetching data" |
| Q7 | Selling channels first: own website plus which marketplaces (Amazon.in, Flipkart, Meesho)? | Marketing integrations | Own store \+ Amazon.in |
| Q8 | Procurement contact methods: email \+ WhatsApp Business first? | Integrations and costs | Email first, WhatsApp next |
| Q9 | Agent names and avatars: keep the suggestions (Mira, Vishwa, Neel, Arjun, Lakshmi, Kavya)? | Branding | Keep the suggestions |
| Q10 | Which product idea will be the first real test for Phase 1? | Acceptance testing | Owner chooses |

