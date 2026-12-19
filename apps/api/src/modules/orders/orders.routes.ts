import { Hono } from 'hono';
import { z } from 'zod';
import {
  calculateOrderItemSnapshot,
  CommissionRuleRow,
} from '../../lib/calculations';
import { apiLogger } from '../../lib/logger';
import {
  requireAuth,
  requireTenantContext,
} from '../../middleware/auth.middleware';
import { AppEnv } from '../../types/env';

const createOrderSchema = z.object({
  external_order_id: z.string().min(2),
  external_customer_id: z.string().min(2),
  email_hash: z.string().optional(),
  channel: z.enum(['META', 'GOOGLE', 'TIKTOK', 'WEB']),
  payment_gateway: z.string().default('STRIPE'),
  ad_id: z.string().nullable().optional(),
  ordered_at: z.string().min(10), // YYYY-MM-DD o ISO-8601
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        quantity: z.number().int().positive(),
        sale_price: z.number().nonnegative().optional(),
        allocated_cpa: z.number().nonnegative().default(0),
      })
    )
    .min(1),
});

interface ProductCostRow {
  id: string;
  sku: string;
  sale_price: number;
  base_unit_cost: number;
  base_shipping_cost: number;
}

export const ordersRoutes = new Hono<AppEnv>();

ordersRoutes.use('*', requireAuth, requireTenantContext);

/**
 * Crea una orden idempotente por (tenant_id, external_order_id) y congela los
 * snapshots financieros históricos en `order_items`.
 */
