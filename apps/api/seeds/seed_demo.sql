-- ============================================================================
-- Enton Growth — Datos Semilla Realistas (Idempotente para Cloudflare D1)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Catálogo dinámico de integraciones (incluye CUSTOM_WEBHOOK para día 0)
INSERT OR IGNORE INTO integration_providers (code, name, category, auth_mode, description) VALUES
  ('META_ADS_CAPI', 'Facebook / Instagram Ads + Medición Servidor', 'ADS_MEASUREMENT', 'OAUTH', 'Sincroniza gasto, anuncios, videos y eventos de compra sin duplicados.'),
  ('GOOGLE_ADS_GA4', 'Google Ads + Google Analytics', 'ADS_MEASUREMENT', 'OAUTH', 'Trae campañas de búsqueda/Shopping, visitas y velocidad de páginas.'),
  ('TIKTOK_ADS_EVENTS', 'TikTok Ads + Eventos de Compra', 'ADS_MEASUREMENT', 'OAUTH', 'Sincroniza anuncios de video, retención y compras atribuidas.'),
  ('SHOPIFY', 'Shopify (Pedidos y Catálogo)', 'STORE_PAYMENTS', 'OAUTH', 'Recibe ventas en tiempo real, productos, costos y devoluciones.'),
  ('WOOCOMMERCE', 'WooCommerce', 'STORE_PAYMENTS', 'API_KEY', 'Conexión para tiendas WordPress mediante clave REST y webhook.'),
  ('STRIPE', 'Stripe (Comisiones Reales)', 'STORE_PAYMENTS', 'API_KEY', 'Valida la comisión exacta cobrada por tarjeta en cada venta.'),
  ('MERCADO_PAGO', 'Mercado Pago', 'STORE_PAYMENTS', 'OAUTH', 'Conecta cobros locales en LATAM y sus comisiones por cuotas.'),
  ('CUSTOM_WEBHOOK', 'Webhook Genérico (n8n / Make / ERP)', 'STORE_PAYMENTS', 'WEBHOOK', 'Ingesta inmediata en tiempo real para cualquier tienda o ERP.');

-- 2. Empresas (Tenants)
INSERT OR IGNORE INTO tenants (id, slug, name, industry, currency, plan, status, enabled_modules, enabled_integrations) VALUES
  ('tenant-lumia', 'lumia-skincare', 'Lumia Skincare', 'Belleza y Cuidado', 'USD', 'Escala', 'active',
   '["control-center","acquisition-capi","creatives","profitability","recommendations","settings-rules"]',
   '["META_ADS_CAPI","GOOGLE_ADS_GA4","TIKTOK_ADS_EVENTS","SHOPIFY","STRIPE"]'),
  ('tenant-fitcore', 'fitcore-latam', 'FitCore Suplementos', 'Salud y Nutrición', 'USD', 'Pro', 'active',
   '["control-center","creatives","profitability","recommendations"]',
   '["META_ADS_CAPI","WOOCOMMERCE","MERCADO_PAGO"]'),
  ('tenant-casanube', 'casa-nube', 'Casa Nube Hogar', 'Hogar y Deco', 'USD', 'Prueba', 'trial',
   '["control-center","profitability","settings-rules"]',
   '["META_ADS_CAPI","SHOPIFY"]'),
  ('tenant-boreal', 'boreal-cafe', 'Boreal Café de Especialidad', 'Alimentos y Bebidas', 'USD', 'Pro', 'suspended',
   '["control-center","creatives","profitability"]',
   '["META_ADS_CAPI","SHOPIFY","STRIPE"]');

