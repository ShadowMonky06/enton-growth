import { Hono } from 'hono';
import { z } from 'zod';
import { apiLogger } from '../../lib/logger';
import { hashPassword } from '../../lib/password';
import {
  requireAgencyAdmin,
  requireAuth,
} from '../../middleware/auth.middleware';
import { AppEnv } from '../../types/env';

const createTenantSchema = z.object({
  name: z.string().min(2),
  industry: z.string().default('Comercio Electrónico'),
  currency: z.string().default('USD'),
  plan: z.enum(['Prueba', 'Pro', 'Escala']).default('Pro'),
  enabled_modules: z.array(z.string()).min(1),
  enabled_integrations: z.array(z.string()).default([]),
  logo_url: z.string().nullable().optional(),
  brand_primary: z.string().default('#6366f1'),
  brand_secondary: z.string().default('#8b5cf6'),
  login_motion: z
    .enum(['aurora', 'pulse-grid', 'floating-orbs', 'diagonal-beams'])
    .default('diagonal-beams'),
  tagline: z.string().default('Control inteligente de ventas y publicidad'),
  email_domain: z.string().nullable().optional(),
});

const patchTenantSchema = z.object({
  status: z.enum(['active', 'trial', 'suspended']).optional(),
  plan: z.enum(['Prueba', 'Pro', 'Escala']).optional(),
  enabled_modules: z.array(z.string()).min(1).optional(),
  enabled_integrations: z.array(z.string()).optional(),
  logo_url: z.string().nullable().optional(),
  brand_primary: z.string().optional(),
  brand_secondary: z.string().optional(),
  login_motion: z
    .enum(['aurora', 'pulse-grid', 'floating-orbs', 'diagonal-beams'])
    .optional(),
  tagline: z.string().optional(),
  email_domain: z.string().nullable().optional(),
});

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.'),
  role_label: z.string().default('Usuario Comercial'),
  tenant_id: z.string().min(1),
});

const resetUserPasswordSchema = z.object({
  new_password: z
    .string()
    .min(8, 'La nueva contraseña debe tener al menos 8 caracteres.'),
});

const patchUserSchema = z.object({
  name: z.string().min(2).optional(),
  role_label: z.string().optional(),
  tenant_id: z.string().min(1).optional(),
  active: z.boolean().optional(),
  allowed_modules: z.array(z.string()).min(1).optional(),
  allowed_integrations: z.array(z.string()).optional(),
});

const patchRequestSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'resolved', 'rejected']),
});

export const agencyRoutes = new Hono<AppEnv>();

agencyRoutes.use('*', requireAuth, requireAgencyAdmin);

// 1. Empresas (Tenants)
agencyRoutes.get('/tenants', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT t.*,
            (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.active = 1) AS active_users_count,
            (SELECT COUNT(*) FROM tenant_integrations ti WHERE ti.tenant_id = t.id AND ti.status = 'connected') AS connected_integrations_count
     FROM tenants t
     ORDER BY t.created_at DESC`
  ).all();

  return c.json({ tenants: results });
});

agencyRoutes.post('/tenants', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = createTenantSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Payload inválido.', details: parsed.error.flatten() }, 400);
  }

  const data = parsed.data;
  const id = `tenant-${crypto.randomUUID().slice(0, 8)}`;
  const slug =
    data.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || id;
  const status = data.plan === 'Prueba' ? 'trial' : 'active';

  await c.env.DB.prepare(
    `INSERT INTO tenants
       (id, slug, name, industry, currency, plan, status, enabled_modules, enabled_integrations,
        logo_url, brand_primary, brand_secondary, login_motion, tagline, email_domain)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      slug,
      data.name,
      data.industry,
      data.currency,
      data.plan,
      status,
      JSON.stringify(data.enabled_modules),
      JSON.stringify(data.enabled_integrations),
      data.logo_url ?? null,
      data.brand_primary,
      data.brand_secondary,
      data.login_motion,
      data.tagline,
      data.email_domain ?? null
    )
    .run();

  apiLogger.info('AGENCY', 'TENANT_CREATED', {
    tenant_id: id,
    slug,
    plan: data.plan,
    actor: c.get('user').userId,
  });

  return c.json({ id, slug, status }, 201);
});

