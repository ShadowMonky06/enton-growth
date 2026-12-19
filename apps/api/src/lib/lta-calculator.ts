export interface LtaCustomerInput {
  customer_id: string;
  first_channel: 'META' | 'GOOGLE' | 'TIKTOK' | 'WEB';
  first_product_id: string | null;
  first_ordered_at: string; // YYYY-MM-DD o ISO
  acquisition_cpa: number;
}

export interface LtaOrderInput {
  customer_id: string;
  ordered_at: string; // YYYY-MM-DD o ISO
  gross_total: number;
}

export interface ComputedLtaCohort {
  cohort_month: string; // YYYY-MM
  channel: 'META' | 'GOOGLE' | 'TIKTOK' | 'WEB';
  product_id: string | null;
  customers_acquired: number;
  avg_cpa: number;
  lta_30d: number;
  lta_60d: number;
  lta_90d: number;
  lta_180d: number | null;
  repeat_rate_90d_pct: number;
  lta90_to_cpa_ratio: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function daysBetween(startIso: string, endIso: string): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  return (end - start) / (1000 * 60 * 60 * 24);
}

/**
 * Calcula cohortes LTA (30, 60, 90 y 180 días), tasa de recompra a 90d y ratio LTA90:CPA.
 * Si una cohorte aún no cumple 180 días de madurez respecto a `referenceDateIso`, `lta_180d` es `null`.
 */
export function computeLtaCohorts(
  customers: LtaCustomerInput[],
  orders: LtaOrderInput[],
  referenceDateIso: string
): ComputedLtaCohort[] {
  const ordersByCustomer = new Map<string, LtaOrderInput[]>();
  for (const ord of orders) {
    const list = ordersByCustomer.get(ord.customer_id) ?? [];
    list.push(ord);
    ordersByCustomer.set(ord.customer_id, list);
  }

  interface Bucket {
    cohort_month: string;
    channel: LtaCustomerInput['first_channel'];
    product_id: string | null;
    customers: LtaCustomerInput[];
  }

  const buckets = new Map<string, Bucket>();
  for (const cust of customers) {
    const cohortMonth = cust.first_ordered_at.slice(0, 7);
    const key = `${cohortMonth}|${cust.first_channel}|${cust.first_product_id ?? 'NONE'}`;
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        cohort_month: cohortMonth,
        channel: cust.first_channel,
        product_id: cust.first_product_id,
        customers: [cust],
      });
    } else {
      existing.customers.push(cust);
    }
  }

  const results: ComputedLtaCohort[] = [];

  for (const bucket of buckets.values()) {
    const count = bucket.customers.length;
    if (count === 0) continue;

    let sumCpa = 0;
    let sum30 = 0;
    let sum60 = 0;
    let sum90 = 0;
    let sum180 = 0;
    let repeat90Customers = 0;
    let mature180Count = 0;

    for (const cust of bucket.customers) {
      sumCpa += cust.acquisition_cpa;
      const custOrders = ordersByCustomer.get(cust.customer_id) ?? [];
      let ordersIn90 = 0;

      const ageDays = daysBetween(cust.first_ordered_at, referenceDateIso);
      const isMature180 = ageDays >= 180;
      if (isMature180) mature180Count++;

      for (const ord of custOrders) {
        const delta = daysBetween(cust.first_ordered_at, ord.ordered_at);
        if (delta < 0) continue;
        if (delta <= 30) sum30 += ord.gross_total;
        if (delta <= 60) sum60 += ord.gross_total;
        if (delta <= 90) {
          sum90 += ord.gross_total;
          ordersIn90++;
        }
        if (delta <= 180 && isMature180) {
          sum180 += ord.gross_total;
        }
      }

      if (ordersIn90 >= 2) {
        repeat90Customers++;
      }
    }

    const avgCpa = round2(sumCpa / count);
    const lta30 = round2(sum30 / count);
    const lta60 = round2(sum60 / count);
    const lta90 = round2(sum90 / count);
    const lta180 = mature180Count > 0 ? round2(sum180 / mature180Count) : null;
    const repeatRate90 = round2((repeat90Customers / count) * 100);
    const ratio = avgCpa > 0 ? round2(lta90 / avgCpa) : 0;

    results.push({
      cohort_month: bucket.cohort_month,
      channel: bucket.channel,
      product_id: bucket.product_id,
      customers_acquired: count,
      avg_cpa: avgCpa,
      lta_30d: lta30,
      lta_60d: lta60,
      lta_90d: lta90,
      lta_180d: lta180,
      repeat_rate_90d_pct: repeatRate90,
      lta90_to_cpa_ratio: ratio,
    });
  }

  return results.sort((a, b) => a.cohort_month.localeCompare(b.cohort_month));
}