-- 3. Usuarios (TODO: CONECTAR_REAL — Reemplazar password_hash con bcrypt/scrypt real en Fase 2)
INSERT OR IGNORE INTO users (id, email, password_hash, name, role, role_label, tenant_id, active, allowed_modules, allowed_integrations) VALUES
  ('usr-agency-1', 'admin@entongrowth.com', 'DEMO_HASH_REPLACE_IN_PHASE2', 'Moisés Echevarría', 'AGENCY_ADMIN', 'Administrador de Agencia', NULL, 1,
   '["control-center","acquisition-capi","creatives","profitability","recommendations","settings-rules"]',
   '["META_ADS_CAPI","GOOGLE_ADS_GA4","TIKTOK_ADS_EVENTS","SHOPIFY","WOOCOMMERCE","STRIPE","MERCADO_PAGO","CUSTOM_WEBHOOK"]'),
  ('usr-lumia-1', 'valeria@lumiaskincare.com', 'DEMO_HASH_REPLACE_IN_PHASE2', 'Valeria Méndez', 'CLIENT_OWNER', 'Directora Comercial', 'tenant-lumia', 1,
   '["control-center","acquisition-capi","creatives","profitability","recommendations","settings-rules"]',
   '["META_ADS_CAPI","GOOGLE_ADS_GA4","TIKTOK_ADS_EVENTS","SHOPIFY","STRIPE"]'),
  ('usr-fitcore-1', 'camila@fitcore.com', 'DEMO_HASH_REPLACE_IN_PHASE2', 'Camila Rojas', 'CLIENT_MEMBER', 'Gerente de Ventas', 'tenant-fitcore', 1,
   '["control-center","creatives","profitability","recommendations"]',
   '["META_ADS_CAPI","WOOCOMMERCE","MERCADO_PAGO"]'),
  ('usr-casanube-1', 'diego@casanube.pe', 'DEMO_HASH_REPLACE_IN_PHASE2', 'Diego Paredes', 'CLIENT_OWNER', 'Fundador', 'tenant-casanube', 1,
   '["control-center","profitability","settings-rules"]',
   '["META_ADS_CAPI","SHOPIFY"]');

-- 4. Integraciones por empresa
INSERT OR IGNORE INTO tenant_integrations (id, tenant_id, provider_code, status, external_account_id, external_account_label, webhook_secret, last_sync_at, last_error) VALUES
  ('int-lumia-meta', 'tenant-lumia', 'META_ADS_CAPI', 'connected', 'act_884120', 'Cuenta #884120 · Píxel 442910', 'whsec_lumia_meta_demo', '2026-12-18 23:40:00', NULL),
  ('int-lumia-google', 'tenant-lumia', 'GOOGLE_ADS_GA4', 'connected', '402-881-9921', 'MCC 402-881-9921 · GA4 G-LUMIA9', 'whsec_lumia_google_demo', '2026-12-18 23:35:00', NULL),
  ('int-lumia-tiktok', 'tenant-lumia', 'TIKTOK_ADS_EVENTS', 'attention', '719204', 'Advertiser #719204 · Píxel TT-882', 'whsec_lumia_tt_demo', '2026-12-18 23:05:00', 'Calidad de medición baja (6.1/10)'),
  ('int-lumia-shopify', 'tenant-lumia', 'SHOPIFY', 'connected', 'lumia-skincare.myshopify.com', 'lumia-skincare.myshopify.com', 'whsec_lumia_shopify_demo', '2026-12-18 23:55:00', NULL),
  ('int-lumia-stripe', 'tenant-lumia', 'STRIPE', 'connected', 'acct_1PqLumiaLive', 'acct_1PqLumiaLive', 'whsec_lumia_stripe_demo', '2026-12-18 23:55:00', NULL),
  ('int-fit-meta', 'tenant-fitcore', 'META_ADS_CAPI', 'connected', 'act_551902', 'Cuenta #551902 · Píxel 993012', 'whsec_fit_meta_demo', '2026-12-18 23:30:00', NULL),
  ('int-fit-woo', 'tenant-fitcore', 'WOOCOMMERCE', 'connected', 'tienda.fitcorelatam.com', 'tienda.fitcorelatam.com', 'whsec_fit_woo_demo', '2026-12-18 23:50:00', NULL);