agencyRoutes.patch('/tenants/:id', async (c) => {
  const tenantId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = patchTenantSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Payload inválido.', details: parsed.error.flatten() }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM tenants WHERE id = ?')
    .bind(tenantId)
    .first();
  if (!existing) {
    return c.json({ error: 'Empresa no encontrada.' }, 404);
  }

  const d = parsed.data;
  if (d.status) {
    await c.env.DB.prepare(
      `UPDATE tenants SET status = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(d.status, tenantId)
      .run();
  }
  if (d.enabled_modules) {
    const json = JSON.stringify(d.enabled_modules);
    await c.env.DB.prepare(
      `UPDATE tenants SET enabled_modules = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(json, tenantId)
      .run();
    // Sincronizar automáticamente a los usuarios asignados a esta empresa
    await c.env.DB.prepare(
      `UPDATE users SET allowed_modules = ?, updated_at = datetime('now') WHERE tenant_id = ?`
    )
      .bind(json, tenantId)
      .run();
  }
  if (d.enabled_integrations) {
    const json = JSON.stringify(d.enabled_integrations);
    await c.env.DB.prepare(
      `UPDATE tenants SET enabled_integrations = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(json, tenantId)
      .run();
    await c.env.DB.prepare(
      `UPDATE users SET allowed_integrations = ?, updated_at = datetime('now') WHERE tenant_id = ?`
    )
      .bind(json, tenantId)
      .run();
  }
  if (
    d.logo_url !== undefined ||
    d.brand_primary ||
    d.brand_secondary ||
    d.login_motion ||
    d.tagline !== undefined ||
    d.email_domain !== undefined
  ) {
    await c.env.DB.prepare(
      `UPDATE tenants
       SET logo_url = COALESCE(?, logo_url),
           brand_primary = COALESCE(?, brand_primary),
           brand_secondary = COALESCE(?, brand_secondary),
           login_motion = COALESCE(?, login_motion),
           tagline = COALESCE(?, tagline),
           email_domain = COALESCE(?, email_domain),
           updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        d.logo_url ?? null,
        d.brand_primary ?? null,
        d.brand_secondary ?? null,
        d.login_motion ?? null,
        d.tagline ?? null,
        d.email_domain ?? null,
        tenantId
      )
      .run();
  }

  apiLogger.info('AGENCY', 'TENANT_UPDATED', {
    tenant_id: tenantId,
    changes: Object.keys(d),
    actor: c.get('user').userId,
  });

  return c.json({ ok: true, tenant_id: tenantId });
});

