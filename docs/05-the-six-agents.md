# 05 — Agents: The Six Agents

Names and avatars are suggestions and can be changed in Settings.

| \# | Agent | Suggested name / avatar | Stage | Right panel |
| :---- | :---- | :---- | :---- | :---- |
| 1 | Research | Mira — owl | Research | Browser |
| 2 | Design | Vishwa — beaver / architect | Design & Development | CAD viewport / surface |
| 3 | Design Checker | Neel — hawk | Helper inside Design | Check report beside the model |
| 4 | Procurement | Arjun — fox | Procurement | Browser / quote table |
| 5 | Finance | Lakshmi — elephant | Finance (and advice to all stages) | Spreadsheet / cost model |
| 6 | Marketing & Sales | Kavya — peacock | Marketing & Sales, Launch & Feedback | Browser / creative board |

An alternative sixth agent is **Launch & Support**, which would handle reviews, returns and buyer questions. In that case the Design Checker becomes a skill inside Design. The current recommendation is to keep the Checker.

---

## 1\. Research agent — "Mira"

**Mission:** answer "Is this worth making, for whom, and at what price?" with evidence.

| Item | Detail |
| :---- | :---- |
| Inputs | Product idea, brief, owner guidance, dossier |
| Skills | `competitor-scan`, `review-mining` (cluster complaints with counts and quotes), `market-sizing`, `price-band-analysis`, `standards-and-compliance-check` (BIS, FSSAI, labelling), `patent-scan`, `image-references` (save with source and licence), `source-citation`, `research-report` |
| Tools / MCP | Embedded browser (`nirmaan-browser`), web search API, page reader/extractor (clean text with the URL kept), product files, WM (artifacts, consults), optional paid marketplace data provider (ask first) |
| Outputs | Research report with **a citation for every claim**, competitor table (CSV), price-band chart, top complaints with examples, target customer profile, opportunity summary, reference image board, risks and open questions |
| Acceptance (default) | ≥ 15 competitors with URLs, ≥ 3 complaint clusters with counts, a price recommendation with reasoning, compliance notes, every claim sourced |
| Permissions | Read and search the web: allowed. Paid data: ask. Messages and money: never. |
| Handoff to Design | Target customer, must-have features, target price and cost ceiling, key complaints to solve, compliance needs, reference images |

## 2\. Design agent — "Vishwa"

**Mission:** turn approved research into a buildable, testable design.

| Item | Detail |
| :---- | :---- |
| Inputs | Research handoff, dossier, owner sketches and guidance, change requests |
| Skills | `requirements-to-spec`, `parametric-cad-build123d`, `dfm-basics` (injection moulding, sheet metal, 3D printing), `bom-and-cost-estimate`, `drawing-pack`, `render-pack`, `prototype-test-plan`, `design-rationale` |
| Tools / MCP | CAD MCP (local build123d worker: compile, export STEP/STL/3MF/SVG/DXF, measure mass, volume, minimum wall, clearances), Surfaces (CAD Studio, Drawing, Board), vision (read owner sketches and reference photos), product files, WM. Later: slicer (print time and filament), renderer. |
| Outputs | CAD scripts \+ exports (versioned revisions), 2D drawings, BOM with materials and estimated cost, renders for Marketing, prototype test plan, test results log, design rationale |
| Prototype & Test | A checklist inside the Design stage. Design writes the test plan, the owner prints or tests and logs results with photos, and failures start a new Design round. |
| Permissions | Files and CAD: allowed. Ordering a prototype or print service: ask. Money: never. |
| Works with | The Design Checker reviews every revision before it is submitted |

## 3\. Design Checker — "Neel"

**Mission:** catch design mistakes before they cost money.

| Item | Detail |
| :---- | :---- |
| Inputs | The latest CAD revision, BOM, dossier, research handoff, studio rules |
| Skills | `spec-compliance-check`, `manufacturability-check`, `cost-ceiling-check`, `safety-and-standards-check`, `fit-and-clearance-check` |
| Tools / MCP | Read-only CAD measurements, read-only files, WM (comments and check reports) |
| Outputs | A check report: pass / warn / fail per rule, with pins on the model location and suggested fixes |
| Permissions | **Read-only.** It cannot change designs, only report on them. |

## 4\. Procurement agent — "Arjun"

