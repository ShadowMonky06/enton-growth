import { Hono } from 'hono';
import { z } from 'zod';
import { apiLogger } from '../../lib/logger';
import {
  requireAuth,
  requireTenantContext,
} from '../../middleware/auth.middleware';
import { AppEnv } from '../../types/env';

const createCommissionSchema = z.object({
  name: z.string().min(2),
  scope_type: z.enum(['GLOBAL', 'CHANNEL', 'PAYMENT_GATEWAY', 'PRODUCT']),
  scope_value: z.string().min(1),
  rate_pct: z.number().min(0).max(100),
  fixed_fee: z.number().min(0).default(0),
  effective_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD requerido'),
  effective_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  notes: z.string().optional(),
});

const closeCommissionSchema = z.object({
  effective_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const commissionsRoutes = new Hono<AppEnv>();

commissionsRoutes.use('*', requireAuth, requireTenantContext);

commissionsRoutes.get('/', async (c) => {
  const tenantId = c.get('tenantId');
  const { results } = await c.env.DB.prepare(
    `SELECT id, tenant_id, name, scope_type, scope_value, rate_pct, fixed_fee, effective_from, effective_to, notes, created_at
     FROM commission_rules
     WHERE tenant_id = ?
     ORDER BY effective_from DESC, created_at DESC`
  )
    .bind(tenantId)
    .all();

  return c.json({ commission_rules: results });
});

commissionsRoutes.post('/', async (c) => {
  const tenantId = c.get('tenantId');
  const body = await c.req.json().catch(() => null);
  const parsed = createCommissionSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: 'Regla de comisión inválida.', details: parsed.error.flatten() },
      400
    );
  }

  const d = parsed.data;
  const id = `comm-${crypto.randomUUID().slice(0, 8)}`;

  await c.env.DB.prepare(
    `INSERT INTO commission_rules (id, tenant_id, name, scope_type, scope_value, rate_pct, fixed_fee, effective_from, effective_to, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      tenantId,
      d.name.trim(),
      d.scope_type,
      d.scope_value.trim().toUpperCase(),
      d.rate_pct,
      d.fixed_fee,
      d.effective_from,
      d.effective_to ?? null,
      d.notes ?? null
    )
    .run();

  apiLogger.info('COMMISSIONS', 'COMMISSION_RULE_CREATED', {
    tenant_id: tenantId,
    rule_id: id,
    scope: `${d.scope_type}:${d.scope_value}`,
    effective_from: d.effective_from,
    historical_snapshots_recalculated: false,
  });

  return c.json({ id, effective_from: d.effective_from }, 201);
});

commissionsRoutes.patch('/:id/close', async (c) => {
  const tenantId = c.get('tenantId');
  const ruleId = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const parsed = closeCommissionSchema.safeParse(body);
  const effectiveTo =
    (parsed.success && parsed.data.effective_to) ||
    new Date().toISOString().slice(0, 10);

  const result = await c.env.DB.prepare(
    `UPDATE commission_rules
     SET effective_to = ?
     WHERE id = ? AND tenant_id = ?`
  )
    .bind(effectiveTo, ruleId, tenantId)
    .run();

  if ((result.meta.changes ?? 0) === 0) {
    return c.json({ error: 'Regla de comisión no encontrada.' }, 404);
  }

  apiLogger.info('COMMISSIONS', 'COMMISSION_RULE_CLOSED', {
    tenant_id: tenantId,
    rule_id: ruleId,
    effective_to: effectiveTo,
    historical_snapshots_recalculated: false,
  });

  return c.json({ ok: true, id: ruleId, effective_to: effectiveTo });
});
