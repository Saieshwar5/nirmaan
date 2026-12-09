# 07 — Safety, Permissions and Browser Policy

## 1\. Three levels of autonomy

| Level | Examples | Rule |
| :---- | :---- | :---- |
| **Free** | Search, read pages, analyse, draft, compile CAD, calculate, write reports, save files in the product folder | Agents do it on their own, within the round's budget. Everything is logged. |
| **Approval (ask)** | Send an email or WhatsApp message, publish or change a listing, post on social media, start or raise ad spend, query paid data, order a prototype, release a budget | Becomes an **Action** in "Needs me". Nothing happens until the owner approves, and the owner can edit it first. |
| **Never automatic** | Accept a price, place an order, make a payment, sign anything, share personal data, delete WM data | Always done by the owner. The agent only prepares it (e.g. a draft PO). |

## 2\. Enforced by code: the tool gateway

- Every tool call goes through the daemon's **gateway**, which checks the agent's permission map (`allowed` / `ask` / `never`).  
- **Agents never hold secrets.** Email, WhatsApp, marketplace and ad credentials are in the OS keychain. The gateway makes the external call after the check.  
- **Hard caps:**  
  - Daily ad spend cap  
  - Per-round and per-day model spend caps  
  - Maximum messages per vendor per day  
  - Allowed recipient lists for routine follow-ups (later)  
- A prompt can be ignored. The gateway can't.  
- Every Action records: who proposed it (agent, run), the exact payload, the owner's decision, the execution result and the time.

## 3\. Approval rules

- An approved Action executes **exactly the approved payload**. If the owner edits it, the edited version runs.  
- Each Action has an idempotency key, so it can never be sent twice.  
- Actions expire after a set time (e.g. 7 days) and must then be re-proposed.  
- Later, the owner may allow some categories automatically, e.g. "follow-up emails to vendors already contacted". This is configured per agent and per capability, and stays visible in the Tools tab.

## 4\. Browser policy

Agents browse **the way a careful human assistant would**:

1. **Official APIs and search APIs first.** For example, marketplace seller APIs, supplier platform messaging, search APIs and paid data providers.  
     
2. **Normal browsing** in the embedded browser with sensible pacing, caching and respect for site terms.  
     
3. **The owner's own accounts** only where the site's terms allow that use. Each agent has its own browser profile, separate from the owner's personal browser.  
     
4. **On a CAPTCHA, login wall or "verify you are human" check, the agent stops.** The run moves to *Waiting on you*, a "Needs me" item is created, and the owner solves it **themselves** in the visible browser (Take over → Hand back).  
     
5. **No bot-detection evasion:**  
     
   - No stealth fingerprints  
   - No CAPTCHA-solving services  
   - No proxy rotation to dodge blocks  
   - No fake identities

   

   **Why:** evasion breaks the terms of the very marketplaces and supplier sites Nirmaan depends on for sourcing and selling, and gets accounts and IPs banned. That would directly harm the business. The pause-and-take-over design gets the same result safely.

## 5\. Outreach honesty (Procurement and Marketing)

- Messages are sent from the owner's real business identity and describe the business honestly.  
- Follow anti-spam rules: no bulk unsolicited messaging, and honour unsubscribe or stop requests.  
- WhatsApp only through the official WhatsApp Business API, within its template and opt-in rules.  
- If automated voice calls are ever added, they must clearly say they come from an automated assistant.

## 6\. Data protection

- The WM holds business data only. Personal data of vendors and customers is kept to what is needed (name, company, contact).  
- Secrets never go into prompts, logs, artifacts or the WM.  
- Logs mask tokens and passwords.  
- Device tokens are stored hashed on the server and can be revoked.  
- The Electron security baseline is in document 02\.

## 7\. Local sandboxing

- CLI agent runs execute inside **bubblewrap** on Linux, with:  
  - read/write access only to the run directory and the current product's stage folder  
  - read-only access to the agent's skills  
  - network allowed (needed for models and the web), or restricted per agent later  
- MCP servers are started per agent with only the scopes in agent.yaml.  
- The CAD worker runs CAD scripts in a sandboxed Python process with a time limit.