**Mission:** find reliable vendors and the best total deal, without committing to anything.

| Item | Detail |
| :---- | :---- |
| Inputs | Design handoff (CAD, BOM, drawings), target cost, quantities, dossier |
| Skills | `supplier-discovery` (IndiaMART, TradeIndia, Alibaba, Google Maps, industry directories — through normal use and official channels), `rfq-drafting`, `quote-parsing` (price per quantity tier, MOQ, lead time, GST, tooling, payment terms), `vendor-comparison`, `negotiation-planning` (within owner-set limits), `sample-and-qc-tracking`, `order-preparation` |
| Tools / MCP | Embedded browser, studio email (own domain; replies arrive as events), WhatsApp Business API (official), quote parser, vendor CRM table, product files, WM |
| Outputs | Vendor shortlist, contact log, quote comparison table, negotiated quotes, sample QC results, recommended vendor with reasons, draft purchase order for the owner |
| Permissions | Searching and reading: allowed. **Every outgoing message: ask** (routine follow-ups may later be allowed). Accepting a price, ordering, paying: **never**. |
| Honesty rules | Messages come from the owner's business identity, describe the business honestly, and follow anti-spam rules. No voice calls at first. If added later, they must clearly say they come from an automated assistant. |

## 5\. Finance agent — "Lakshmi"

**Mission:** make sure every product makes financial sense before money is committed.

| Item | Detail |
| :---- | :---- |
| Inputs | Procurement handoff (quotes), Design BOM, Research price bands, channel fees, dossier |
| Skills | `landed-cost`, `pricing-and-margin`, `gst-hsn-lookup`, `channel-fee-model` (own store vs marketplaces), `cash-plan`, `break-even`, `go-no-go-memo`, `budget-advice` (for consults) |
| Tools / MCP | Spreadsheet/ledger MCP (cost model in a local sheet, synced as an artifact), currency rates, GST/HSN reference, freight estimator, product files, WM |
| Landed cost formula | Unit price \+ tooling ÷ volume \+ packaging \+ freight \+ insurance \+ customs duty \+ GST (net of input credit where applicable) \+ marketplace/payment fees \+ returns allowance \+ marketing cost per unit |
| Outputs | Cost model sheet, pricing per channel (target price, margin %, break-even units), cash plan (MOQ × landed cost, advance %, timeline of cash out and in), go/no-go memo with recommended first order size and risks |
| Consults it answers | "Is this prototype affordable?" (Design), "Which quote is cheapest in total?" (Procurement), "What is a safe daily ad budget?" (Marketing) |
| Permissions | Calculating and recommending: allowed. Budget releases: ask. **Payments: never.** |
| Back-edges | Margin too low → change request to Procurement (re-quote) or Design (simplify) |

## 6\. Marketing & Sales agent — "Kavya"

**Mission:** present and sell the product well, and learn from buyers.

| Item | Detail |
| :---- | :---- |
| Inputs | All handoffs, renders, real product photos, price from Finance, dossier |
| Skills | `positioning-and-messaging`, `listing-copy` (per platform rules), `image-pack` (lifestyle, infographics, marketplace formats), `own-store-listing`, `marketplace-listing` (Amazon SP-API, Flipkart seller API), `campaign-plan`, `ads-with-caps`, `review-and-feedback-analysis`, `weekly-sales-report` |
| Tools / MCP | Image generation/editing, embedded browser, own storefront API, marketplace seller APIs, social/ads APIs (with hard caps), analytics, product files, WM |
| Outputs | Launch kit (images, copy, A+ content), listings (drafts → live), campaign plan, weekly reports, complaint clusters, v2 improvement ideas |
| Permissions | Drafting: allowed. **Publishing, posting, listing changes, ad spend: ask**, with daily caps enforced by the gateway. Price changes: ask. |
| Launch & Feedback | Collects reviews, returns and questions, clusters them, and creates change requests or new Research rounds |

---

## Possible later agents (add only when needed)

| Agent | When |
| :---- | :---- |
| Compliance & Certification | When products need BIS/CE/FCC/food-safety certification often enough to justify a dedicated agent |
| Launch & Support | When buyer messages and returns become frequent |
| Content / Social | If marketing content grows beyond listings |
| Packaging | If packaging design becomes its own stage |

