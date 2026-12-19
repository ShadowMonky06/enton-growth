import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { runDailyReconciliationAllTenants } from './jobs/daily-reconciliation';
import { apiLogger } from './lib/logger';
import { agencyRoutes } from './modules/agency/agency.routes';
import { analyticsRoutes } from './modules/analytics/analytics.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { capiRoutes } from './modules/capi/capi.routes';
import { commissionsRoutes } from './modules/commissions/commissions.routes';
import { ordersRoutes } from './modules/orders/orders.routes';
import { productsRoutes } from './modules/products/products.routes';
import { recommendationsRoutes } from './modules/recommendations/recommendations.routes';
import { AppEnv } from './types/env';

const app = new Hono<AppEnv>();

const ALLOWED_ORIGINS = new Set([
  'https://enton.monniagency.com',
  'https://monniagency.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

app.use(
  '/api/*',
  cors({
    origin: (origin) => (origin && ALLOWED_ORIGINS.has(origin) ? origin : ''),
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Id'],
  })
);

app.onError((err, c) => {
  apiLogger.error('HTTP', 'UNHANDLED_EXCEPTION', {
    path: c.req.path,
    method: c.req.method,
    message: err.message,
  });
  return c.json({ error: 'Error interno del servidor.' }, 500);
});

app.get('/health', (c) => {
  return c.json({
    service: 'enton-growth-api',
    runtime: 'cloudflare-workers',
    phase: 4,
    status: 'ok',
  });
});

app.route('/api/auth', authRoutes);
app.route('/api/agency', agencyRoutes);
app.route('/api/products', productsRoutes);
app.route('/api/commissions', commissionsRoutes);
app.route('/api/capi', capiRoutes);
app.route('/api/orders', ordersRoutes);
app.route('/api/analytics', analyticsRoutes);
app.route('/api/recommendations', recommendationsRoutes);

export default {
  fetch: app.fetch,
  async scheduled(
    controller: ScheduledController,
    env: AppEnv['Bindings'],
    ctx: ExecutionContext
  ) {
    const runDate = new Date(controller.scheduledTime).toISOString();
    ctx.waitUntil(runDailyReconciliationAllTenants(env.DB, runDate));
  },
};
