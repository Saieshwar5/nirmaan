-- Nirmaan Work Management System — Initial Schema (25+ tables)
-- Compatible with Cloudflare D1 (SQLite) and Node 22 node:sqlite.

CREATE TABLE IF NOT EXISTS company_charter (
  id TEXT PRIMARY KEY,
  autonomy_preset TEXT NOT NULL DEFAULT 'balanced_90',
  global_paused INTEGER NOT NULL DEFAULT 0,
  gate_overrides_json TEXT NOT NULL DEFAULT '{}',
  min_net_margin_pct REAL NOT NULL DEFAULT 30,
  max_capital_per_product_inr REAL NOT NULL DEFAULT 200000,
  min_roas_floor REAL NOT NULL DEFAULT 2.5,
  max_price_drift_pct REAL NOT NULL DEFAULT 10,
  daily_compute_cap_inr REAL NOT NULL DEFAULT 1500,
  monthly_compute_cap_inr REAL NOT NULL DEFAULT 25000,
  daily_ad_spend_cap_inr REAL NOT NULL DEFAULT 2000,
  max_vendor_follow_ups_per_day INTEGER NOT NULL DEFAULT 1,
  stall_timeout_minutes INTEGER NOT NULL DEFAULT 25,
  max_engineering_fix_cycles INTEGER NOT NULL DEFAULT 5,
  forbidden_categories_json TEXT NOT NULL DEFAULT '[]',
  focus_categories_json TEXT NOT NULL DEFAULT '[]',
  brand_voice TEXT NOT NULL DEFAULT 'Clear, honest, practical Indian consumer product brand.',
  currency TEXT NOT NULL DEFAULT 'INR',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS directives (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  proposed_charter_diff_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  actor_type TEXT NOT NULL DEFAULT 'founder',
  actor_id TEXT NOT NULL DEFAULT 'founder',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS triggers_schedules (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  cron_expr TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  last_run_at TEXT,
  next_run_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS notifications_digest (
  id TEXT PRIMARY KEY,
  tier TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  deep_link TEXT,
  delivered_desktop INTEGER NOT NULL DEFAULT 0,
  delivered_bot INTEGER NOT NULL DEFAULT 0,
  read_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  idea TEXT NOT NULL,
  target_customer TEXT NOT NULL DEFAULT '',
  target_price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  has_electronics INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  parent_product_id TEXT,
  template_id TEXT NOT NULL DEFAULT 'tpl_default',
  current_stage_id TEXT,
  actor_type TEXT NOT NULL DEFAULT 'founder',
  actor_id TEXT NOT NULL DEFAULT 'founder',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS stage_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  stages_json TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS stages (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  stage_order INTEGER NOT NULL,
  owner_agent_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started',
  stale_reason TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_stages_product ON stages(product_id);

CREATE TABLE IF NOT EXISTS rounds (
  id TEXT PRIMARY KEY,
  stage_id TEXT NOT NULL,
  round_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft_brief',
  brief_json TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  cost_inr REAL NOT NULL DEFAULT 0,
  duration_s INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_rounds_stage ON rounds(stage_id);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  product_id TEXT,
  stage_id TEXT,
  round_id TEXT,
  agent_id TEXT NOT NULL,
  title TEXT NOT NULL,
  instruction TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued',
  harness_used TEXT,
  computer_provider TEXT NOT NULL DEFAULT 'e2b_desktop',
  progress_pct INTEGER NOT NULL DEFAULT 0,
  latest_milestone TEXT NOT NULL DEFAULT '',
  delegation_json TEXT NOT NULL DEFAULT '{}',
  cost_inr REAL NOT NULL DEFAULT 0,
  actor_type TEXT NOT NULL DEFAULT 'founder',
  actor_id TEXT NOT NULL DEFAULT 'founder',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_tasks_agent ON tasks(agent_id, status);

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  task_id TEXT,
  round_id TEXT,
  agent_id TEXT NOT NULL,
  harness_id TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT 'default',
  computer_provider TEXT NOT NULL DEFAULT 'local_laptop',
  status TEXT NOT NULL DEFAULT 'running',
  checkpoint_json TEXT NOT NULL DEFAULT '{}',
  tokens_in INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  cost_inr REAL NOT NULL DEFAULT 0,
  log_ref TEXT,
  interrupted_reason TEXT,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS artifacts (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  stage_id TEXT NOT NULL,
  round_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  mime TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  source_url TEXT,
  licence_note TEXT,
  supersedes_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  actor_type TEXT NOT NULL DEFAULT 'agent',
  actor_id TEXT NOT NULL DEFAULT 'research',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_artifacts_product ON artifacts(product_id);

CREATE TABLE IF NOT EXISTS annotations (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  artifact_id TEXT NOT NULL,
  target_type TEXT NOT NULL,
  anchor_json TEXT NOT NULL,
  comment TEXT NOT NULL,
  resolved INTEGER NOT NULL DEFAULT 0,
  actor_type TEXT NOT NULL DEFAULT 'founder',
  actor_id TEXT NOT NULL DEFAULT 'founder',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS founder_constraints (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  stage_id TEXT,
  artifact_id TEXT,
  scope TEXT NOT NULL,
  target_key TEXT NOT NULL,
  locked_value_json TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  locked INTEGER NOT NULL DEFAULT 1,
  actor_type TEXT NOT NULL DEFAULT 'founder',
  actor_id TEXT NOT NULL DEFAULT 'founder',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_constraints_product ON founder_constraints(product_id, locked);

CREATE TABLE IF NOT EXISTS stall_alerts (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  stage_id TEXT,
  task_id TEXT,
  agent_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  blocker_summary TEXT NOT NULL,
  attempted_fixes_json TEXT NOT NULL DEFAULT '[]',
  proposed_options_json TEXT NOT NULL DEFAULT '[]',
  jump_in_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'open',
  resolved_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS dossiers (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL UNIQUE,
  markdown TEXT NOT NULL DEFAULT '',
  sections_json TEXT NOT NULL DEFAULT '{}',
  edited_by_owner INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS handoffs (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  from_stage_id TEXT NOT NULL,
  to_stage_id TEXT,
  content TEXT NOT NULL,
  edited_by_owner INTEGER NOT NULL DEFAULT 0,
  approved_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  round_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  target_stage_id TEXT,
  actor_type TEXT NOT NULL DEFAULT 'founder',
  actor_id TEXT NOT NULL DEFAULT 'founder',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS guidance (
  id TEXT PRIMARY KEY,
  round_id TEXT NOT NULL,
  text TEXT NOT NULL,
  created_from TEXT NOT NULL DEFAULT 'agent_page',
  actor_type TEXT NOT NULL DEFAULT 'founder',
  actor_id TEXT NOT NULL DEFAULT 'founder',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS actions (
  id TEXT PRIMARY KEY,
  product_id TEXT,
  stage_id TEXT,
  agent_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  rationale TEXT NOT NULL DEFAULT '',
  impact_summary TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  idempotency_key TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  decided_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS change_requests (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  from_stage_id TEXT NOT NULL,
  to_stage_id TEXT NOT NULL,
  from_agent_id TEXT NOT NULL,
  to_agent_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  impact_summary TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'proposed',
  decided_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS consults (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  from_stage_id TEXT NOT NULL,
  to_stage_id TEXT NOT NULL,
  from_agent_id TEXT NOT NULL,
  to_agent_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT,
  status TEXT NOT NULL DEFAULT 'proposed',
  decided_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS studio_vendors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  city TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  moq INTEGER NOT NULL DEFAULT 0,
  lead_time_days INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 0,
  contacted_at TEXT,
  last_follow_up_at TEXT,
  notes TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS studio_materials (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'material',
  unit TEXT NOT NULL DEFAULT 'kg',
  unit_cost_inr REAL NOT NULL,
  hsn_code TEXT NOT NULL DEFAULT '',
  gst_pct REAL NOT NULL DEFAULT 18,
  source_note TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS inventory_skus (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  sku_code TEXT NOT NULL UNIQUE,
  on_hand INTEGER NOT NULL DEFAULT 0,
  daily_velocity REAL NOT NULL DEFAULT 0,
  reorder_point INTEGER NOT NULL DEFAULT 50,
  warehouse TEXT NOT NULL DEFAULT 'default',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  vendor_id TEXT,
  carrier TEXT NOT NULL DEFAULT '',
  tracking_code TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'in_transit',
  eta TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  product_id TEXT,
  entry_type TEXT NOT NULL,
  amount_inr REAL NOT NULL,
  gst_inr REAL NOT NULL DEFAULT 0,
  counterparty TEXT NOT NULL DEFAULT '',
  reference TEXT NOT NULL DEFAULT '',
  booked_date TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS activity (
  id TEXT PRIMARY KEY,
  product_id TEXT,
  stage_id TEXT,
  round_id TEXT,
  agent_id TEXT,
  tier TEXT NOT NULL DEFAULT 'p2_silent',
  event_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  data_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity(created_at DESC);

CREATE TABLE IF NOT EXISTS agents_backup (
  agent_id TEXT PRIMARY KEY,
  definition_yaml TEXT NOT NULL,
  role_md TEXT NOT NULL,
  skills_json TEXT NOT NULL DEFAULT '{}',
  avatar_key TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  last_seen_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS setup_codes (
  code_hash TEXT PRIMARY KEY,
  label TEXT NOT NULL DEFAULT 'desktop',
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  request_hash TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
