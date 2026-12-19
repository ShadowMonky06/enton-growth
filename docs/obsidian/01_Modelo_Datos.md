# 01 — Modelo de Datos (Cloudflare D1 / SQLite Multi-Tenant)

Migración ejecutada: `apps/api/migrations/0001_initial_schema.sql` (20 tablas + 12 índices compuestos) y datos semilla idempotentes en `apps/api/seeds/seed_demo.sql`.

## Dominios y tablas implementadas (Fase 1)
- **Multi-Tenant, Usuarios, Permisos y Vista de Agencia:**
  - `tenants` (`id`, `slug` UNIQUE, `name`, `plan`, `status`, `currency`, `timezone`, `enabled_modules` JSONB, `enabled_integrations` JSONB)
  - `tenant_users` (`tenant_id`, `user_id`, `role`: `agency_admin` | `client_owner` | `client_member`, `active`, `allowed_modules` JSONB, `allowed_integrations` JSONB)
  - `integration_providers` (catálogo dinámico de conectores + `CUSTOM_WEBHOOK`)
  - `tenant_integrations` (`tenant_id`, `provider_code`, `status`, `credentials_encrypted`, `external_account_id`, `webhook_secret`, `last_sync_at`)
  - `tenant_requests` (peticiones de nuevas integraciones, soporte y ampliaciones de plan)
  - `audit_logs` (actividad global multi-tenant para la Vista de Agencia)
- **Catálogo y Configuración** (todas con `tenant_id` + RLS):
  - `products` (`sku`, `sale_price`, `base_unit_cost`, `base_shipping_cost`)
  - `commission_rules` (`scope_type`, `scope_value`, `rate_pct`, `fixed_fee`, `effective_from`, `effective_to`)
  - `goals_targets` (`period_label`, `channel`, `revenue_target`, `net_profit_target`, `roas_target`, `max_cpa_target`, `min_emq_target`)
- **Adquisición, CAPI y Creativos:**
  - `ad_campaigns_ads`
  - `ad_metrics_daily`
  - `capi_events` (`event_id` UNIQUE para deduplicación estricta)
  - `web_page_metrics_daily` (rebote, dispositivo, LCP, checkout rate)
- **Clientes, Órdenes y Unit Economics:**
  - `customers`
  - `orders`
  - `order_items` (`unit_cost_snapshot`, `shipping_cost_snapshot`, `commission_snapshot`, `allocated_cpa`, `net_profit`)
  - `customer_lta_snapshots` (30, 60, 90, 180 días)
- **Motor de Recomendaciones:**
  - `recommendation_rules` (`condition_json` JSONB, `priority_tier`, `min_sample`, `cooldown_hours`, `blockers`)
  - `recommendations_log` (`status`, `impact_delta_pct`, `cooldown_until`)

## Índices compuestos previstos
- `(date, ad_id)` en `ad_metrics_daily`
- `(customer_id, ordered_at)` en `orders`
- `(scope_type, effective_from)` en `commission_rules`
- `UNIQUE (event_id)` en `capi_events`