-- 5. Peticiones de clientes (Vista de Agencia)
INSERT OR IGNORE INTO tenant_requests (id, tenant_id, type, title, details, priority, status, requested_by) VALUES
  ('req-01', 'tenant-fitcore', 'NEW_INTEGRATION', 'Solicita integración nativa con Tiendanube', 'Migrarán su tienda en enero; actualmente usan webhook genérico.', 'high', 'pending', 'Camila Rojas'),
  ('req-02', 'tenant-casanube', 'NEW_INTEGRATION', 'Solicita conectar pasarela Culqi (Perú)', 'Validación de comisiones locales en PEN y USD.', 'high', 'in_progress', 'Diego Paredes'),
  ('req-03', 'tenant-lumia', 'PLAN_UPGRADE', 'Ampliar cupo a 12 usuarios y 2 marcas adicionales', 'Sumar equipo creativo y nueva línea capilar.', 'medium', 'pending', 'Valeria Méndez');

-- 6. Catálogo de productos (Lumia Skincare)
INSERT OR IGNORE INTO products (id, tenant_id, sku, name, category, sale_price, base_unit_cost, base_shipping_cost) VALUES
  ('prod-1', 'tenant-lumia', 'SERUM-VITC-30', 'Serum Vitamina C 20% Pro', 'Skincare', 58.0, 11.5, 5.8),
  ('prod-2', 'tenant-lumia', 'KIT-GLOW-DUO', 'Kit Rutina Glow Completo', 'Bundles', 112.0, 24.0, 7.2),
  ('prod-3', 'tenant-lumia', 'CREMA-BARRERA', 'Crema Reparadora Ceramidas', 'Skincare', 46.0, 10.2, 5.5),
  ('prod-4', 'tenant-lumia', 'COLAGENO-PRO', 'Colágeno Hidrolizado 300g', 'Suplementos', 68.0, 15.8, 6.4);

-- 7. Reglas de comisión con vigencia
INSERT OR IGNORE INTO commission_rules (id, tenant_id, name, scope_type, scope_value, rate_pct, fixed_fee, effective_from, effective_to, notes) VALUES
  ('comm-1', 'tenant-lumia', 'Pasarela Stripe Tarjeta Crédito', 'PAYMENT_GATEWAY', 'STRIPE', 3.4, 0.30, '2026-01-01', NULL, 'Tarifa vigente USD'),
  ('comm-2', 'tenant-lumia', 'Comisión Plataforma Shopify Plus', 'GLOBAL', 'ALL', 0.6, 0.00, '2026-06-01', NULL, 'Fee sobre ventas'),
  ('comm-3', 'tenant-lumia', 'Fee Afiliados TikTok Shop', 'CHANNEL', 'TIKTOK', 8.0, 0.00, '2026-09-01', NULL, 'Comisión creadores TikTok'),
  ('comm-4', 'tenant-lumia', 'Pasarela Stripe (Histórica 2025)', 'PAYMENT_GATEWAY', 'STRIPE', 2.9, 0.30, '2025-01-01', '2025-12-31', 'Regla histórica cerrada');

-- 8. Metas y umbrales
INSERT OR IGNORE INTO goals_targets (id, tenant_id, period_label, channel, revenue_target, net_profit_target, roas_target, max_cpa_target, min_emq_target) VALUES
  ('goal-all', 'tenant-lumia', '2026-12', 'ALL', 185000, 44000, 3.2, 24.0, 7.5),
  ('goal-meta', 'tenant-lumia', '2026-12', 'META', 95000, 22500, 3.1, 24.5, 7.8),
  ('goal-google', 'tenant-lumia', '2026-12', 'GOOGLE', 48000, 13200, 3.8, 21.0, 7.5),
  ('goal-tiktok', 'tenant-lumia', '2026-12', 'TIKTOK', 28000, 5100, 2.7, 22.0, 7.2);

