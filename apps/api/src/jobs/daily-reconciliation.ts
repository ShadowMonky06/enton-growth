import { apiLogger } from '../lib/logger';

export interface ReconciliationInput {
  orders_paid_count: number;
  orders_gross_total: number;
  capi_purchase_count: number;
  capi_avg_emq: number;
  ad_reported_purchases: number;
  ad_total_spend: number;
}

export interface ReconciliationSummary {
  orders_paid_count: number;
  capi_purchase_count: number;
  ad_reported_purchases: number;
  capi_gap_pct: number;
  ad_platform_gap_pct: number;
  capi_avg_emq: number;
  has_integrity_alert: boolean;
  reasons: string[];
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Compara órdenes cobradas reales vs. eventos Purchase en CAPI vs. compras reportadas por plataformas de anuncios.
 */
export function evaluateDailyReconciliation(
  input: ReconciliationInput
): ReconciliationSummary {
  const baseOrders = Math.max(input.orders_paid_count, 1);
  const capiGapPct =
    input.orders_paid_count > 0
      ? round2(
          (Math.abs(input.orders_paid_count - input.capi_purchase_count) /
            baseOrders) *
            100
        )
      : 0;
  const adGapPct =
    input.orders_paid_count > 0
      ? round2(
          (Math.abs(input.orders_paid_count - input.ad_reported_purchases) /
            baseOrders) *
            100
        )
      : 0;

  const reasons: string[] = [];
  if (input.orders_paid_count > 0 && capiGapPct > 15) {
    reasons.push(
      `Desfase CAPI vs. Órdenes reales de ${capiGapPct}% (${input.capi_purchase_count} vs. ${input.orders_paid_count}).`
    );
  }
  if (input.capi_purchase_count > 0 && input.capi_avg_emq < 7.0) {
    reasons.push(
      `Calidad EMQ promedio degradada (${input.capi_avg_emq.toFixed(1)}/10 < 7.0).`
    );
  }
  if (input.orders_paid_count > 0 && adGapPct > 25) {
    reasons.push(
      `Desfase entre plataformas de anuncios y órdenes reales de ${adGapPct}%.`
    );
  }

  return {
    orders_paid_count: input.orders_paid_count,
    capi_purchase_count: input.capi_purchase_count,
    ad_reported_purchases: input.ad_reported_purchases,
    capi_gap_pct: capiGapPct,
    ad_platform_gap_pct: adGapPct,
    capi_avg_emq: round2(input.capi_avg_emq),
    has_integrity_alert: reasons.length > 0,
    reasons,
  };
}

/**
 * Ejecuta la conciliación diaria para todos los tenants activos en Cloudflare D1.
 */
export async function runDailyReconciliationAllTenants(
  db: D1Database,
  dateIso: string
): Promise<{ tenant_id: string; summary: ReconciliationSummary }[]> {
  const dateOnly = dateIso.slice(0, 10);
  const { results: activeTenants } = await db
    .prepare(`SELECT id FROM tenants WHERE status IN ('active', 'trial')`)
    .all<{ id: string }>();

  const outputs: { tenant_id: string; summary: ReconciliationSummary }[] = [];

  for (const tenant of activeTenants) {
    const [ordersAgg, capiAgg, adsAgg] = await Promise.all([
      db
        .prepare(
          `SELECT COUNT(*) AS cnt, COALESCE(SUM(gross_total), 0) AS total
           FROM orders
           WHERE tenant_id = ? AND status = 'paid' AND substr(ordered_at, 1, 10) = ?`
        )
        .bind(tenant.id, dateOnly)
        .first<{ cnt: number; total: number }>(),
      db
        .prepare(
          `SELECT COUNT(*) AS cnt, COALESCE(AVG(emq_score), 0) AS avg_emq
           FROM capi_events
           WHERE tenant_id = ? AND event_name = 'Purchase' AND substr(event_time, 1, 10) = ?`
        )
        .bind(tenant.id, dateOnly)
        .first<{ cnt: number; avg_emq: number }>(),
      db
        .prepare(
          `SELECT COALESCE(SUM(purchases), 0) AS purchases, COALESCE(SUM(spend), 0) AS spend
           FROM ad_metrics_daily
           WHERE tenant_id = ? AND date = ?`
        )
        .bind(tenant.id, dateOnly)
        .first<{ purchases: number; spend: number }>(),
    ]);

    const summary = evaluateDailyReconciliation({
      orders_paid_count: ordersAgg?.cnt ?? 0,
      orders_gross_total: ordersAgg?.total ?? 0,
      capi_purchase_count: capiAgg?.cnt ?? 0,
      capi_avg_emq: capiAgg?.avg_emq ?? 0,
      ad_reported_purchases: adsAgg?.purchases ?? 0,
      ad_total_spend: adsAgg?.spend ?? 0,
    });

    outputs.push({ tenant_id: tenant.id, summary });

    apiLogger.info(
      'ANALYTICS',
      summary.has_integrity_alert
        ? 'RECONCILIATION_DRIFT_DETECTED'
        : 'RECONCILIATION_OK',
      {
        tenant_id: tenant.id,
        date: dateOnly,
        ...summary,
      }
    );

    await db
      .prepare(
        `INSERT INTO audit_logs (id, tenant_id, category, event, message, payload_json)
         VALUES (?, ?, 'INTEGRATION', ?, ?, ?)`
      )
      .bind(
        `audit-${crypto.randomUUID().slice(0, 8)}`,
        tenant.id,
        summary.has_integrity_alert
          ? 'DAILY_RECONCILIATION_ALERT'
          : 'DAILY_RECONCILIATION_OK',
        summary.has_integrity_alert
          ? `Conciliación ${dateOnly}: ${summary.reasons.join(' ')}`
          : `Conciliación ${dateOnly} sin desvíos (${summary.orders_paid_count} órdenes).`,
        JSON.stringify(summary)
      )
      .run();
  }

  return outputs;
}
