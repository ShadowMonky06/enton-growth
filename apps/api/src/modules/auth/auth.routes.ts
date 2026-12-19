import { Hono } from 'hono';
import { z } from 'zod';
import { signJwt } from '../../lib/auth';
import { apiLogger } from '../../lib/logger';
import { requireAuth } from '../../middleware/auth.middleware';
import { AppEnv, UserRole } from '../../types/env';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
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
    return c.json({ error: 'Credenciales inválidas.' }, 401);
  }

  if (user.active !== 1) {
    apiLogger.warn('AUTH', 'LOGIN_USER_INACTIVE', { user_id: user.id });
    return c.json({ error: 'Tu usuario está desactivado por la agencia.' }, 403);
  }

  // TODO: CONECTAR_REAL — Verificar password_hash con PBKDF2 / scrypt en producción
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

authRoutes.get('/me', requireAuth, (c) => {
  return c.json({ user: c.get('user') });
});
