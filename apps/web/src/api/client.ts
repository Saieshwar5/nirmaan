import {
  DEFAULT_AGENTS,
  type AgentId,
  type AutonomyPreset,
  type CompanyCharter,
  type FounderConstraint,
  type ScheduleTrigger,
  type StallAlert,
} from "@nirmaan/shared";

export interface UiStage {
  id: string;
  key: "research" | "design" | "procurement" | "finance" | "marketing" | "launch";
  label: string;
  order: number;
  ownerAgentId: AgentId;
  status: string;
  staleReason?: string | null;
}

export interface UiProduct {
  id: string;
  name: string;
  slug: string;
  idea: string;
  targetCustomer: string;
  targetPrice: number;
  currency: string;
  hasElectronics: boolean;
  status: "pitch" | "active" | "on_hold" | "launched" | "archived";
  parentProductId?: string | null;
  stages: UiStage[];
  dossierMarkdown: string;
  dossierEditedByOwner: boolean;
  latestRoundSummary: string;
  previousRoundSummary: string;
  spendInr: number;
}

export interface UiDecisionCard {
  id: string;
  category: "stalled" | "greenlight" | "stage_gate" | "inter_agent" | "action" | "physical";
  title: string;
  agentId: AgentId;
  productId?: string;
  why: string;
  impact: string;
  attemptedFixes?: string[];
  jumpIn?: { route: "work" | "agents" | "surfaces"; surface?: "cad_studio" | "drawing" | "board" | "imaging_studio"; agentId?: AgentId; productId?: string };
  status: "pending" | "approved" | "rejected";
}

export interface StudioState {
  connectedWmUrl: string;
  online: boolean;
  pendingOutbox: number;
  charter: CompanyCharter;
  schedules: ScheduleTrigger[];
  products: UiProduct[];
  decisionCards: UiDecisionCard[];
  constraints: FounderConstraint[];
  stalls: StallAlert[];
  vendors: Array<{ id: string; name: string; city: string; category: string; moq: number; rating: number; contacted: boolean }>;
  materials: Array<{ id: string; name: string; unit: string; unitCostInr: number; hsnCode: string; gstPct: number }>;
  activity: Array<{ id: string; ts: string; tier: "p0_urgent" | "p1_digest" | "p2_silent"; agentId: string; summary: string }>;
  dailyComputeSpendInr: number;
}

