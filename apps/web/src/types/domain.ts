export type ModuleId =
  | 'control-center'
  | 'acquisition-capi'
  | 'creatives'
  | 'profitability'
  | 'recommendations'
  | 'settings-rules'
  | 'super-admin';

export type DateRangePreset = 'today' | '7d' | '30d' | 'mtd' | 'custom';

export type ChannelType = 'ALL' | 'META' | 'GOOGLE' | 'TIKTOK' | 'WEB';

export interface GlobalFilters {
  dateRange: DateRangePreset;
  customStart?: string;
  customEnd?: string;
  channel: ChannelType;
  productId: string; // 'ALL' o product.id
  campaignId: string; // 'ALL' o campaign_id
}

// 0. Multi-Tenant, Integraciones, Branding Dinámico y Vista de Agencia
export type TenantPlan = 'Prueba' | 'Pro' | 'Escala';
export type TenantStatus = 'active' | 'trial' | 'suspended';
export type LoginMotionStyle =
  | 'aurora'
  | 'pulse-grid'
  | 'floating-orbs'
  | 'diagonal-beams';

export interface TenantBrandConfig {
  logo_url: string | null;
  brand_primary: string;
  brand_secondary: string;
  login_motion: LoginMotionStyle;
  tagline: string;
  email_domain: string | null;
}

export interface Tenant extends TenantBrandConfig {
  id: string;
  slug: string;
  name: string;
  initials: string;
  industry: string;
  currency: string;
  accentColor: string;
  plan: TenantPlan;
  status: TenantStatus;
  active_users: number;
  monthly_gmv: number;
  events_24h: number;
  created_at: string;
  enabled_modules: ClientModuleId[];
  enabled_integrations: IntegrationProvider[];
}

export type TenantRequestType = 'NEW_INTEGRATION' | 'SUPPORT' | 'PLAN_UPGRADE';
export type TenantRequestStatus = 'pending' | 'in_progress' | 'resolved' | 'rejected';

export interface TenantRequest {
  id: string;
  tenant_id: string;
  tenant_name: string;
  type: TenantRequestType;
  title: string;
  details: string;
  priority: 'high' | 'medium' | 'low';
  status: TenantRequestStatus;
  requested_by: string;
  created_at: string;
}

export interface PlatformActivityItem {
  id: string;
  tenant_id: string;
  tenant_name: string;
  category: 'INTEGRATION' | 'WEBHOOK' | 'RULE' | 'ACCOUNT' | 'REQUEST';
  message: string;
  timestamp: string;
}

export type ClientModuleId = Exclude<ModuleId, 'super-admin'>;

export type UserRole = 'AGENCY_ADMIN' | 'CLIENT_OWNER' | 'CLIENT_MEMBER';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  role_label: string;
  tenant_id: string | null; // null para AGENCY_ADMIN (acceso global)
  active: boolean;
  allowed_modules: ClientModuleId[];
  allowed_integrations: IntegrationProvider[];
}

export type IntegrationCategory = 'ADS_MEASUREMENT' | 'STORE_PAYMENTS';

export type IntegrationProvider =
  | 'META_ADS_CAPI'
  | 'GOOGLE_ADS_GA4'
  | 'TIKTOK_ADS_EVENTS'
  | 'SHOPIFY'
  | 'WOOCOMMERCE'
  | 'STRIPE'
  | 'MERCADO_PAGO';

export type IntegrationStatus = 'connected' | 'attention' | 'disconnected';

export type IntegrationAuthMode = 'OAUTH' | 'API_KEY';

export interface TenantIntegration {
  id: string;
  tenant_id: string;
  provider: IntegrationProvider;
  name: string;
  category: IntegrationCategory;
  auth_mode: IntegrationAuthMode;
  description: string;
  status: IntegrationStatus;
  external_account_label: string | null; // ej. "act_8841209 · Pixel 44291"
  last_sync_at: string | null;
  status_message?: string;
}

// 1. Catálogo y Configuración
export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  sale_price: number;
  base_unit_cost: number;
  base_shipping_cost: number;
  active: boolean;
}

export type CommissionScopeType = 'GLOBAL' | 'CHANNEL' | 'PAYMENT_GATEWAY' | 'PRODUCT';

export interface CommissionRule {
  id: string;
  name: string;
  scope_type: CommissionScopeType;
  scope_value: string; // ej. 'ALL', 'META', 'STRIPE', 'SKU-001'
  rate_pct: number; // ej. 3.4 para 3.4%
  fixed_fee: number; // ej. 0.30 USD
  effective_from: string; // YYYY-MM-DD
  effective_to: string | null; // null = vigente indefinidamente
  notes?: string;
}

export interface GoalTarget {
  id: string;
  period_label: string; // ej. '2026-12'
  channel: ChannelType;
  revenue_target: number;
  net_profit_target: number;
  roas_target: number;
  max_cpa_target: number;
  min_emq_target: number;
}

export interface AlertThresholds {
  min_emq_score: number;
  max_mobile_bounce_pct: number;
  min_hook_rate_pct: number;
  max_cpa_breakeven_ratio: number; // ej. 1.0 = alerta si CPA > break-even
  commission_drift_pct: number; // ej. 0.5% de desvío
  default_cooldown_hours: number;
}

