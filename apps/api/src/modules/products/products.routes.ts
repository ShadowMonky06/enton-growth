import { Hono } from 'hono';
import { z } from 'zod';
import { apiLogger } from '../../lib/logger';
import {
  requireAuth,
  requireTenantContext,
} from '../../middleware/auth.middleware';
import { AppEnv } from '../../types/env';

const createProductSchema = z.object({
  sku: z.string().min(2),
  name: z.string().min(2),
  category: z.string().default('General'),
  sale_price: z.number().nonnegative(),
  base_unit_cost: z.number().nonnegative(),
  base_shipping_cost: z.number().nonnegative().default(0),
});

const patchProductSchema = z.object({
  name: z.string().min(2).optional(),
  sale_price: z.number().nonnegative().optional(),
  base_unit_cost: z.number().nonnegative().optional(),
  base_shipping_cost: z.number().nonnegative().optional(),
  active: z.boolean().optional(),
});

export const productsRoutes = new Hono<AppEnv>();

productsRoutes.use('*', requireAuth, requireTenantContext);

productsRoutes.get('/', async (c) => {
  const tenantId = c.get('tenantId');
  const { results } = await c.env.DB.prepare(
    `SELECT id, tenant_id, sku, name, category, sale_price, base_unit_cost, base_shipping_cost, active, updated_at
     FROM products
     WHERE tenant_id = ?
     ORDER BY name ASC`
  )
    .bind(tenantId)
    .all();

  return c.json({ products: results });
});

productsRoutes.post('/', async (c) => {
  const tenantId = c.get('tenantId');
  const body = await c.req.json().catch(() => null);
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Datos de producto inválidos.', details: parsed.error.flatten() }, 400);
  }

  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const d = parsed.data;

  await c.env.DB.prepare(
    `INSERT INTO products (id, tenant_id, sku, name, category, sale_price, base_unit_cost, base_shipping_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      tenantId,
      d.sku.trim().toUpperCase(),
      d.name.trim(),
      d.category,
      d.sale_price,
      d.base_unit_cost,
      d.base_shipping_cost
    )
    .run();

  apiLogger.info('PRODUCTS', 'PRODUCT_CREATED', {
    tenant_id: tenantId,
    product_id: id,
    sku: d.sku,
  });

  return c.json({ id, sku: d.sku.trim().toUpperCase() }, 201);
});

productsRoutes.patch('/:id', async (c) => {
  const tenantId = c.get('tenantId');
  const productId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Datos inválidos.', details: parsed.error.flatten() }, 400);
  }

  const existing = await c.env.DB.prepare(
    'SELECT sale_price, base_unit_cost, base_shipping_cost, name, active FROM products WHERE id = ? AND tenant_id = ?'
  )
    .bind(productId, tenantId)
    .first<{
      sale_price: number;
      base_unit_cost: number;
      base_shipping_cost: number;
      name: string;
      active: number;
    }>();

  if (!existing) {
    return c.json({ error: 'Producto no encontrado en esta empresa.' }, 404);
  }

  const d = parsed.data;
  await c.env.DB.prepare(
    `UPDATE products
     SET name = ?, sale_price = ?, base_unit_cost = ?, base_shipping_cost = ?, active = ?, updated_at = datetime('now')
     WHERE id = ? AND tenant_id = ?`
  )
    .bind(
      d.name ?? existing.name,
      d.sale_price ?? existing.sale_price,
      d.base_unit_cost ?? existing.base_unit_cost,
      d.base_shipping_cost ?? existing.base_shipping_cost,
      typeof d.active === 'boolean' ? (d.active ? 1 : 0) : existing.active,
      productId,
      tenantId
    )
    .run();

  apiLogger.info('PRODUCTS', 'PRODUCT_COSTS_UPDATED', {
    tenant_id: tenantId,
    product_id: productId,
    applies_to: 'FUTURE_ORDERS_ONLY',
  });

  return c.json({ ok: true, product_id: productId });
});
