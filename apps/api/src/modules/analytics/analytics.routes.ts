import { Hono } from 'hono';
import {
  computeLtaCohorts,
  LtaCustomerInput,
  LtaOrderInput,
} from '../../lib/lta-calculator';
import { apiLogger } from '../../lib/logger';
import {
  requireAuth,
  requireTenantContext,
} from '../../middleware/auth.middleware';
import { AppEnv } from '../../types/env';

export const analyticsRoutes = new Hono<AppEnv>();

analyticsRoutes.use('*', requireAuth, requireTenantContext);

analyticsRoutes.get('/summary', async (c) => {
  const tenantId = c.get('tenantId');
  const channel = c.req.query('channel') || 'ALL';

  const orderTotals = await c.env.DB.prepare(
    `SELECT COALESCE(SUM(oi.sale_price * oi.quantity), 0) AS total_revenue,
            COALESCE(SUM(oi.net_profit), 0) AS total_net_profit,
            COALESCE(SUM(oi.quantity), 0) AS total_units,
            COALESCE(SUM(oi.allocated_cpa * oi.quantity), 0) AS total_spend
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id AND o.tenant_id = oi.tenant_id
     WHERE oi.tenant_id = ? AND o.status = 'paid'
       AND (? = 'ALL' OR o.channel = ?)`
  )
    .bind(tenantId, channel, channel)
    .first<{
      total_revenue: number;
      total_net_profit: number;
      total_units: number;
      total_spend: number;
    }>();

  const capiQuality = await c.env.DB.prepare(
    `SELECT COALESCE(ROUND(AVG(emq_score), 2), 0) AS avg_emq,
            COUNT(*) AS total_events
     FROM capi_events
     WHERE tenant_id = ? AND (? = 'ALL' OR channel = ?)`
  )
    .bind(tenantId, channel, channel)
    .first<{ avg_emq: number; total_events: number }>();

  const goal = await c.env.DB.prepare(
    `SELECT period_label, channel, revenue_target, net_profit_target, roas_target, max_cpa_target, min_emq_target
     FROM goals_targets
     WHERE tenant_id = ? AND channel = ?
     ORDER BY period_label DESC
     LIMIT 1`
  )
    .bind(tenantId, channel)
    .first();

  return c.json({
    tenant_id: tenantId,
    channel,
    summary: {
      total_revenue: orderTotals?.total_revenue ?? 0,
      total_net_profit: orderTotals?.total_net_profit ?? 0,
      total_units: orderTotals?.total_units ?? 0,
      total_spend: orderTotals?.total_spend ?? 0,
      avg_emq: capiQuality?.avg_emq ?? 0,
      capi_events_count: capiQuality?.total_events ?? 0,
    },
    goal: goal ?? null,
  });
});

analyticsRoutes.get('/lta-cohorts', async (c) => {
  const tenantId = c.get('tenantId');
  const { results } = await c.env.DB.prepare(
    `SELECT id, cohort_month, channel, product_id, customers_acquired, avg_cpa,
            lta_30d, lta_60d, lta_90d, lta_180d, repeat_rate_90d_pct,
            CASE WHEN avg_cpa > 0 THEN ROUND(lta_90d / avg_cpa, 2) ELSE 0 END AS lta90_to_cpa_ratio,
            calculated_at
     FROM customer_lta_snapshots
     WHERE tenant_id = ?
     ORDER BY cohort_month ASC`
  )
    .bind(tenantId)
    .all();

  return c.json({ cohorts: results });
});

analyticsRoutes.post('/lta-cohorts/recalculate', async (c) => {
  const tenantId = c.get('tenantId');
  const nowIso = new Date().toISOString();

  const { results: custRows } = await c.env.DB.prepare(
    `SELECT c.id AS customer_id,
            c.first_channel,
            c.first_ordered_at,
            (SELECT oi.product_id FROM orders o2
             JOIN order_items oi ON oi.order_id = o2.id
             WHERE o2.customer_id = c.id AND o2.tenant_id = c.tenant_id
             ORDER BY o2.ordered_at ASC LIMIT 1) AS first_product_id,
            COALESCE((SELECT AVG(oi.allocated_cpa) FROM orders o2
             JOIN order_items oi ON oi.order_id = o2.id
             WHERE o2.customer_id = c.id AND o2.tenant_id = c.tenant_id
             ORDER BY o2.ordered_at ASC LIMIT 1), 0) AS acquisition_cpa
     FROM customers c
     WHERE c.tenant_id = ?`
  )
    .bind(tenantId)
    .all<LtaCustomerInput>();

  const { results: orderRows } = await c.env.DB.prepare(
    `SELECT customer_id, ordered_at, gross_total
     FROM orders
     WHERE tenant_id = ? AND status = 'paid'`
  )
    .bind(tenantId)
    .all<LtaOrderInput>();

  const cohorts = computeLtaCohorts(custRows, orderRows, nowIso);

  for (const cohort of cohorts) {
    const id = `lta-${crypto.randomUUID().slice(0, 8)}`;
    await c.env.DB.prepare(
      `INSERT INTO customer_lta_snapshots
         (id, tenant_id, cohort_month, channel, product_id, customers_acquired, avg_cpa, lta_30d, lta_60d, lta_90d, lta_180d, repeat_rate_90d_pct, calculated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT (tenant_id, cohort_month, channel, product_id)
       DO UPDATE SET
         customers_acquired = excluded.customers_acquired,
         avg_cpa = excluded.avg_cpa,
         lta_30d = excluded.lta_30d,
         lta_60d = excluded.lta_60d,
         lta_90d = excluded.lta_90d,
         lta_180d = excluded.lta_180d,
         repeat_rate_90d_pct = excluded.repeat_rate_90d_pct,
         calculated_at = datetime('now')`
    )
      .bind(
        id,
        tenantId,
        cohort.cohort_month,
        cohort.channel,
        cohort.product_id,
        cohort.customers_acquired,
        cohort.avg_cpa,
        cohort.lta_30d,
        cohort.lta_60d,
        cohort.lta_90d,
        cohort.lta_180d,
        cohort.repeat_rate_90d_pct
      )
      .run();
  }

  apiLogger.info('ANALYTICS', 'LTA_COHORTS_RECALCULATED', {
    tenant_id: tenantId,
    cohorts_count: cohorts.length,
  });

  return c.json({ recalculated_at: nowIso, cohorts });
});