// 2. Adquisición, CAPI y Creativos
export type CreativeTag = 'winner' | 'fatigue' | 'pause' | 'scale' | 'testing';

export interface AdCampaignAd {
  id: string;
  campaign_id: string;
  campaign_name: string;
  ad_name: string;
  channel: Exclude<ChannelType, 'ALL'>;
  product_id: string;
  creative_format: 'UGC Video' | 'Static Carousel' | 'Founder Story' | 'Before/After' | 'Demo 15s';
  angle: string;
  thumbnail_accent: string; // Color/gradiente visual para el mockup
  tag: CreativeTag;
  notes: string;
  spend: number;
  impressions: number;
  clicks: number;
  video_3s_views: number;
  thruplays: number;
  purchases: number;
  attributed_revenue: number;
  prev_7d_cpa: number;
  prev_7d_ctr: number;
}

export type CapiEventName = 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';

export interface CapiFunnelMetric {
  event_name: CapiEventName;
  channel: Exclude<ChannelType, 'ALL'>;
  pixel_events: number;
  capi_events: number;
  deduplicated_events: number; // Resultado tras deduplicación por event_id UNIQUE
  dedup_rate_pct: number;
  emq_score: number; // 0 - 10
}

export interface CapiEventSample {
  event_id: string; // UNIQUE en BD
  event_name: CapiEventName;
  channel: Exclude<ChannelType, 'ALL'>;
  source: 'PIXEL_AND_CAPI' | 'CAPI_ONLY' | 'PIXEL_ONLY';
  deduplicated: boolean;
  emq_score: number;
  event_time: string;
  product_id: string;
  value: number;
}

export interface WebPageMetricDaily {
  id: string;
  date: string;
  landing_path: string;
  product_id: string;
  channel: Exclude<ChannelType, 'ALL'>;
  device: 'Mobile' | 'Desktop';
  sessions: number;
  bounce_rate_pct: number;
  avg_lcp_sec: number; // Largest Contentful Paint
  checkout_rate_pct: number;
}

// 3. Órdenes, Snapshots y LTA
export interface OrderItemSnapshotRow {
  product_id: string;
  sku: string;
  product_name: string;
  channel: Exclude<ChannelType, 'ALL'>;
  units_sold: number;
  gross_revenue: number;
  sale_price_avg: number;
  unit_cost_snapshot: number;
  shipping_cost_snapshot: number;
  commission_snapshot: number; // Inmutable al momento de la orden
  allocated_cpa: number;
  net_profit: number; // sale_price - unit_cost - shipping - commission - allocated_cpa (por orden/total)
  refund_rate_pct: number;
}

export interface CustomerLtaCohort {
  cohort_month: string; // ej. '2026-07'
  channel: Exclude<ChannelType, 'ALL'>;
  product_id: string;
  customers_acquired: number;
  avg_cpa: number;
  lta_30d: number;
  lta_60d: number;
  lta_90d: number;
  lta_180d: number | null; // null si la cohorte aún no cumple 180 días
  repeat_rate_90d_pct: number;
}

// 4. Motor de Recomendaciones Automáticas
export type RecommendationPriorityTier = 1 | 2 | 3 | 4;
// 1° Integridad -> 2° UX/Embudo -> 3° Rentabilidad/Creativos -> 4° Escalado y Retención

export type RecommendationCode =
  | 'CAPI_DEGRADED_ATTRIBUTION'
  | 'COMMISSION_DRIFT_ALERT'
  | 'BOUNCE_HIGH_MOBILE'
  | 'CHECKOUT_LEAK_CAPI'
  | 'CPA_ABOVE_BREAKEVEN'
  | 'CREATIVE_FATIGUE'
  | 'SCALE_MARGIN_LTA'
  | 'LTA_CHURN_RISK_COHORT';

export type RecommendationStatus = 'pending' | 'applied' | 'dismissed';

export interface RecommendationItem {
  id: string;
  rule_code: RecommendationCode;
  priority_tier: RecommendationPriorityTier;
  tier_label: 'Integridad' | 'UX / Embudo' | 'Rentabilidad / Creativos' | 'Escalado / Retención';
  severity: 'critical' | 'high' | 'medium' | 'opportunity';
  title: string;
  summary: string;
  recommended_action: string;
  channel: ChannelType;
  product_id: string | 'ALL';
  entity_ref: string; // ej. ad_id, landing_path o cohort
  status: RecommendationStatus;
  impact_delta_pct: number | null; // Medido tras aplicar o proyectado
  min_sample_required: number;
  current_sample: number;
  cooldown_hours: number;
  cooldown_until: string | null;
  blockers: string[]; // Reglas de mayor prioridad que bloquean esta acción (ej. CAPI degradado bloquea escalado)
  created_at: string;
  updated_at: string;
}

export interface DailyTrendPoint {
  date: string;
  revenue: number;
  spend: number;
  net_profit: number;
  target_revenue: number;
}