export function createInitialStudioState(): StudioState {
  const now = new Date().toISOString();
  return {
    connectedWmUrl: "http://127.0.0.1:8787",
    online: true,
    pendingOutbox: 0,
    dailyComputeSpendInr: 184,
    charter: {
      id: "charter_default",
      autonomyPreset: "balanced_90",
      globalPaused: false,
      gateOverrides: {},
      minNetMarginPct: 30,
      maxCapitalPerProductInr: 200000,
      minRoasFloor: 2.5,
      maxPriceDriftPct: 10,
      dailyComputeCapInr: 1500,
      monthlyComputeCapInr: 25000,
      dailyAdSpendCapInr: 2000,
      maxVendorFollowUpsPerDay: 1,
      stallTimeoutMinutes: 25,
      maxEngineeringFixCycles: 5,
      forbiddenCategories: ["medicines", "weapons"],
      focusCategories: ["kitchen", "home organization", "compact appliances"],
      brandVoice: "Honest, durable, practical Indian consumer hardware.",
      currency: "INR",
      version: 1,
      updatedAt: now,
    },
    schedules: [
      { id: "sch_trend_scout", key: "trend_scout", label: "Daily Market & Trend Scout", agentId: "research", cronExpr: "0 4 * * *", enabled: true, lastRunAt: now, nextRunAt: null },
      { id: "sch_competitor_watch", key: "competitor_watch", label: "Competitor Price & Stock Watch", agentId: "research", cronExpr: "0 */6 * * *", enabled: true, lastRunAt: now, nextRunAt: null },
      { id: "sch_stall_watchdog", key: "stall_watchdog", label: "Stall & Progress Velocity Watchdog", agentId: "chief_of_staff", cronExpr: "*/15 * * * *", enabled: true, lastRunAt: now, nextRunAt: null },
      { id: "sch_reorder_check", key: "reorder_check", label: "SKU Stock Velocity & Reorder Check", agentId: "logistics", cronExpr: "0 5 * * *", enabled: true, lastRunAt: null, nextRunAt: null },
      { id: "sch_exec_digest", key: "exec_digest", label: "Morning & Evening Executive Digest", agentId: "chief_of_staff", cronExpr: "30 2,14 * * *", enabled: true, lastRunAt: now, nextRunAt: null },
    ],
    products: [
      {
        id: "prd_cooktop",
        name: "Compact Induction Cooktop",
        slug: "compact-induction-cooktop",
        idea: "1800W compact studio induction cooktop with quiet cooling fan and spill-safe ceramic top",
        targetCustomer: "Urban bachelors & small Indian kitchens",
        targetPrice: 2499,
        currency: "INR",
        hasElectronics: true,
        status: "active",
        spendInr: 128,
        dossierEditedByOwner: false,
        dossierMarkdown: "# Compact Induction Cooktop\n\n- Target Price: ₹2,499 (INR)\n- Power: 1800W · Indian 16A plug\n- Compliance: BIS IS 302-2-6 mandatory (flagged by Rohan)\n- Key Complaint Solved: Noisy cooling fan & cracked glass edges.",
        previousRoundSummary: "Round 1: 12 Amazon.in products scanned; missing Flipkart data & BIS rules.",
        latestRoundSummary: "Round 2: 22 competitors across Amazon.in & Flipkart cited; BIS IS 302 costed; recommended price ₹2,499 with 36% projected net margin.",
        stages: [
          { id: "s1", key: "research", label: "Research", order: 1, ownerAgentId: "research", status: "approved" },
          { id: "s2", key: "design", label: "Design & Dev", order: 2, ownerAgentId: "design", status: "in_review" },
          { id: "s3", key: "procurement", label: "Procurement", order: 3, ownerAgentId: "procurement", status: "not_started" },
          { id: "s4", key: "finance", label: "Finance", order: 4, ownerAgentId: "finance", status: "not_started" },
          { id: "s5", key: "marketing", label: "Marketing & Sales", order: 5, ownerAgentId: "marketing", status: "not_started" },
          { id: "s6", key: "launch", label: "Launch & Feedback", order: 6, ownerAgentId: "launch_support", status: "not_started" },
        ],
      },
      {
        id: "prd_organizer",
        name: "Modular Fridge Organizer Set",
        slug: "modular-fridge-organizer",
        idea: "Stackable food-grade BPA-free drain tray organizer for Indian fridge shelves",
        targetCustomer: "Indian families organizing vegetables & dairy",
        targetPrice: 399,
        currency: "INR",
        hasElectronics: false,
        status: "pitch",
        spendInr: 18,
        dossierEditedByOwner: false,
        dossierMarkdown: "# Modular Fridge Organizer Set (Mira Pitch)\n\n- Target Price: ₹399\n- Zero electronics (Kiran dormant — ₹0)\n- High-velocity sub-₹500 kitchen gap with 48% projected margin.",
        previousRoundSummary: "",
        latestRoundSummary: "Proactive Trend Scout score 89/100 — waiting for your 1-tap Greenlight.",
        stages: [
          { id: "o1", key: "research", label: "Research", order: 1, ownerAgentId: "research", status: "not_started" },
          { id: "o2", key: "design", label: "Design & Dev", order: 2, ownerAgentId: "design", status: "not_started" },
          { id: "o3", key: "procurement", label: "Procurement", order: 3, ownerAgentId: "procurement", status: "not_started" },
          { id: "o4", key: "finance", label: "Finance", order: 4, ownerAgentId: "finance", status: "not_started" },
          { id: "o5", key: "marketing", label: "Marketing & Sales", order: 5, ownerAgentId: "marketing", status: "not_started" },
          { id: "o6", key: "launch", label: "Launch & Feedback", order: 6, ownerAgentId: "launch_support", status: "not_started" },
        ],
      },
    ],
    decisionCards: [
      {
        id: "dc_stall_1",
        category: "stalled",
        title: "Stalled: Intake vent rib clearance failed Neel 3x",
        agentId: "design",
        productId: "prd_cooktop",
        why: "Vishwa hit a repeating DFM wall-thickness conflict near the 16A cord gland.",
        impact: "Blocks Design -> Procurement gate",
        attemptedFixes: ["Increased flange to 2.2mm (interfered with PCB)", "Shifted rib 4mm left (blocked airflow)"],
        jumpIn: { route: "surfaces", surface: "cad_studio", productId: "prd_cooktop" },
        status: "pending",
      },
      {
        id: "dc_pitch_1",
        category: "greenlight",
        title: "Greenlight Pitch: Modular Fridge Organizer Set (₹399)",
        agentId: "research",
        productId: "prd_organizer",
        why: "Mira Trend Scout scored 89/100: 4,200+ monthly review complaints about flimsy lids; 48% projected net margin.",
        impact: "Starts Research Round 1 (~₹35 compute)",
        jumpIn: { route: "work", productId: "prd_organizer" },
        status: "pending",
      },
      {
        id: "dc_cr_1",
        category: "inter_agent",
        title: "Inter-Agent Consult: Vishwa -> Kiran (PCB mounting bosses)",
        agentId: "design",
        productId: "prd_cooktop",
        why: "Cross-department requests always wait for your 1-tap approval before waking Kiran.",
        impact: "Exports updated 3D PCB STEP into CAD Studio (~5 min)",
        status: "pending",
      },
      {
        id: "dc_phys_1",
        category: "physical",
        title: "Your Hands: Inspect 3D-printed bottom housing & snap 3 photos",
        agentId: "design",
        productId: "prd_cooktop",
        why: "Check vent grille rigidity & cord strain-relief fit using Wi-Fi QR phone upload.",
        impact: "2-min physical check",
        status: "pending",
      },
    ],
    constraints: [
      {
        id: "cst_1",
        productId: "prd_cooktop",
        stageId: "s2",
        artifactId: null,
        scope: "cad_param",
        targetKey: "wallMm",
        lockedValue: 2.4,
        note: "Founder constraint: must survive 1.2m kitchen drop test",
        locked: true,
        createdBy: { actorType: "founder", actorId: "founder" },
        createdAt: now,
        updatedAt: now,
        version: 1,
      },
    ],
    stalls: [],
    vendors: [
      { id: "v1", name: "Rajkot Precision Plastics", city: "Rajkot", category: "Injection Molding", moq: 500, rating: 4.6, contacted: true },
      { id: "v2", name: "Noida EMS Circuits", city: "Noida", category: "PCB & Assembly", moq: 250, rating: 4.4, contacted: false },
    ],
    materials: [
      { id: "m1", name: "ABS FR-V0 Granules", unit: "kg", unitCostInr: 185, hsnCode: "3903", gstPct: 18 },
      { id: "m2", name: "3-Ply Corrugated Retail Box", unit: "unit", unitCostInr: 22, hsnCode: "4819", gstPct: 12 },
    ],
    activity: [
      { id: "a1", ts: now, tier: "p0_urgent", agentId: "chief_of_staff", summary: "Aarav flagged stalled CAD vent clearance (Vishwa) with 1-click CAD Studio Jump-In" },
      { id: "a2", ts: now, tier: "p1_digest", agentId: "research", summary: "Mira pitched Modular Fridge Organizer Set (score 89/100) — awaiting Greenlight" },
      { id: "a3", ts: now, tier: "p1_digest", agentId: "compliance", summary: "Rohan confirmed BIS IS 302-2-6 & Legal Metrology MRP rules for Compact Induction Cooktop" },
      { id: "a4", ts: now, tier: "p2_silent", agentId: "design_checker", summary: "Neel auto-ran OCCT geometry check on CAD rev 4 (1 fail, 1 warn)" },
    ],
  };
}

export function presetLabel(p: AutonomyPreset): string {
  if (p === "cautious_70") return "Cautious 70%";
  if (p === "high_auto_95") return "High-Auto 95%";
  return "Balanced 90%";
}

export { DEFAULT_AGENTS };
