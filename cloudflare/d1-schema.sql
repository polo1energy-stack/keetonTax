-- THE KEETON TAXFLOW — Cloudflare D1 SQLite Schema
-- Deploy with: npx wrangler d1 execute keeton-taxflow-db --remote --file=./cloudflare/d1-schema.sql

CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'taxpayer',
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_login_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  return_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL,
  receipt_number TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  verified_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tax_returns (
  return_id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  tax_year INTEGER NOT NULL,
  client_name TEXT NOT NULL,
  filing_status TEXT NOT NULL,
  state_code TEXT NOT NULL,
  status TEXT NOT NULL,
  pipeline_stage TEXT NOT NULL,
  order_id TEXT,
  agi REAL NOT NULL,
  total_income REAL NOT NULL,
  schedule_c_net_profit REAL NOT NULL,
  total_tax REAL NOT NULL,
  refund_amount REAL NOT NULL,
  amount_owed REAL NOT NULL,
  state_tax_balance REAL NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS section_records (
  id TEXT PRIMARY KEY,
  return_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  section_group TEXT NOT NULL,
  section_id TEXT NOT NULL,
  title TEXT NOT NULL,
  completeness_percent INTEGER NOT NULL,
  summary_text TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id TEXT PRIMARY KEY,
  return_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  audit_type TEXT NOT NULL,
  risk_score REAL NOT NULL,
  summary TEXT NOT NULL,
  report_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS filing_artifacts (
  artifact_id TEXT PRIMARY KEY,
  return_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  artifact_type TEXT NOT NULL,
  receipt_code TEXT NOT NULL,
  signer_name TEXT,
  metadata_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_owner ON orders(owner_id, verified_at);
CREATE INDEX IF NOT EXISTS idx_returns_owner ON tax_returns(owner_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_sections_return ON section_records(return_id, owner_id);
CREATE INDEX IF NOT EXISTS idx_audits_return ON audit_logs(return_id, owner_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_return ON filing_artifacts(return_id, owner_id);
