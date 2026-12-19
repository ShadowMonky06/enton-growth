# 03 — Contrato API Cloudflare Workers + Hono + D1 (Fases 2–4)

## Arquitectura del Backend (`apps/api`)
- **Runtime:** Cloudflare Workers (100% nativo en Cloudflare, despliegue con `wrangler deploy`).
- **Framework y validación:** Hono + TypeScript (strict) + Zod.
- **Base de datos:** Cloudflare D1 (`env.DB`), migraciones en `apps/api/migrations/`.
- **Observabilidad:** `observability.enabled = true`, `observability.traces.enabled = true` + logger JSON estructurado por dominio (`AUTH`, `TENANT`, `CAPI`, `SNAPSHOT`, `RULE_EVAL`, `COOLDOWN`, `WEBHOOK`).

## Módulos previstos en `apps/api/src/`
- `auth` & `tenants`: Login JWT, `TenantGuard` (aislamiento estricto `WHERE tenant_id = ?`) y `AgencyAdminGuard` (Vista de Agencia).
- `agency`: CRUD de empresas (`tenants`), usuarios y permisos (`allowed_modules`, `allowed_integrations`), `tenant_requests` y `audit_logs`.
- `integrations`: Catálogo dinámico (`integration_providers` + `CUSTOM_WEBHOOK`), credenciales cifradas AES-256-GCM en `tenant_integrations`, y webhooks aislados (`POST /webhooks/:provider/:tenantSlug`).
- `products` & `commissions`: Catálogo por SKU y reglas de comisión por vigencia (`effective_from`, `effective_to`) sin recálculo histórico.
- `capi` & `orders`: Deduplicación estricta `UNIQUE(tenant_id, event_id)` y cálculo inmutable de snapshots en `order_items`.
- `analytics` & `recommendations`: KPIs agregados, embudo CAPI, métricas de landing, cohortes LTA (`30/60/90/180d`) y motor de recomendaciones con guardrails (`blockers`, `min_sample`, `cooldown_hours`).
