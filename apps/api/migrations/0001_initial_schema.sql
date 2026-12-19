-- ============================================================================
-- Enton Growth — Fase 1: Esquema Relacional Multi-Tenant para Cloudflare D1 (SQLite)
-- Incluye: Multi-Tenant, Usuarios/Permisos, Integraciones dinámicas, Super Admin,
-- Catálogo, Comisiones por vigencia, CAPI deduplicado, Snapshots inmutables,
-- Cohortes LTA y Motor de Recomendaciones con guardrails.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ----------------------------------------------------------------------------
-- 0. MULTI-TENANT, USUARIOS, PERMISOS, INTEGRACIONES Y VISTA DE AGENCIA
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  industry TEXT NOT NULL DEFAULT 'Comercio Electrónico',
  currency TEXT NOT NULL DEFAULT 'USD',
  timezone TEXT NOT NULL DEFAULT 'America/Lima',
  plan TEXT NOT NULL DEFAULT 'Prueba' CHECK (plan IN ('Prueba', 'Pro', 'Escala')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trial', 'suspended')),
  enabled_modules TEXT NOT NULL DEFAULT '["control-center"]',
  enabled_integrations TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('AGENCY_ADMIN', 'CLIENT_OWNER', 'CLIENT_MEMBER')),
  role_label TEXT NOT NULL DEFAULT 'Usuario Comercial',
  tenant_id TEXT REFERENCES tenants(id) ON DELETE SET NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  allowed_modules TEXT NOT NULL DEFAULT '["control-center"]',
  allowed_integrations TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS integration_providers (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('ADS_MEASUREMENT', 'STORE_PAYMENTS')),
  auth_mode TEXT NOT NULL CHECK (auth_mode IN ('OAUTH', 'API_KEY', 'WEBHOOK')),
  description TEXT NOT NULL,
  config_schema_json TEXT NOT NULL DEFAULT '{}',
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tenant_integrations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  provider_code TEXT NOT NULL REFERENCES integration_providers(code) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'disconnected' CHECK (status IN ('connected', 'attention', 'disconnected')),
  credentials_encrypted TEXT,
  external_account_id TEXT,
  external_account_label TEXT,
  webhook_secret TEXT NOT NULL,
  config_json TEXT NOT NULL DEFAULT '{}',
  last_sync_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, provider_code)
);

CREATE TABLE IF NOT EXISTS tenant_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('NEW_INTEGRATION', 'SUPPORT', 'PLAN_UPGRADE')),
  title TEXT NOT NULL,
  details TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved', 'rejected')),
  requested_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE SET NULL,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('INTEGRATION', 'WEBHOOK', 'RULE', 'ACCOUNT', 'REQUEST')),
  event TEXT NOT NULL,
  message TEXT NOT NULL,
  payload_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ----------------------------------------------------------------------------
-- 1. CATÁLOGO Y CONFIGURACIÓN
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  sale_price REAL NOT NULL CHECK (sale_price >= 0),
  base_unit_cost REAL NOT NULL CHECK (base_unit_cost >= 0),
  base_shipping_cost REAL NOT NULL DEFAULT 0 CHECK (base_shipping_cost >= 0),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, sku)
);

CREATE TABLE IF NOT EXISTS commission_rules (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('GLOBAL', 'CHANNEL', 'PAYMENT_GATEWAY', 'PRODUCT')),
  scope_value TEXT NOT NULL,
  rate_pct REAL NOT NULL DEFAULT 0 CHECK (rate_pct >= 0),
  fixed_fee REAL NOT NULL DEFAULT 0 CHECK (fixed_fee >= 0),
  effective_from TEXT NOT NULL, -- YYYY-MM-DD
  effective_to TEXT,            -- NULL = vigente indefinidamente
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS goals_targets (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  period_label TEXT NOT NULL, -- YYYY-MM
  channel TEXT NOT NULL CHECK (channel IN ('ALL', 'META', 'GOOGLE', 'TIKTOK', 'WEB')),
  revenue_target REAL NOT NULL DEFAULT 0,
  net_profit_target REAL NOT NULL DEFAULT 0,
  roas_target REAL NOT NULL DEFAULT 0,
  max_cpa_target REAL NOT NULL DEFAULT 0,
  min_emq_target REAL NOT NULL DEFAULT 7.0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, period_label, channel)
);