INSERT OR IGNORE INTO alert_thresholds (tenant_id, min_emq_score, max_mobile_bounce_pct, min_hook_rate_pct, max_cpa_breakeven_ratio, commission_drift_pct, default_cooldown_hours) VALUES
  ('tenant-lumia', 7.0, 58.0, 28.0, 1.0, 0.5, 48);

-- 9. Anuncios y métricas diarias
INSERT OR IGNORE INTO ad_campaigns_ads (id, tenant_id, external_ad_id, campaign_id, campaign_name, ad_name, channel, product_id, creative_format, angle, tag, notes) VALUES
  ('ad-101', 'tenant-lumia', 'meta_ad_101', 'camp-meta-scale', 'META_BOF_KitGlow_Scale', 'UGC_Dermatóloga_3Errores_V2', 'META', 'prod-2', 'UGC Video', 'Autoridad médica + ahorro en bundle', 'scale', 'Anuncio más rentable del mes.'),
  ('ad-102', 'tenant-lumia', 'meta_ad_102', 'camp-meta-tof', 'META_TOF_SerumVitC_Broad', 'BeforeAfter_Manchas_14Dias', 'META', 'prod-1', 'Before/After', 'Prueba visual rápida (14 días)', 'fatigue', 'CTR cayó 24%; renovar primeros 3s.');

INSERT OR IGNORE INTO ad_metrics_daily (id, tenant_id, date, ad_id, spend, impressions, clicks, video_3s_views, thruplays, purchases, attributed_revenue) VALUES
  ('amd-1', 'tenant-lumia', '2026-12-18', 'ad-101', 420.0, 21000, 580, 8820, 3450, 15, 1680.0),
  ('amd-2', 'tenant-lumia', '2026-12-18', 'ad-102', 360.0, 17500, 270, 4200, 1210, 9, 522.0);

-- 10. Eventos CAPI deduplicados y páginas web
INSERT OR IGNORE INTO capi_events (id, tenant_id, event_id, event_name, channel, source, deduplicated, emq_score, product_id, value, event_time) VALUES
  ('ce-1', 'tenant-lumia', 'evt_20261218_99481a', 'Purchase', 'META', 'PIXEL_AND_CAPI', 1, 8.8, 'prod-2', 112.0, '2026-12-18 22:54:11'),
  ('ce-2', 'tenant-lumia', 'evt_20261218_99482b', 'Purchase', 'TIKTOK', 'CAPI_ONLY', 1, 6.1, 'prod-4', 68.0, '2026-12-18 22:51:04');

INSERT OR IGNORE INTO web_page_metrics_daily (id, tenant_id, date, landing_path, product_id, channel, device, sessions, bounce_rate_pct, avg_lcp_sec, checkout_rate_pct) VALUES
  ('wp-1', 'tenant-lumia', '2026-12-18', '/lp/kit-glow-oferta', 'prod-2', 'META', 'Mobile', 1420, 41.2, 2.1, 6.4),
  ('wp-3', 'tenant-lumia', '2026-12-18', '/lp/colageno-rutina', 'prod-4', 'TIKTOK', 'Mobile', 1144, 66.4, 4.3, 2.9);

-- 11. Clientes, órdenes, snapshots inmutables y cohortes LTA
INSERT OR IGNORE INTO customers (id, tenant_id, external_customer_id, email_hash, first_channel, first_ordered_at) VALUES
  ('cust-1', 'tenant-lumia', 'shop_cust_9001', 'sha256_demo_1', 'META', '2026-10-12 14:20:00');

INSERT OR IGNORE INTO orders (id, tenant_id, external_order_id, customer_id, channel, payment_gateway, ad_id, status, gross_total, ordered_at) VALUES
  ('ord-1', 'tenant-lumia', 'SHOP-10482', 'cust-1', 'META', 'STRIPE', 'ad-101', 'paid', 112.0, '2026-12-18 22:54:11');

