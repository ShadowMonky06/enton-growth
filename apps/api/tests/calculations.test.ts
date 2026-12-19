import { describe, expect, it } from 'vitest';
import { signJwt, verifyJwt } from '../src/lib/auth';
import {
  calculateOrderItemSnapshot,
  calculateUnitCommission,
  CommissionRuleRow,
  resolveApplicableCommissions,
} from '../src/lib/calculations';

const SAMPLE_RULES: CommissionRuleRow[] = [
  {
    id: 'comm-stripe-2025',
    name: 'Stripe 2025',
    scope_type: 'PAYMENT_GATEWAY',
    scope_value: 'STRIPE',
    rate_pct: 2.9,
    fixed_fee: 0.3,
    effective_from: '2025-01-01',
    effective_to: '2025-12-31',
  },
  {
    id: 'comm-stripe-2026',
    name: 'Stripe 2026',
    scope_type: 'PAYMENT_GATEWAY',
    scope_value: 'STRIPE',
    rate_pct: 3.4,
    fixed_fee: 0.3,
    effective_from: '2026-01-01',
    effective_to: null,
  },
  {
    id: 'comm-shopify',
    name: 'Shopify Global',
    scope_type: 'GLOBAL',
    scope_value: 'ALL',
    rate_pct: 0.6,
    fixed_fee: 0,
    effective_from: '2026-06-01',
    effective_to: null,
  },
  {
    id: 'comm-tiktok',
    name: 'Afiliados TikTok',
    scope_type: 'CHANNEL',
    scope_value: 'TIKTOK',
    rate_pct: 8.0,
    fixed_fee: 0,
    effective_from: '2026-09-01',
    effective_to: null,
  },
];

describe('Comisiones por vigencia y Snapshots inmutables', () => {
  it('aplica solo la regla histórica vigente en 2025 sin mezclar reglas de 2026', () => {
    const applicable = resolveApplicableCommissions(
      SAMPLE_RULES,
      '2025-11-15',
      'META',
      'STRIPE',
      'KIT-GLOW-DUO'
    );
    expect(applicable.map((r) => r.id)).toEqual(['comm-stripe-2025']);
    const unitComm = calculateUnitCommission(100, applicable);
    expect(unitComm).toBe(3.2); // 2.9% de 100 + 0.30
  });

  it('acumula reglas vigentes de GLOBAL + PAYMENT_GATEWAY + CHANNEL en TikTok 2026', () => {
    const applicable = resolveApplicableCommissions(
      SAMPLE_RULES,
      '2026-12-18',
      'TIKTOK',
      'STRIPE',
      'COLAGENO-PRO'
    );
    expect(applicable.map((r) => r.id)).toEqual([
      'comm-stripe-2026',
      'comm-shopify',
      'comm-tiktok',
    ]);
    // 68 * (3.4 + 0.6 + 8.0)% + 0.30 = 68 * 0.12 + 0.30 = 8.16 + 0.30 = 8.46
    expect(calculateUnitCommission(68, applicable)).toBe(8.46);
  });

  it('calcula correctamente snapshot rentable (Kit Glow en Meta)', () => {
    const snap = calculateOrderItemSnapshot({
      quantity: 1,
      sale_price: 112,
      unit_cost: 24,
      shipping_cost: 7.2,
      allocated_cpa: 28.7,
      ordered_date: '2026-12-18',
      channel: 'META',
      payment_gateway: 'STRIPE',
      product_sku: 'KIT-GLOW-DUO',
      commission_rules: SAMPLE_RULES,
    });

    // Comisión: 112 * 4.0% + 0.30 = 4.48 + 0.30 = 4.78
    expect(snap.commission_snapshot).toBe(4.78);
    // Contribución antes de CPA: 112 - 24 - 7.2 - 4.78 = 76.02
    expect(snap.breakeven_cpa).toBe(76.02);
    // Margen neto: 76.02 - 28.70 = 47.32
    expect(snap.net_profit).toBe(47.32);
    expect(snap.applied_rule_ids).toEqual(['comm-stripe-2026', 'comm-shopify']);
  });

  it('detecta margen neto negativo cuando CPA supera el break-even', () => {
    const snap = calculateOrderItemSnapshot({
      quantity: 2,
      sale_price: 58,
      unit_cost: 11.5,
      shipping_cost: 5.8,
      allocated_cpa: 40.0,
      ordered_date: '2026-12-18',
      channel: 'META',
      payment_gateway: 'STRIPE',
      product_sku: 'SERUM-VITC-30',
      commission_rules: SAMPLE_RULES,
    });

    // Comisión: 58 * 4% + 0.30 = 2.62 -> BE CPA = 58 - 11.5 - 5.8 - 2.62 = 38.08
    expect(snap.commission_snapshot).toBe(2.62);
    expect(snap.breakeven_cpa).toBe(38.08);
    // (38.08 - 40.0) * 2 = -3.84
    expect(snap.net_profit).toBe(-3.84);
  });
});

describe('Autenticación JWT HS256 (Web Crypto)', () => {
  it('firma y verifica un token multi-tenant válido y rechaza tokens alterados', async () => {
    const secret = 'test-secret-enton-growth';
    const token = await signJwt(
      {
        userId: 'usr-lumia-1',
        email: 'valeria@lumiaskincare.com',
        name: 'Valeria Méndez',
        role: 'CLIENT_OWNER',
        tenantId: 'tenant-lumia',
        allowedModules: ['control-center', 'profitability'],
        allowedIntegrations: ['META_ADS_CAPI', 'SHOPIFY'],
      },
      secret
    );

    const verified = await verifyJwt(token, secret);
    expect(verified).not.toBeNull();
    expect(verified?.tenantId).toBe('tenant-lumia');
    expect(verified?.allowedModules).toEqual(['control-center', 'profitability']);

    // Token con firma adulterada debe ser rechazado
    const tampered = `${token.slice(0, -4)}XXXX`;
    const rejected = await verifyJwt(tampered, secret);
    expect(rejected).toBeNull();
  });
});