CREATE TABLE IF NOT EXISTS alert_thresholds (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  min_emq_score REAL NOT NULL DEFAULT 7.0,
  max_mobile_bounce_pct REAL NOT NULL DEFAULT 58.0,
  min_hook_rate_pct REAL NOT NULL DEFAULT 28.0,
  max_cpa_breakeven_ratio REAL NOT NULL DEFAULT 1.0,
  commission_drift_pct REAL NOT NULL DEFAULT 0.5,
  default_cooldown_hours INTEGER NOT NULL DEFAULT 48,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ----------------------------------------------------------------------------
-- 2. ADQUISICIÓN, CAPI Y CREATIVOS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ad_campaigns_ads (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  external_ad_id TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  campaign_name TEXT NOT NULL,
  ad_name TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('META', 'GOOGLE', 'TIKTOK', 'WEB')),
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  creative_format TEXT NOT NULL,
  angle TEXT,
  tag TEXT NOT NULL DEFAULT 'testing' CHECK (tag IN ('winner', 'fatigue', 'pause', 'scale', 'testing')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, external_ad_id)
);

CREATE TABLE IF NOT EXISTS ad_metrics_daily (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  date TEXT NOT NULL, -- YYYY-MM-DD
  ad_id TEXT NOT NULL REFERENCES ad_campaigns_ads(id) ON DELETE CASCADE,
  spend REAL NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  video_3s_views INTEGER NOT NULL DEFAULT 0,
  thruplays INTEGER NOT NULL DEFAULT 0,
  purchases INTEGER NOT NULL DEFAULT 0,
  attributed_revenue REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, date, ad_id)
);

CREATE TABLE IF NOT EXISTS capi_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL,
  event_name TEXT NOT NULL CHECK (event_name IN ('ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase')),
  channel TEXT NOT NULL CHECK (channel IN ('META', 'GOOGLE', 'TIKTOK', 'WEB')),
  source TEXT NOT NULL CHECK (source IN ('PIXEL_AND_CAPI', 'CAPI_ONLY', 'PIXEL_ONLY')),
  deduplicated INTEGER NOT NULL DEFAULT 1 CHECK (deduplicated IN (0, 1)),
  emq_score REAL NOT NULL CHECK (emq_score >= 0 AND emq_score <= 10),
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  value REAL NOT NULL DEFAULT 0,
  event_time TEXT NOT NULL,
  raw_payload_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, event_id)
);

CREATE TABLE IF NOT EXISTS web_page_metrics_daily (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  date TEXT NOT NULL, -- YYYY-MM-DD
  landing_path TEXT NOT NULL,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  channel TEXT NOT NULL CHECK (channel IN ('META', 'GOOGLE', 'TIKTOK', 'WEB')),
  device TEXT NOT NULL CHECK (device IN ('Mobile', 'Desktop')),
  sessions INTEGER NOT NULL DEFAULT 0,
  bounce_rate_pct REAL NOT NULL DEFAULT 0,
  avg_lcp_sec REAL NOT NULL DEFAULT 0,
  checkout_rate_pct REAL NOT NULL DEFAULT 0,
  UNIQUE (tenant_id, date, landing_path, channel, device)
);