ordersRoutes.post('/', async (c) => {
  const tenantId = c.get('tenantId');
  const body = await c.req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: 'Datos de orden inválidos.', details: parsed.error.flatten() },
      400
    );
  }

  const d = parsed.data;

  // 1. Verificar idempotencia por (tenant_id, external_order_id)
  const existingOrder = await c.env.DB.prepare(
    'SELECT id FROM orders WHERE tenant_id = ? AND external_order_id = ?'
  )
    .bind(tenantId, d.external_order_id)
    .first<{ id: string }>();

  if (existingOrder) {
    apiLogger.info('ORDERS', 'ORDER_ALREADY_EXISTS', {
      tenant_id: tenantId,
      external_order_id: d.external_order_id,
      order_id: existingOrder.id,
    });
    return c.json(
      { status: 'already_exists', order_id: existingOrder.id },
      200
    );
  }

  // 2. Upsert cliente
  let customer = await c.env.DB.prepare(
    'SELECT id FROM customers WHERE tenant_id = ? AND external_customer_id = ?'
  )
    .bind(tenantId, d.external_customer_id)
    .first<{ id: string }>();

  if (!customer) {
    const newCustId = `cust-${crypto.randomUUID().slice(0, 8)}`;
    await c.env.DB.prepare(
      `INSERT INTO customers (id, tenant_id, external_customer_id, email_hash, first_channel, first_ordered_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(
        newCustId,
        tenantId,
        d.external_customer_id,
        d.email_hash ?? null,
        d.channel,
        d.ordered_at
      )
      .run();
    customer = { id: newCustId };
  }

  // 3. Cargar reglas de comisión del tenant
  const { results: commissionRules } = await c.env.DB.prepare(
    `SELECT id, name, scope_type, scope_value, rate_pct, fixed_fee, effective_from, effective_to
     FROM commission_rules
     WHERE tenant_id = ?`
  )
    .bind(tenantId)
    .all<CommissionRuleRow>();

  // 4. Calcular snapshots por cada ítem
  const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
  let grossTotal = 0;
  const computedItems: {
    id: string;
    product_id: string;
    quantity: number;
    sale_price: number;
    snapshot: ReturnType<typeof calculateOrderItemSnapshot>;
  }[] = [];

  for (const item of d.items) {
    const prod = await c.env.DB.prepare(
      `SELECT id, sku, sale_price, base_unit_cost, base_shipping_cost
       FROM products
       WHERE id = ? AND tenant_id = ?`
    )
      .bind(item.product_id, tenantId)
      .first<ProductCostRow>();

    if (!prod) {
      return c.json(
        { error: `Producto ${item.product_id} no encontrado en esta empresa.` },
        404
      );
    }

    const effectiveSalePrice = item.sale_price ?? prod.sale_price;
    grossTotal += effectiveSalePrice * item.quantity;

    const snapshot = calculateOrderItemSnapshot({
      quantity: item.quantity,
      sale_price: effectiveSalePrice,
      unit_cost: prod.base_unit_cost,
      shipping_cost: prod.base_shipping_cost,
      allocated_cpa: item.allocated_cpa,
      ordered_date: d.ordered_at,
      channel: d.channel,
      payment_gateway: d.payment_gateway,
      product_sku: prod.sku,
      commission_rules: commissionRules,
    });

    computedItems.push({
      id: `oi-${crypto.randomUUID().slice(0, 8)}`,
      product_id: prod.id,
      quantity: item.quantity,
      sale_price: effectiveSalePrice,
      snapshot,
    });
  }

  // 5. Persistir orden + order_items en batch atómico de D1
  const statements: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO orders (id, tenant_id, external_order_id, customer_id, channel, payment_gateway, ad_id, status, gross_total, ordered_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`
    ).bind(
      orderId,
      tenantId,
      d.external_order_id,
      customer.id,
      d.channel,
      d.payment_gateway,
      d.ad_id ?? null,
      grossTotal,
      d.ordered_at
    ),
  ];

  for (const ci of computedItems) {
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO order_items
           (id, tenant_id, order_id, product_id, quantity, sale_price, unit_cost_snapshot, shipping_cost_snapshot, commission_snapshot, allocated_cpa, net_profit)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        ci.id,
        tenantId,
        orderId,
        ci.product_id,
        ci.quantity,
        ci.sale_price,
        ci.snapshot.unit_cost_snapshot,
        ci.snapshot.shipping_cost_snapshot,
        ci.snapshot.commission_snapshot,
        ci.snapshot.allocated_cpa,
        ci.snapshot.net_profit
      )
    );
  }

  await c.env.DB.batch(statements);

  apiLogger.info('SNAPSHOT', 'ORDER_SNAPSHOT_CREATED', {
    tenant_id: tenantId,
    order_id: orderId,
    external_order_id: d.external_order_id,
    items_count: computedItems.length,
    gross_total: grossTotal,
    total_net_profit: computedItems.reduce((s, i) => s + i.snapshot.net_profit, 0),
  });

  return c.json(
    {
      status: 'created',
      order_id: orderId,
      gross_total: grossTotal,
      items: computedItems.map((ci) => ({
        id: ci.id,
        product_id: ci.product_id,
        ...ci.snapshot,
      })),
    },
    201
  );
});

ordersRoutes.get('/unit-economics', async (c) => {
  const tenantId = c.get('tenantId');
  const { results } = await c.env.DB.prepare(
    `SELECT p.id AS product_id,
            p.sku,
            p.name AS product_name,
            o.channel,
            SUM(oi.quantity) AS units_sold,
            ROUND(SUM(oi.sale_price * oi.quantity), 2) AS gross_revenue,
            ROUND(AVG(oi.sale_price), 2) AS sale_price_avg,
            ROUND(AVG(oi.unit_cost_snapshot), 2) AS unit_cost_snapshot,
            ROUND(AVG(oi.shipping_cost_snapshot), 2) AS shipping_cost_snapshot,
            ROUND(AVG(oi.commission_snapshot), 2) AS commission_snapshot,
            ROUND(AVG(oi.allocated_cpa), 2) AS allocated_cpa,
            ROUND(SUM(oi.net_profit), 2) AS net_profit
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id AND o.tenant_id = oi.tenant_id
     JOIN products p ON p.id = oi.product_id AND p.tenant_id = oi.tenant_id
     WHERE oi.tenant_id = ? AND o.status = 'paid'
     GROUP BY p.id, p.sku, p.name, o.channel
     ORDER BY gross_revenue DESC`
  )
    .bind(tenantId)
    .all();

  return c.json({ unit_economics: results });
});
