import {
  Activity,
  Bot,
  Briefcase,
  Command,
  Layers,
  PauseCircle,
  PlayCircle,
  Search,
  Settings,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

export type NavRoute = "work" | "agents" | "activity" | "surfaces" | "settings";

export interface CommandEntry {
  id: string;
  label: string;
  category: string;
  run: () => void;
}

interface WorkspaceShellProps {
  route: NavRoute;
  onNavigate: (r: NavRoute) => void;
  workBadge: number;
  activityBadge: number;
  globalPaused: boolean;
  onToggleGlobalPause: () => void;
  online: boolean;
  pendingOutbox: number;
  commands: CommandEntry[];
  children: ReactNode;
}

export function WorkspaceShell(props: WorkspaceShellProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        setQuery("");
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredCommands = props.commands.filter(
    (c) =>
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.category.toLowerCase().includes(query.toLowerCase()),
  );

  const navItems: Array<{ id: NavRoute; label: string; icon: ReactNode; badge?: number }> = [
    { id: "work", label: "Work", icon: <Briefcase size={19} />, badge: props.workBadge },
    { id: "agents", label: "Agents", icon: <Bot size={19} /> },
    { id: "activity", label: "Activity", icon: <Activity size={19} />, badge: props.activityBadge },
    { id: "surfaces", label: "Surfaces", icon: <Layers size={19} /> },
  ];

  return (
    <div className="nrm-shell">
      <aside className="nrm-rail" aria-label="Primary navigation">
        <button
          className="nrm-nav-btn"
          title="Command Palette (Ctrl+K)"
          aria-label="Open Command Palette"
          onClick={() => setPaletteOpen(true)}
        >
          <Command size={18} />
        </button>

        <nav className="nrm-rail-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className="nrm-nav-btn"
              title={item.label}
              aria-label={item.badge ? `${item.label}, ${item.badge} waiting` : item.label}
              aria-current={props.route === item.id ? "page" : undefined}
              onClick={() => props.onNavigate(item.id)}
            >
              {item.icon}
              {item.badge ? <span className="nrm-nav-badge">{item.badge > 99 ? "99+" : item.badge}</span> : null}
            </button>
          ))}
        </nav>

        <button
          className="nrm-nav-btn"
          title={props.globalPaused ? "Resume Company" : "Global Pause"}
          aria-label={props.globalPaused ? "Resume all agents" : "Pause all agents"}
          onClick={props.onToggleGlobalPause}
          style={{ color: props.globalPaused ? "var(--danger)" : "var(--muted)" }}
        >
          {props.globalPaused ? <PlayCircle size={19} /> : <PauseCircle size={19} />}
        </button>

        <button
          className="nrm-nav-btn"
          title="Settings"
          aria-label="Settings"
          aria-current={props.route === "settings" ? "page" : undefined}
          onClick={() => props.onNavigate("settings")}
        >
          <Settings size={19} />
        </button>
      </aside>

      <main className="nrm-frame">
        {props.globalPaused ? (
          <div className="nrm-banner" role="status">
            <span>
              <strong>Global Pause active</strong> — all 12 autonomous agents and 24/7 schedules are halted.
            </span>
            <button className="nrm-btn nrm-btn-primary" onClick={props.onToggleGlobalPause}>
              Resume Company
            </button>
          </div>
        ) : null}

        {!props.online || props.pendingOutbox > 0 ? (
          <div className="nrm-banner" role="status">
            <span>
              Offline mode · <strong>{props.pendingOutbox}</strong> changes queued in local SQLite outbox.
            </span>
          </div>
        ) : null}

        {props.children}
      </main>

      {paletteOpen ? (
        <div className="nrm-modal-backdrop" onClick={() => setPaletteOpen(false)}>
          <div className="nrm-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Command Palette">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <Search size={16} color="var(--muted)" />
              <input
                autoFocus
                className="nrm-input"
                placeholder="Jump to product, agent, surface, or action... (Esc to close)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              {filteredCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  className="nrm-row"
                  style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer", textAlign: "left" }}
                  onClick={() => {
                    cmd.run();
                    setPaletteOpen(false);
                  }}
                >
                  <span>{cmd.label}</span>
                  <span className="nrm-pill">{cmd.category}</span>
                </button>
              ))}
              {filteredCommands.length === 0 ? (
                <p style={{ color: "var(--muted)", padding: 12 }}>No matching commands.</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
