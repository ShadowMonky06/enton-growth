import { ChannelType, OrderItemSnapshotRow } from '../types/domain';

// TODO: CONECTAR_REAL — Parametrizar moneda/locale desde configuración de cuenta en backend
export function formatCurrency(value: number, decimals = 0): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatChannelLabel(channel: ChannelType): string {
  switch (channel) {
    case 'ALL':
      return 'Todos los canales';
    case 'META':
      return 'Facebook / Instagram';
    case 'GOOGLE':
      return 'Google';
    case 'TIKTOK':
      return 'TikTok';
    case 'WEB':
      return 'Tienda Web (Directo)';
  }
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatRoas(value: number): string {
  return `${value.toFixed(2)}x`;
}

export interface UnitEconomicsMetrics {
  contributionBeforeCpa: number;
  maxCpaBreakeven: number;
  breakevenRoas: number;
  netMarginPerUnit: number;
  netMarginPct: number;
  actualRoas: number;
}

/**
 * Cálculo puro de Unit Economics sobre snapshots históricos de órdenes.
 * Evita recalcular comisiones pasadas cuando cambia commission_rules.
 */
export function computeUnitEconomics(row: OrderItemSnapshotRow): UnitEconomicsMetrics {
  const contributionBeforeCpa =
    row.sale_price_avg -
    row.unit_cost_snapshot -
    row.shipping_cost_snapshot -
    row.commission_snapshot;

  const maxCpaBreakeven = Math.max(contributionBeforeCpa, 0);
  const breakevenRoas =
    maxCpaBreakeven > 0 ? row.sale_price_avg / maxCpaBreakeven : Infinity;

  const netMarginPerUnit = contributionBeforeCpa - row.allocated_cpa;
  const netMarginPct =
    row.sale_price_avg > 0 ? (netMarginPerUnit / row.sale_price_avg) * 100 : 0;

  const actualRoas =
    row.allocated_cpa > 0 ? row.sale_price_avg / row.allocated_cpa : 0;

  return {
    contributionBeforeCpa,
    maxCpaBreakeven,
    breakevenRoas,
    netMarginPerUnit,
    netMarginPct,
    actualRoas,
  };
}
