export type CommissionScopeType =
  | 'GLOBAL'
  | 'CHANNEL'
  | 'PAYMENT_GATEWAY'
  | 'PRODUCT';

export interface CommissionRuleRow {
  id: string;
  name: string;
  scope_type: CommissionScopeType;
  scope_value: string;
  rate_pct: number;
  fixed_fee: number;
  effective_from: string; // YYYY-MM-DD
  effective_to: string | null; // YYYY-MM-DD | null
}

export interface OrderItemSnapshotInput {
  quantity: number;
  sale_price: number;
  unit_cost: number;
  shipping_cost: number;
  allocated_cpa: number;
  ordered_date: string; // YYYY-MM-DD
  channel: string;
  payment_gateway: string;
  product_sku: string;
  commission_rules: CommissionRuleRow[];
}

export interface OrderItemSnapshotResult {
  unit_cost_snapshot: number;
  shipping_cost_snapshot: number;
  commission_snapshot: number;
  allocated_cpa: number;
  net_profit: number;
  applied_rule_ids: string[];
  breakeven_cpa: number;
  breakeven_roas: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Filtra exclusivamente las reglas de comisión vigentes en la fecha exacta de la orden.
 * Previene el recálculo histórico cuando se crean o cierran reglas futuras.
 */
export function resolveApplicableCommissions(
  rules: CommissionRuleRow[],
  orderedDate: string,
  channel: string,
  paymentGateway: string,
  productSku: string
): CommissionRuleRow[] {
  const dateOnly = orderedDate.slice(0, 10);
  return rules.filter((rule) => {
    const inWindow =
      rule.effective_from <= dateOnly &&
      (rule.effective_to === null || dateOnly <= rule.effective_to);
    if (!inWindow) return false;

    switch (rule.scope_type) {
      case 'GLOBAL':
        return rule.scope_value === 'ALL';
      case 'CHANNEL':
        return rule.scope_value.toUpperCase() === channel.toUpperCase();
      case 'PAYMENT_GATEWAY':
        return rule.scope_value.toUpperCase() === paymentGateway.toUpperCase();
      case 'PRODUCT':
        return rule.scope_value.toUpperCase() === productSku.toUpperCase();
      default:
        return false;
    }
  });
}

/**
 * Calcula la comisión unitaria total sumando todas las reglas vigentes aplicables.
 */
export function calculateUnitCommission(
  salePrice: number,
  applicableRules: CommissionRuleRow[]
): number {
  const total = applicableRules.reduce((sum, rule) => {
    const pctAmount = (salePrice * rule.rate_pct) / 100;
    return sum + pctAmount + rule.fixed_fee;
  }, 0);
  return round2(total);
}

/**
 * Calcula el snapshot financiero inmutable para un ítem de orden (`order_items`).
 * Fórmula: Margen Neto = (Precio Venta - Costo Producto - Envío - Comisión - CPA Asignado) * Cantidad
 */
export function calculateOrderItemSnapshot(
  input: OrderItemSnapshotInput
): OrderItemSnapshotResult {
  const applicable = resolveApplicableCommissions(
    input.commission_rules,
    input.ordered_date,
    input.channel,
    input.payment_gateway,
    input.product_sku
  );

  const commissionSnapshot = calculateUnitCommission(input.sale_price, applicable);
  const contributionBeforeCpa =
    input.sale_price - input.unit_cost - input.shipping_cost - commissionSnapshot;

  const breakevenCpa = round2(Math.max(contributionBeforeCpa, 0));
  const breakevenRoas =
    breakevenCpa > 0 ? round2(input.sale_price / breakevenCpa) : Infinity;

  const netProfitUnit = contributionBeforeCpa - input.allocated_cpa;
  const netProfitTotal = round2(netProfitUnit * input.quantity);

  return {
    unit_cost_snapshot: round2(input.unit_cost),
    shipping_cost_snapshot: round2(input.shipping_cost),
    commission_snapshot: commissionSnapshot,
    allocated_cpa: round2(input.allocated_cpa),
    net_profit: netProfitTotal,
    applied_rule_ids: applicable.map((r) => r.id),
    breakeven_cpa: breakevenCpa,
    breakeven_roas: breakevenRoas,
  };
}