INSERT OR IGNORE INTO order_items (id, tenant_id, order_id, product_id, quantity, sale_price, unit_cost_snapshot, shipping_cost_snapshot, commission_snapshot, allocated_cpa, net_profit) VALUES
  ('oi-1', 'tenant-lumia', 'ord-1', 'prod-2', 1, 112.0, 24.0, 7.2, 4.78, 28.70, 47.32);

INSERT OR IGNORE INTO customer_lta_snapshots (id, tenant_id, cohort_month, channel, product_id, customers_acquired, avg_cpa, lta_30d, lta_60d, lta_90d, lta_180d, repeat_rate_90d_pct) VALUES
  ('lta-1', 'tenant-lumia', '2026-06', 'META', 'prod-2', 380, 27.4, 118, 149, 184, 242, 38.4),
  ('lta-2', 'tenant-lumia', '2026-09', 'TIKTOK', 'prod-4', 290, 28.9, 69, 79, 88, NULL, 16.8);

-- 12. Reglas del motor de recomendaciones (orden estricto 1 -> 4) y log inicial
INSERT OR IGNORE INTO recommendation_rules (code, priority_tier, tier_label, severity, condition_json, min_sample_required, cooldown_hours, blockers_json) VALUES
  ('CAPI_DEGRADED_ATTRIBUTION', 1, 'Integridad', 'critical', '{"emq_lt":7.0,"dedup_lt":85}', 500, 24, '[]'),
  ('COMMISSION_DRIFT_ALERT', 1, 'Integridad', 'high', '{"drift_pct_gt":0.5}', 100, 72, '[]'),
  ('BOUNCE_HIGH_MOBILE', 2, 'UX / Embudo', 'high', '{"mobile_bounce_gt":58,"lcp_gt":3.0}', 1000, 48, '[]'),
  ('CHECKOUT_LEAK_CAPI', 2, 'UX / Embudo', 'medium', '{"checkout_drop_gt":75}', 300, 48, '[]'),
  ('CPA_ABOVE_BREAKEVEN', 3, 'Rentabilidad / Creativos', 'critical', '{"cpa_gt_breakeven":true}', 50, 48, '[]'),
  ('CREATIVE_FATIGUE', 3, 'Rentabilidad / Creativos', 'high', '{"ctr_drop_pct_gt":20,"hook_lt":28}', 20000, 72, '[]'),
  ('SCALE_MARGIN_LTA', 4, 'Escalado / Retención', 'opportunity', '{"net_margin_pct_gt":25,"lta90_cpa_gt":3.5}', 100, 48, '["CAPI_DEGRADED_ATTRIBUTION"]'),
  ('LTA_CHURN_RISK_COHORT', 4, 'Escalado / Retención', 'medium', '{"repeat_90d_lt":20}', 100, 168, '["CAPI_DEGRADED_ATTRIBUTION"]');

INSERT OR IGNORE INTO recommendations_log (id, tenant_id, rule_code, priority_tier, severity, title, summary, recommended_action, channel, product_id, entity_ref, status, current_sample) VALUES
  ('rec-01', 'tenant-lumia', 'CAPI_DEGRADED_ATTRIBUTION', 1, 'critical', 'Medición incompleta en TikTok (Calidad 6.1 / 10)', 'El 25.9% de eventos TikTok llegan incompletos.', 'Revisar conexión TikTok Events API.', 'TIKTOK', 'prod-4', 'Conexión TikTok', 'pending', 2290),
  ('rec-08', 'tenant-lumia', 'LTA_CHURN_RISK_COHORT', 4, 'medium', 'Baja recompra en clientes de TikTok de septiembre', 'Solo 16.8% repitió compra a 90 días.', 'Activar recordatorio de reposición al día 25.', 'TIKTOK', 'prod-4', 'Clientes Septiembre · TikTok', 'pending', 290);
