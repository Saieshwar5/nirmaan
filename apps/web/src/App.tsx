import type { AgentId, AutonomyPreset } from "@nirmaan/shared";
import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_AGENTS,
  createInitialStudioState,
  type StudioState,
  type UiDecisionCard,
} from "./api/client.js";
import { WmApiClient, loadWmConnection } from "./api/wm-transport.js";
import { ActivityPage } from "./features/activity/ActivityPage.js";
import { AgentsPage } from "./features/agents/AgentsPage.js";
import { SettingsPage } from "./features/settings/SettingsPage.js";
import { SurfacesPage, type SurfaceTab } from "./features/surfaces/SurfacesPage.js";
import { WorkPage } from "./features/work/WorkPage.js";
import { WorkspaceShell, type CommandEntry, type NavRoute } from "./shell/WorkspaceShell.js";

export function App() {
  const [state, setState] = useState<StudioState>(() => createInitialStudioState());
  const [route, setRoute] = useState<NavRoute>("work");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId>("research");
  const [activeSurface, setActiveSurface] = useState<SurfaceTab>("cad_studio");
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [wmClient, setWmClient] = useState<WmApiClient | null>(() => {
    const conn = loadWmConnection();
    return conn ? new WmApiClient(conn) : null;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-density", density);
  }, [density]);

  const pendingCount = state.decisionCards.filter((c) => c.status === "pending").length;

  const setPreset = (preset: AutonomyPreset) => {
    void wmClient?.updateCharter({ autonomyPreset: preset }).catch(() => undefined);
    setState((s) => ({
      ...s,
      charter: { ...s.charter, autonomyPreset: preset },
      activity: [
        { id: `act_${Date.now()}`, ts: new Date().toISOString(), tier: "p1_digest", agentId: "chief_of_staff", summary: `Switched Autonomy Slider to ${preset}` },
        ...s.activity,
      ],
    }));
  };

  const toggleGlobalPause = () => {
    const nextPaused = !state.charter.globalPaused;
    void wmClient?.updateCharter({ globalPaused: nextPaused }).catch(() => undefined);
    setState((s) => ({
      ...s,
      charter: { ...s.charter, globalPaused: nextPaused },
    }));
  };

  const issueDirective = (text: string) => {
    void wmClient?.issueDirective(text).catch(() => undefined);
    setState((s) => ({
      ...s,
      activity: [
        { id: `act_${Date.now()}`, ts: new Date().toISOString(), tier: "p1_digest", agentId: "chief_of_staff", summary: `Director's Directive broadcast: "${text}"` },
        ...s.activity,
      ],
    }));
  };

  const toggleSchedule = (id: string) => {
    const cur = state.schedules.find((x) => x.id === id);
    if (cur) void wmClient?.toggleSchedule(id, !cur.enabled).catch(() => undefined);
    setState((s) => ({
      ...s,
      schedules: s.schedules.map((sch) => (sch.id === id ? { ...sch, enabled: !sch.enabled } : sch)),
    }));
  };

  const runScheduleNow = (id: string) => {
    const sch = state.schedules.find((x) => x.id === id);
    if (!sch) return;
    void wmClient?.runScheduleNow(id).catch(() => undefined);
    setState((s) => ({
      ...s,
      activity: [
        { id: `act_${Date.now()}`, ts: new Date().toISOString(), tier: "p2_silent", agentId: sch.agentId, summary: `Manual Run Now triggered: ${sch.label}` },
        ...s.activity,
      ],
    }));
  };

  const decideCard = (card: UiDecisionCard, decision: "approved" | "rejected") => {
    if (card.category === "greenlight" && decision === "approved" && card.productId) {
      void wmClient?.greenlightProduct(card.productId).catch(() => undefined);
    }
    setState((s) => ({
      ...s,
      decisionCards: s.decisionCards.map((c) => (c.id === card.id ? { ...c, status: decision } : c)),
      products:
        card.category === "greenlight" && decision === "approved" && card.productId
          ? s.products.map((p) => (p.id === card.productId ? { ...p, status: "active" } : p))
          : s.products,
      activity: [
        { id: `act_${Date.now()}`, ts: new Date().toISOString(), tier: "p1_digest", agentId: card.agentId, summary: `Founder ${decision}: ${card.title}` },
        ...s.activity,
      ],
    }));
  };

  const jumpIn = (card: UiDecisionCard) => {
    if (!card.jumpIn) return;
    setRoute(card.jumpIn.route);
    if (card.jumpIn.productId) setSelectedProductId(card.jumpIn.productId);
    if (card.jumpIn.agentId) setSelectedAgentId(card.jumpIn.agentId);
    if (card.jumpIn.surface) setActiveSurface(card.jumpIn.surface);
  };

  const createProduct = (input: { name: string; idea: string; targetCustomer: string; targetPrice: number; hasElectronics: boolean }) => {
    void wmClient?.createProduct(input).catch(() => undefined);
    const id = `prd_${Date.now()}`;
    setState((s) => ({
      ...s,
      products: [
        {
          id,
          name: input.name,
          slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          idea: input.idea,
          targetCustomer: input.targetCustomer,
          targetPrice: input.targetPrice,
          currency: "INR",
          hasElectronics: input.hasElectronics,
          status: "active",
          spendInr: 0,
          dossierEditedByOwner: false,
          dossierMarkdown: `# ${input.name}\n\n${input.idea}\nTarget: ₹${input.targetPrice}`,
          previousRoundSummary: "",
          latestRoundSummary: "Round 1 brief drafted — ready for Mira (Research).",
          stages: [
            { id: `${id}_s1`, key: "research", label: "Research", order: 1, ownerAgentId: "research", status: "briefing" },
            { id: `${id}_s2`, key: "design", label: "Design & Dev", order: 2, ownerAgentId: "design", status: "not_started" },
            { id: `${id}_s3`, key: "procurement", label: "Procurement", order: 3, ownerAgentId: "procurement", status: "not_started" },
            { id: `${id}_s4`, key: "finance", label: "Finance", order: 4, ownerAgentId: "finance", status: "not_started" },
            { id: `${id}_s5`, key: "marketing", label: "Marketing & Sales", order: 5, ownerAgentId: "marketing", status: "not_started" },
            { id: `${id}_s6`, key: "launch", label: "Launch & Feedback", order: 6, ownerAgentId: "launch_support", status: "not_started" },
          ],
        },
        ...s.products,
      ],
    }));
    setSelectedProductId(id);
  };

  const editDossier = (productId: string, markdown: string) => {
    setState((s) => ({
      ...s,
      products: s.products.map((p) => (p.id === productId ? { ...p, dossierMarkdown: markdown, dossierEditedByOwner: true } : p)),
    }));
  };

  const toggleConstraint = (constraintId: string) => {
    setState((s) => ({
      ...s,
      constraints: s.constraints.map((c) => (c.id === constraintId ? { ...c, locked: !c.locked } : c)),
    }));
  };

  const commands = useMemo<CommandEntry[]>(() => {
    const base: CommandEntry[] = [
      { id: "nav_pulse", label: "Open Company Pulse (CEO Cockpit)", category: "Work", run: () => { setRoute("work"); setSelectedProductId(null); } },
      { id: "nav_cad", label: "Open CAD Studio", category: "Surface", run: () => { setRoute("surfaces"); setActiveSurface("cad_studio"); } },
      { id: "nav_img", label: "Open Imaging Studio", category: "Surface", run: () => { setRoute("surfaces"); setActiveSurface("imaging_studio"); } },
      { id: "nav_pause", label: state.charter.globalPaused ? "Resume All Agents" : "Global Pause Company", category: "Control", run: toggleGlobalPause },
    ];
    for (const p of state.products) {
      base.push({ id: `p_${p.id}`, label: `Product: ${p.name}`, category: "Product", run: () => { setRoute("work"); setSelectedProductId(p.id); } });
    }
    for (const a of DEFAULT_AGENTS) {
      base.push({ id: `a_${a.id}`, label: `Agent: ${a.name} (${a.role})`, category: "Agent", run: () => { setRoute("agents"); setSelectedAgentId(a.id); } });
    }
    return base;
  }, [state.products, state.charter.globalPaused]);

  return (
    <WorkspaceShell
      route={route}
      onNavigate={setRoute}
      workBadge={state.products.filter((p) => p.status === "pitch" || p.stages.some((s) => s.status === "in_review")).length}
      activityBadge={pendingCount}
      globalPaused={state.charter.globalPaused}
      onToggleGlobalPause={toggleGlobalPause}
      online={state.online}
      pendingOutbox={state.pendingOutbox}
      commands={commands}
    >
      {route === "work" ? (
        <WorkPage
          state={state}
          selectedProductId={selectedProductId}
          onSelectProduct={setSelectedProductId}
          onSetPreset={setPreset}
          onIssueDirective={issueDirective}
          onToggleSchedule={toggleSchedule}
          onRunScheduleNow={runScheduleNow}
          onDecideCard={decideCard}
          onJumpIn={jumpIn}
          onCreateProduct={createProduct}
          onEditDossier={editDossier}
          onToggleConstraint={toggleConstraint}
        />
      ) : null}
      {route === "agents" ? <AgentsPage selectedAgentId={selectedAgentId} onSelectAgent={setSelectedAgentId} /> : null}
      {route === "activity" ? <ActivityPage state={state} onDecideCard={decideCard} onJumpIn={jumpIn} /> : null}
      {route === "surfaces" ? <SurfacesPage activeSurface={activeSurface} onSelectSurface={setActiveSurface} /> : null}
      {route === "settings" ? (
        <SettingsPage
          state={state}
          theme={theme}
          density={density}
          onChangeTheme={setTheme}
          onChangeDensity={setDensity}
          onPaired={(baseUrl) => {
            const conn = loadWmConnection();
            if (conn) setWmClient(new WmApiClient(conn));
            setState((s) => ({ ...s, connectedWmUrl: baseUrl, online: true }));
          }}
        />
      ) : null}
    </WorkspaceShell>
  );
}
