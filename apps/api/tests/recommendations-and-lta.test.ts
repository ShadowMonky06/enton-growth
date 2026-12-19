import { describe, expect, it } from 'vitest';
import { computeLtaCohorts } from '../src/lib/lta-calculator';
import {
  computeCooldownUntil,
  evaluateRecommendationCandidates,
  RecommendationRuleDef,
} from '../src/lib/recommendations-engine';

const RULES: RecommendationRuleDef[] = [
  {
    code: 'CAPI_DEGRADED_ATTRIBUTION',
    priority_tier: 1,
    tier_label: 'Integridad',
    severity: 'critical',
    min_sample_required: 500,
    cooldown_hours: 24,
    blockers: [],
    active: true,
  },
  {
    code: 'BOUNCE_HIGH_MOBILE',
    priority_tier: 2,
    tier_label: 'UX / Embudo',
    severity: 'high',
    min_sample_required: 1000,
    cooldown_hours: 48,
    blockers: [],
    active: true,
  },
  {
    code: 'SCALE_MARGIN_LTA',
    priority_tier: 4,
    tier_label: 'Escalado / Retención',
    severity: 'opportunity',
    min_sample_required: 100,
    cooldown_hours: 48,
    blockers: ['CAPI_DEGRADED_ATTRIBUTION'],
    active: true,
  },
];

describe('Motor de Recomendaciones (Precedencia + Guardrails)', () => {
  it('ordena estrictamente 1° Integridad -> 4° Escalado y bloquea Escalado si Integridad está activa', () => {
    const res = evaluateRecommendationCandidates(
      [
        {
          rule_code: 'SCALE_MARGIN_LTA',
          title: 'Escalar Kit Glow',
          summary: 'Buen margen',
          recommended_action: 'Subir +20%',
          channel: 'META',
          product_id: 'prod-2',
          entity_ref: 'ad-101',
          current_sample: 432,
        },
        {
          rule_code: 'CAPI_DEGRADED_ATTRIBUTION',
          title: 'CAPI degradado TikTok',
          summary: 'EMQ bajo',
          recommended_action: 'Auditar webhook',
          channel: 'TIKTOK',
          product_id: 'prod-4',
          entity_ref: 'capi_channel:TIKTOK',
          current_sample: 2200,
        },
      ],
      RULES,
      [],
      '2026-12-18T12:00:00.000Z'
    );

    expect(res.accepted).toHaveLength(2);
    expect(res.accepted[0].rule_code).toBe('CAPI_DEGRADED_ATTRIBUTION');
    expect(res.accepted[0].is_blocked).toBe(false);
    expect(res.accepted[1].rule_code).toBe('SCALE_MARGIN_LTA');
    expect(res.accepted[1].is_blocked).toBe(true);
    expect(res.accepted[1].active_blockers).toEqual(['CAPI_DEGRADED_ATTRIBUTION']);
  });

  it('descarta candidatos sin muestra mínima y evita loops si cooldown está activo', () => {
    const cooldownFuture = computeCooldownUntil('2026-12-18T12:00:00.000Z', 48);

    const res = evaluateRecommendationCandidates(
      [
        {
          rule_code: 'BOUNCE_HIGH_MOBILE',
          title: 'Rebote alto sin muestra',
          summary: 'Pocas sesiones',
          recommended_action: 'Esperar',
          channel: 'META',
          product_id: 'prod-1',
          entity_ref: '/lp/nueva',
          current_sample: 120, // < 1000
        },
        {
          rule_code: 'SCALE_MARGIN_LTA',
          title: 'Escalar en cooldown',
          summary: 'Ya aplicada ayer',
          recommended_action: 'Subir +20%',
          channel: 'META',
          product_id: 'prod-2',
          entity_ref: 'ad-101',
          current_sample: 432,
        },
      ],
      RULES,
      [
        {
          rule_code: 'SCALE_MARGIN_LTA',
          entity_ref: 'ad-101',
          channel: 'META',
          status: 'applied',
          cooldown_until: cooldownFuture,
        },
      ],
      '2026-12-19T10:00:00.000Z'
    );

    expect(res.accepted).toHaveLength(0);
    expect(res.skipped).toEqual([
      {
        rule_code: 'BOUNCE_HIGH_MOBILE',
        entity_ref: '/lp/nueva',
        reason: 'MIN_SAMPLE_NOT_MET',
      },
      {
        rule_code: 'SCALE_MARGIN_LTA',
        entity_ref: 'ad-101',
        reason: 'COOLDOWN_ACTIVE',
      },
    ]);
  });
});

describe('Cálculo de Cohortes LTA (30/60/90/180d)', () => {
  it('calcula LTA acumulado, tasa de recompra 90d, ratio LTA:CPA y deja lta_180d en null si no maduró', () => {
    const cohorts = computeLtaCohorts(
      [
        // Cohorte madura (2026-06, >180 días al 2026-12-18)
        {
          customer_id: 'c1',
          first_channel: 'META',
          first_product_id: 'prod-2',
          first_ordered_at: '2026-06-01T10:00:00Z',
          acquisition_cpa: 25,
        },
        {
          customer_id: 'c2',
          first_channel: 'META',
          first_product_id: 'prod-2',
          first_ordered_at: '2026-06-05T10:00:00Z',
          acquisition_cpa: 35,
        },
        // Cohorte joven (2026-10, <180 días al 2026-12-18)
        {
          customer_id: 'c3',
          first_channel: 'TIKTOK',
          first_product_id: 'prod-4',
          first_ordered_at: '2026-10-15T10:00:00Z',
          acquisition_cpa: 30,
        },
      ],
      [
        // c1 compra día 0 ($100), día 45 ($60), día 120 ($80)
        { customer_id: 'c1', ordered_at: '2026-06-01T10:00:00Z', gross_total: 100 },
        { customer_id: 'c1', ordered_at: '2026-07-16T10:00:00Z', gross_total: 60 },
        { customer_id: 'c1', ordered_at: '2026-09-29T10:00:00Z', gross_total: 80 },
        // c2 solo compra día 0 ($100)
        { customer_id: 'c2', ordered_at: '2026-06-05T10:00:00Z', gross_total: 100 },
        // c3 compra día 0 ($70)
        { customer_id: 'c3', ordered_at: '2026-10-15T10:00:00Z', gross_total: 70 },
      ],
      '2026-12-18T12:00:00Z'
    );

    expect(cohorts).toHaveLength(2);

    const juneMeta = cohorts.find((c) => c.cohort_month === '2026-06')!;
    expect(juneMeta.customers_acquired).toBe(2);
    expect(juneMeta.avg_cpa).toBe(30);
    expect(juneMeta.lta_30d).toBe(100);
    expect(juneMeta.lta_60d).toBe(130); // (100+60 + 100) / 2
    expect(juneMeta.lta_90d).toBe(130);
    expect(juneMeta.lta_180d).toBe(170); // (240 + 100) / 2
    expect(juneMeta.repeat_rate_90d_pct).toBe(50); // 1 de 2 repitió
    expect(juneMeta.lta90_to_cpa_ratio).toBe(4.33); // 130 / 30

    const octTiktok = cohorts.find((c) => c.cohort_month === '2026-10')!;
    expect(octTiktok.lta_30d).toBe(70);
    expect(octTiktok.lta_180d).toBeNull(); // Aún no cumple 180 días
  });
});