// 2. Usuarios y Permisos
agencyRoutes.get('/users', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, email, name, role, role_label, tenant_id, active, allowed_modules, allowed_integrations, created_at
     FROM users
     WHERE role != 'AGENCY_ADMIN'
     ORDER BY created_at DESC`
  ).all();

  return c.json({ users: results });
});

agencyRoutes.post('/users', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Payload inválido.', details: parsed.error.flatten() }, 400);
  }

  const tenant = await c.env.DB.prepare(
    'SELECT enabled_modules, enabled_integrations FROM tenants WHERE id = ?'
  )
    .bind(parsed.data.tenant_id)
    .first<{ enabled_modules: string; enabled_integrations: string }>();

  if (!tenant) {
    return c.json({ error: 'Empresa destino no encontrada.' }, 404);
  }

  const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const passwordHash = await hashPassword(parsed.data.password);

  await c.env.DB.prepare(
    `INSERT INTO users (id, email, password_hash, name, role, role_label, tenant_id, active, allowed_modules, allowed_integrations)
     VALUES (?, ?, ?, ?, 'CLIENT_MEMBER', ?, ?, 1, ?, ?)`
  )
    .bind(
      id,
      parsed.data.email.trim().toLowerCase(),
      passwordHash,
      parsed.data.name,
      parsed.data.role_label,
      parsed.data.tenant_id,
      tenant.enabled_modules,
      tenant.enabled_integrations
    )
    .run();

  apiLogger.info('AGENCY', 'CLIENT_USER_CREATED', {
    user_id: id,
    tenant_id: parsed.data.tenant_id,
    actor: c.get('user').userId,
  });

  return c.json({ id, tenant_id: parsed.data.tenant_id }, 201);
});

agencyRoutes.patch('/users/:id', async (c) => {
  const userId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Payload inválido.', details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;

  // Si se reasigna de empresa, hereda automáticamente los módulos e integraciones de la nueva empresa
  if (d.tenant_id) {
    const newTenant = await c.env.DB.prepare(
      'SELECT enabled_modules, enabled_integrations FROM tenants WHERE id = ?'
    )
      .bind(d.tenant_id)
      .first<{ enabled_modules: string; enabled_integrations: string }>();

    if (!newTenant) {
      return c.json({ error: 'Empresa destino no encontrada.' }, 404);
    }

    await c.env.DB.prepare(
      `UPDATE users
       SET tenant_id = ?, allowed_modules = ?, allowed_integrations = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        d.tenant_id,
        d.allowed_modules ? JSON.stringify(d.allowed_modules) : newTenant.enabled_modules,
        d.allowed_integrations
          ? JSON.stringify(d.allowed_integrations)
          : newTenant.enabled_integrations,
        userId
      )
      .run();
  } else {
    if (d.allowed_modules) {
      await c.env.DB.prepare(
        `UPDATE users SET allowed_modules = ?, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(JSON.stringify(d.allowed_modules), userId)
        .run();
    }
    if (d.allowed_integrations) {
      await c.env.DB.prepare(
        `UPDATE users SET allowed_integrations = ?, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(JSON.stringify(d.allowed_integrations), userId)
        .run();
    }
  }

  if (typeof d.active === 'boolean') {
    await c.env.DB.prepare(
      `UPDATE users SET active = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(d.active ? 1 : 0, userId)
      .run();
  }
  if (d.role_label) {
    await c.env.DB.prepare(
      `UPDATE users SET role_label = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(d.role_label, userId)
      .run();
  }

  apiLogger.info('AGENCY', 'CLIENT_USER_UPDATED', {
    user_id: userId,
    changes: Object.keys(d),
    actor: c.get('user').userId,
  });

  return c.json({ ok: true, user_id: userId });
});

agencyRoutes.patch('/users/:id/password', async (c) => {
  const userId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = resetUserPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message || 'Contraseña inválida.' },
      400
    );
  }

  const nextHash = await hashPassword(parsed.data.new_password);
  const result = await c.env.DB.prepare(
    `UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(nextHash, userId)
    .run();

  if ((result.meta.changes ?? 0) === 0) {
    return c.json({ error: 'Usuario no encontrado.' }, 404);
  }

  apiLogger.info('AGENCY', 'CLIENT_PASSWORD_RESET', {
    user_id: userId,
    actor: c.get('user').userId,
  });

  return c.json({ ok: true, user_id: userId });
});

// 3. Peticiones y Actividad Global
agencyRoutes.get('/requests', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT r.*, t.name AS tenant_name
     FROM tenant_requests r
     JOIN tenants t ON t.id = r.tenant_id
     ORDER BY r.created_at DESC`
  ).all();
  return c.json({ requests: results });
});

agencyRoutes.patch('/requests/:id', async (c) => {
  const requestId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = patchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Estado inválido.' }, 400);
  }

  await c.env.DB.prepare(
    `UPDATE tenant_requests SET status = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(parsed.data.status, requestId)
    .run();

  apiLogger.info('AGENCY', 'TENANT_REQUEST_UPDATED', {
    request_id: requestId,
    status: parsed.data.status,
  });

  return c.json({ ok: true, id: requestId, status: parsed.data.status });
});

agencyRoutes.get('/activity', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT a.*, COALESCE(t.name, 'Plataforma') AS tenant_name
     FROM audit_logs a
     LEFT JOIN tenants t ON t.id = a.tenant_id
     ORDER BY a.created_at DESC
     LIMIT 100`
  ).all();
  return c.json({ activities: results });
});
