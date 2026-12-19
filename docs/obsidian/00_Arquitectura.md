# 00 — Arquitectura del Dashboard de Venta Digital y Pauta

## Estado actual
- **Fases completadas:** Fase 0 (Mockup Visual Interactivo Multi-Tenant + Vista de Agencia), Fase 1 (Esquema SQL Multi-Tenant + Seeds en Cloudflare D1 `enton-growth-db`), Fase 2 (Auth JWT, Agencia, Productos, Comisiones, Snapshots Inmutables y CAPI deduplicado), Fase 3 (Motor de Recomendaciones con guardrails y Cohortes LTA 30/60/90/180d) y Fase 4 (Integración Frontend ↔ API Workers con fallback controlado + Cron Trigger de conciliación diaria `0 6 * * *`).
- **Deploy listo en Cloudflare:** Backend (`apps/api` → `npx wrangler deploy`), Base D1 (`enton-growth-db` → `npm run db:migrate:remote`), Frontend (`apps/web` → Cloudflare Pages con `VITE_API_URL`).

## Stack objetivo (100% Cloudflare)
- **Frontend (`apps/web`):** React 18 + TypeScript (strict) + Vite 6 + Tailwind CSS 3 + Lucide React + Recharts 2 → **Cloudflare Pages**.
- **Backend (`apps/api`):** **Cloudflare Workers + Hono + TypeScript + Zod** (arquitectura modular por dominio, logs JSON estructurados con `observability.enabled` + `traces.enabled`).
- **Base de Datos (`apps/api/migrations`):** **Cloudflare D1 (SQLite)** con aislamiento multi-tenant por `tenant_id` y snapshots históricos inmutables.

## Decisiones arquitectónicas clave (Fase 0)
1. **Contratos 1:1 en `apps/web/src/types/domain.ts`:** Las interfaces TypeScript replican los nombres de tablas y columnas del esquema relacional (`order_items`, `commission_rules`, `capi_events`, `customer_lta_snapshots`, `recommendations_log`) para evitar traducciones costosas al conectar NestJS en Fase 4.
2. **Inmutabilidad de snapshots históricos:** `commission_rules` tiene vigencias (`effective_from`, `effective_to`), pero la rentabilidad en Módulo 4 siempre se calcula sobre `order_items.commission_snapshot`.
3. **Logging estructurado en frontend (`apps/web/src/lib/logger.ts`):** Wrapper trazable por dominio (`CAPI`, `SNAPSHOT`, `RULE_EVAL`, `COOLDOWN`, `COMMISSION`, `FILTERS`, `UI`) con visor integrado en la interfaz.
4. **Guardrails en Módulo 5:** Las acciones de escalado quedan bloqueadas si existe un blocker activo de Nivel 1 (Integridad) en estado `pending`.
5. **Accesibilidad comercial y Tema Claro/Oscuro circular:** Todas las etiquetas visibles están redactadas en español comercial LATAM sin alterar los contratos técnicos de `domain.ts`. El cambio de tema cubre toda la paleta (superficies, etiquetas, encabezados degradados de anuncios y series Recharts) y se anima con una expansión circular nítida (`circle(0px → radioMax)`) desde el botón Sol/Luna en la esquina superior derecha.
6. **Inicio de sesión, Vista de Agencia y Permisos Granulares:** Flujo en 3 contextos separados (`LoginScreen` → `Vista de Agencia` como dashboard aparte para `AGENCY_ADMIN` → `Dashboard de Empresa` aislado para clientes). Autenticación PBKDF2-SHA256 (100k iteraciones, Web Crypto nativo), branding dinámico por empresa (`?empresa=<slug>` o dominio de correo), extracción automática de colores dominantes del logo (`colorExtractor.ts`) y Splash Screen personalizado al iniciar sesión (`BrandSplashLoader.tsx`).
