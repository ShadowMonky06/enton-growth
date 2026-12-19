import { createMiddleware } from 'hono/factory';
import { verifyJwt } from '../lib/auth';
import { apiLogger } from '../lib/logger';
import { AppEnv } from '../types/env';

/**
 * Valida Bearer JWT y adjunta `user` al contexto de Hono.
 */
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    apiLogger.warn('AUTH', 'MISSING_BEARER_TOKEN', { path: c.req.path });
    return c.json({ error: 'Sesión requerida (Bearer token faltante).' }, 401);
  }

  const token = authHeader.slice(7).trim();
  const user = await verifyJwt(token, c.env.JWT_SECRET);
  if (!user) {
    apiLogger.warn('AUTH', 'INVALID_OR_EXPIRED_TOKEN', { path: c.req.path });
    return c.json({ error: 'Token inválido o expirado.' }, 401);
  }

  c.set('user', user);
  await next();
});

/**
 * Restringe acceso exclusivo a la Vista de Agencia (AGENCY_ADMIN).
 */
export const requireAgencyAdmin = createMiddleware<AppEnv>(async (c, next) => {
  const user = c.get('user');
  if (user.role !== 'AGENCY_ADMIN') {
    apiLogger.warn('AGENCY', 'FORBIDDEN_NON_AGENCY_ACCESS', {
      user_id: user.userId,
      role: user.role,
      path: c.req.path,
    });
    return c.json({ error: 'Acceso exclusivo para administradores de agencia.' }, 403);
  }
  await next();
});

/**
 * Garantiza aislamiento estricto Multi-Tenant en Cloudflare D1.
 * - Clientes: siempre bloqueados a su propio `user.tenantId`.
 * - Agencia: puede inspeccionar cualquier empresa vía header `X-Tenant-Id`.
 */
export const requireTenantContext = createMiddleware<AppEnv>(async (c, next) => {
  const user = c.get('user');
  const requestedHeaderTenant = c.req.header('X-Tenant-Id')?.trim();

  if (user.role === 'AGENCY_ADMIN') {
    if (!requestedHeaderTenant) {
      return c.json(
        { error: 'Header X-Tenant-Id requerido cuando la agencia consulta datos de una empresa.' },
        400
      );
    }
    c.set('tenantId', requestedHeaderTenant);
    await next();
    return;
  }

  if (!user.tenantId) {
    return c.json({ error: 'El usuario no tiene una empresa asignada.' }, 403);
  }

  if (requestedHeaderTenant && requestedHeaderTenant !== user.tenantId) {
    apiLogger.warn('TENANT', 'CROSS_TENANT_ACCESS_BLOCKED', {
      user_id: user.userId,
      assigned_tenant: user.tenantId,
      attempted_tenant: requestedHeaderTenant,
    });
    return c.json({ error: 'Acceso denegado a datos de otra empresa.' }, 403);
  }

  c.set('tenantId', user.tenantId);
  await next();
});
