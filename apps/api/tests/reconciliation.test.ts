import { describe, expect, it } from 'vitest';
import { evaluateDailyReconciliation } from '../src/jobs/daily-reconciliation';

describe('Conciliación diaria (Orders vs. CAPI vs. Plataformas de Anuncios)', () => {
  it('reporta conciliación sana cuando el desfase y EMQ están dentro de umbral', () => {
    const res = evaluateDailyReconciliation({
      orders_paid_count: 100,
      orders_gross_total: 8500,
      capi_purchase_count: 96,
      capi_avg_emq: 8.4,
      ad_reported_purchases: 92,
      ad_total_spend: 2400,
    });

    expect(res.has_integrity_alert).toBe(false);
    expect(res.capi_gap_pct).toBe(4);
    expect(res.ad_platform_gap_pct).toBe(8);
    expect(res.reasons).toHaveLength(0);
  });

  it('dispara alerta de integridad cuando hay fuga CAPI (>15%) o EMQ < 7.0', () => {
    const res = evaluateDailyReconciliation({
      orders_paid_count: 100,
      orders_gross_total: 8500,
      capi_purchase_count: 72,
      capi_avg_emq: 6.1,
      ad_reported_purchases: 68,
      ad_total_spend: 2400,
    });

    expect(res.has_integrity_alert).toBe(true);
    expect(res.capi_gap_pct).toBe(28);
    expect(res.ad_platform_gap_pct).toBe(32);
    expect(res.reasons.length).toBeGreaterThanOrEqual(2);
  });
});