-- ----------------------------------------------------------------------------
-- 3. CLIENTES, ÓRDENES Y UNIT ECONOMICS (SNAPSHOTS HISTÓRICOS INMUTABLES)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  external_customer_id TEXT NOT NULL,
  email_hash TEXT,
  first_channel TEXT NOT NULL CHECK (first_channel IN ('META', 'GOOGLE', 'TIKTOK', 'WEB')),
  first_ordered_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, external_customer_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  external_order_id TEXT NOT NULL,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  channel TEXT NOT NULL CHECK (channel IN ('META', 'GOOGLE', 'TIKTOK', 'WEB')),
  payment_gateway TEXT NOT NULL DEFAULT 'STRIPE',
  ad_id TEXT REFERENCES ad_campaigns_ads(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'refunded', 'partial_refund', 'cancelled')),
  gross_total REAL NOT NULL DEFAULT 0,
  ordered_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, external_order_id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  sale_price REAL NOT NULL,
  unit_cost_snapshot REAL NOT NULL,
  shipping_cost_snapshot REAL NOT NULL,
  commission_snapshot REAL NOT NULL,
  allocated_cpa REAL NOT NULL DEFAULT 0,
  net_profit REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_lta_snapshots (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  cohort_month TEXT NOT NULL, -- YYYY-MM
  channel TEXT NOT NULL CHECK (channel IN ('META', 'GOOGLE', 'TIKTOK', 'WEB')),
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  customers_acquired INTEGER NOT NULL DEFAULT 0,
  avg_cpa REAL NOT NULL DEFAULT 0,
  lta_30d REAL NOT NULL DEFAULT 0,
  lta_60d REAL NOT NULL DEFAULT 0,
  lta_90d REAL NOT NULL DEFAULT 0,
  lta_180d REAL,
  repeat_rate_90d_pct REAL NOT NULL DEFAULT 0,
  calculated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, cohort_month, channel, product_id)
);

-- ----------------------------------------------------------------------------
-- 4. MOTOR DE RECOMENDACIONES AUTOMÁTICAS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS recommendation_rules (
  code TEXT PRIMARY KEY,
  priority_tier INTEGER NOT NULL CHECK (priority_tier BETWEEN 1 AND 4),
  tier_label TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'opportunity')),
  condition_json TEXT NOT NULL,
  min_sample_required INTEGER NOT NULL DEFAULT 50,
  cooldown_hours INTEGER NOT NULL DEFAULT 48,
  blockers_json TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS recommendations_log (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  rule_code TEXT NOT NULL REFERENCES recommendation_rules(code) ON DELETE RESTRICT,
  priority_tier INTEGER NOT NULL CHECK (priority_tier BETWEEN 1 AND 4),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'opportunity')),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('ALL', 'META', 'GOOGLE', 'TIKTOK', 'WEB')),
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  entity_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'dismissed')),
  impact_delta_pct REAL,
  current_sample INTEGER NOT NULL DEFAULT 0,
  cooldown_until TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ----------------------------------------------------------------------------
-- 5. ÍNDICES COMPUESTOS (MULTI-TENANT + CONSULTAS ANALÍTICAS)
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_users_tenant
  ON users (tenant_id, active);

CREATE INDEX IF NOT EXISTS idx_tenant_integrations_tenant_status
  ON tenant_integrations (tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_tenant_requests_status_created
  ON tenant_requests (status, created_at);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created
  ON audit_logs (tenant_id, created_at);

CREATE INDEX IF NOT EXISTS idx_commission_rules_tenant_scope_eff
  ON commission_rules (tenant_id, scope_type, effective_from);

CREATE INDEX IF NOT EXISTS idx_ad_metrics_tenant_date_ad
  ON ad_metrics_daily (tenant_id, date, ad_id);

CREATE INDEX IF NOT EXISTS idx_capi_events_tenant_time_channel
  ON capi_events (tenant_id, event_time, channel);

CREATE INDEX IF NOT EXISTS idx_web_page_metrics_tenant_date
  ON web_page_metrics_daily (tenant_id, date, channel);

CREATE INDEX IF NOT EXISTS idx_orders_tenant_customer_ordered
  ON orders (tenant_id, customer_id, ordered_at);

CREATE INDEX IF NOT EXISTS idx_order_items_tenant_product
  ON order_items (tenant_id, product_id);

CREATE INDEX IF NOT EXISTS idx_order_items_tenant_order
  ON order_items (tenant_id, order_id);

CREATE INDEX IF NOT EXISTS idx_recommendations_tenant_status_tier
  ON recommendations_log (tenant_id, status, priority_tier);
