# `apps/api` — Backend Cloudflare Workers + Hono + D1

Servicio backend 100% nativo en **Cloudflare Workers + Hono + TypeScript + Zod + Cloudflare D1 (SQLite)**.

## Comandos Fase 1 (Base de Datos D1 Local)

```powershell
cd d:\Marketing\apps\api
npm install
npm run db:migrate:local
npm run db:seed:local
npm run db:verify:local
```

## Módulos previstos (Fases 2–3)
- `auth` & `tenants`: Login JWT, `TenantGuard` (aislamiento estricto por `tenant_id`) y `AgencyAdminGuard`.
- `integrations`: Catálogo dinámico (`integration_providers` + `CUSTOM_WEBHOOK`), credenciales cifradas AES-256-GCM y webhooks aislados.
- `products` & `commissions`: Catálogo y reglas de comisión por vigencia (`effective_from`, `effective_to`) sin recálculo histórico.
- `capi` & `orders`: Deduplicación estricta `UNIQUE(tenant_id, event_id)` y snapshots inmutables en `order_items`.
- `analytics` & `recommendations`: KPIs, embudo, cohortes LTA (`30/60/90/180d`) y motor de recomendaciones con guardrails (`blockers`, `min_sample`, `cooldown_hours`).
