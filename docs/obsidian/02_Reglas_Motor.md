# 02 — Reglas del Motor de Recomendaciones

## Orden obligatorio de precedencia
1. **Nivel 1 — Integridad:**
   - `CAPI_DEGRADED_ATTRIBUTION`
   - `COMMISSION_DRIFT_ALERT`
2. **Nivel 2 — UX / Embudo:**
   - `BOUNCE_HIGH_MOBILE`
   - `CHECKOUT_LEAK_CAPI`
3. **Nivel 3 — Rentabilidad / Creativos:**
   - `CPA_ABOVE_BREAKEVEN`
   - `CREATIVE_FATIGUE`
4. **Nivel 4 — Escalado y Retención:**
   - `SCALE_MARGIN_LTA`
   - `LTA_CHURN_RISK_COHORT`

## Guardrails anti-loops y anti-falsos positivos
- **Blockers:** Reglas de Nivel 1 activas (`pending`) bloquean la ejecución de reglas de Nivel 4 en el mismo canal/entidad.
- **Muestra mínima (`min_sample`):** No se emite recomendación accionable si `current_sample < min_sample_required`.
- **Cooldown (`cooldown_hours`):** Al marcar una recomendación como `applied` o `dismissed`, se calcula `cooldown_until` para evitar re-disparos repetitivos.
- **Medición de impacto (`impact_delta_pct`):** Comparación post-acción tras ventana de estabilización.

## Conciliación Diaria Automática (Cloudflare Cron Trigger)
- Programada en `apps/api/wrangler.jsonc` (`0 6 * * *` UTC) mediante el handler `scheduled` en `apps/api/src/index.ts` → `apps/api/src/jobs/daily-reconciliation.ts`.
- Compara diariamente por cada empresa activa: `orders` (cobradas reales) vs. `capi_events` (`Purchase` + EMQ promedio) vs. `ad_metrics_daily` (compras reportadas por plataforma).
- Dispara alerta en `audit_logs` y logs JSON estructurados si el desfase CAPI supera 15%, si el desfase de plataformas supera 25%, o si el EMQ promedio cae por debajo de `7.0`.
