import { Hono } from 'hono';
import { z } from 'zod';
import { signJwt } from '../../lib/auth';
import { apiLogger } from '../../lib/logger';
import { hashPassword, verifyPassword } from '../../lib/password';
import { requireAuth } from '../../middleware/auth.middleware';
import { AppEnv, UserRole } from '../../types/env';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z
    .string()
    .min(8, 'La nueva contraseña debe tener al menos 8 caracteres.'),
});

interface UserDbRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: UserRole;
  role_label: string;
  tenant_id: string | null;
  active: number;
  allowed_modules: string;
  allowed_integrations: string;
}

export const authRoutes = new Hono<AppEnv>();

authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: 'Datos de acceso inválidos.', details: parsed.error.flatten() },
      400
    );
  }

  const user = await c.env.DB.prepare(
    `SELECT id, email, password_hash, name, role, role_label, tenant_id, active, allowed_modules, allowed_integrations
     FROM users
     WHERE lower(email) = lower(?)`
  )
    .bind(parsed.data.email.trim())
    .first<UserDbRow>();

  if (!user) {
    apiLogger.warn('AUTH', 'LOGIN_USER_NOT_FOUND', { email: parsed.data.email });
    return c.json({ error: 'Correo o contraseña incorrectos.' }, 401);
  }

  if (user.active !== 1) {
    apiLogger.warn('AUTH', 'LOGIN_USER_INACTIVE', { user_id: user.id });
    return c.json({ error: 'Tu usuario está desactivado por la agencia.' }, 403);
  }

  if (!user.password_hash.startsWith('pbkdf2_sha256$')) {
    apiLogger.warn('AUTH', 'LOGIN_PASSWORD_NOT_INITIALIZED', {
      user_id: user.id,
    });
    return c.json(
      {
        error:
          'Contraseña aún no inicializada. Ejecuta el script hash-password o pide al administrador asignarla.',
      },
      403
    );
  }

  const valid = await verifyPassword(parsed.data.password, user.password_hash);
  if (!valid) {
    apiLogger.warn('AUTH', 'LOGIN_INVALID_PASSWORD', { user_id: user.id });
    return c.json({ error: 'Correo o contraseña incorrectos.' }, 401);
  }

  const authPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    tenantId: user.tenant_id,
    allowedModules: JSON.parse(user.allowed_modules) as string[],
    allowedIntegrations: JSON.parse(user.allowed_integrations) as string[],
  };

  const token = await signJwt(authPayload, c.env.JWT_SECRET);

  apiLogger.info('AUTH', 'LOGIN_SUCCESS', {
    user_id: user.id,
    role: user.role,
    tenant_id: user.tenant_id,
  });

  return c.json({
    token,
    user: {
      ...authPayload,
      role_label: user.role_label,
    },
  });
});

authRoutes.post('/change-password', requireAuth, async (c) => {
  const currentUser = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        error:
          parsed.error.issues[0]?.message || 'Datos de contraseña inválidos.',
      },
      400
    );
  }

  const row = await c.env.DB.prepare(
    'SELECT password_hash FROM users WHERE id = ?'
  )
    .bind(currentUser.userId)
    .first<{ password_hash: string }>();

  if (!row) {
    return c.json({ error: 'Usuario no encontrado.' }, 404);
  }

  const matches = await verifyPassword(
    parsed.data.current_password,
    row.password_hash
  );
  if (!matches) {
    apiLogger.warn('AUTH', 'CHANGE_PASSWORD_WRONG_CURRENT', {
      user_id: currentUser.userId,
    });
    return c.json({ error: 'La contraseña actual es incorrecta.' }, 401);
  }

  const nextHash = await hashPassword(parsed.data.new_password);
  await c.env.DB.prepare(
    `UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(nextHash, currentUser.userId)
    .run();

  apiLogger.info('AUTH', 'PASSWORD_CHANGED', { user_id: currentUser.userId });
  return c.json({ ok: true });
});

authRoutes.get('/me', requireAuth, (c) => {
  return c.json({ user: c.get('user') });
});

/**
 * Endpoint público (sin datos sensibles) para renderizar el logo, colores
 * y dinamismo de inicio de una empresa en ?empresa=<slug>.
 */
authRoutes.get('/brand/:slug', async (c) => {
  const slug = c.req.param('slug').trim().toLowerCase();
  const brand = await c.env.DB.prepare(
    `SELECT id, slug, name, industry, logo_url, brand_primary, brand_secondary, login_motion, tagline, email_domain
     FROM tenants
     WHERE lower(slug) = ? AND status != 'suspended'`
  )
    .bind(slug)
    .first();

  if (!brand) {
    return c.json({ error: 'Empresa no encontrada.' }, 404);
  }
  return c.json({ brand });
});
