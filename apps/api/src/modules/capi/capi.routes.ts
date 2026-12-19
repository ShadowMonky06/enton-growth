import { Hono } from 'hono';
import { z } from 'zod';
import { apiLogger } from '../../lib/logger';
import {
  requireAuth,
  requireTenantContext,
} from '../../middleware/auth.middleware';
import { AppEnv } from '../../types/env';

const ingestCapiEventSchema = z.object({
  event_id: z.string().min(4),
  event_name: z.enum([
    'ViewContent',
    'AddToCart',
    'InitiateCheckout',
    'Purchase',
  ]),
  channel: z.enum(['META', 'GOOGLE', 'TIKTOK', 'WEB']),
  source: z
    .enum(['PIXEL_AND_CAPI', 'CAPI_ONLY', 'PIXEL_ONLY'])
    .default('CAPI_ONLY'),
  emq_score: z.number().min(0).max(10),
  product_id: z.string().nullable().optional(),
  value: z.number().nonnegative().default(0),
  event_time: z.string().min(10),
  raw_payload: z.record(z.unknown()).optional(),
});

export const capiRoutes = new Hono<AppEnv>();

capiRoutes.use('*', requireAuth, requireTenantContext);

/**
 * Ingesta idempotente de eventos CAPI con deduplicación estricta por UNIQUE(tenant_id, event_id).
 */
capiRoutes.post('/events', async (c) => {
  const tenantId = c.get('tenantId');
  const body = await c.req.json().catch(() => null);
  const parsed = ingestCapiEventSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: 'Evento CAPI inválido.', details: parsed.error.flatten() },
      400
    );
  }

  const d = parsed.data;
  const id = `ce-${crypto.randomUUID().slice(0, 8)}`;

  const insertResult = await c.env.DB.prepare(
    `INSERT OR IGNORE INTO capi_events
       (id, tenant_id, event_id, event_name, channel, source, deduplicated, emq_score, product_id, value, event_time, raw_payload_json)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      tenantId,
      d.event_id.trim(),
      d.event_name,
      d.channel,
      d.source,
      d.emq_score,
      d.product_id ?? null,
      d.value,
      d.event_time,
      d.raw_payload ? JSON.stringify(d.raw_payload) : null
    )
    .run();

  const inserted = (insertResult.meta.changes ?? 0) > 0;

  if (!inserted) {
    // Si ya existía el event_id y ahora llega desde servidor/navegador complementario, marcamos PIXEL_AND_CAPI
    await c.env.DB.prepare(
      `UPDATE capi_events
       SET source = CASE WHEN source != ? THEN 'PIXEL_AND_CAPI' ELSE source END,
           emq_score = MAX(emq_score, ?),
           deduplicated = 1
       WHERE tenant_id = ? AND event_id = ?`
    )
      .bind(d.source, d.emq_score, tenantId, d.event_id.trim())
      .run();

    apiLogger.info('CAPI', 'EVENT_DEDUPLICATED_EXISTING', {
      tenant_id: tenantId,
      event_id: d.event_id,
      event_name: d.event_name,
      channel: d.channel,
    });

    return c.json(
      {
        status: 'deduplicated',
        already_exists: true,
        event_id: d.event_id,
      },
      200
    );
  }

  apiLogger.info('CAPI', 'EVENT_INGESTED', {
    tenant_id: tenantId,
    id,
    event_id: d.event_id,
    event_name: d.event_name,
    channel: d.channel,
    emq_score: d.emq_score,
  });

  return c.json(
    {
      status: 'ingested',
      already_exists: false,
      id,
      event_id: d.event_id,
    },
    201
  );
});

capiRoutes.get('/funnel', async (c) => {
  const tenantId = c.get('tenantId');
  const channel = c.req.query('channel');

  const query = channel && channel !== 'ALL'
    ? c.env.DB.prepare(
        `SELECT event_name, channel,
                COUNT(*) AS deduplicated_events,
                SUM(CASE WHEN source IN ('PIXEL_ONLY', 'PIXEL_AND_CAPI') THEN 1 ELSE 0 END) AS pixel_events,
                SUM(CASE WHEN source IN ('CAPI_ONLY', 'PIXEL_AND_CAPI') THEN 1 ELSE 0 END) AS capi_events,
                ROUND(AVG(emq_score), 2) AS avg_emq
         FROM capi_events
         WHERE tenant_id = ? AND channel = ?
         GROUP BY event_name, channel`
      ).bind(tenantId, channel)
    : c.env.DB.prepare(
        `SELECT event_name, channel,
                COUNT(*) AS deduplicated_events,
                SUM(CASE WHEN source IN ('PIXEL_ONLY', 'PIXEL_AND_CAPI') THEN 1 ELSE 0 END) AS pixel_events,
                SUM(CASE WHEN source IN ('CAPI_ONLY', 'PIXEL_AND_CAPI') THEN 1 ELSE 0 END) AS capi_events,
                ROUND(AVG(emq_score), 2) AS avg_emq
         FROM capi_events
         WHERE tenant_id = ?
         GROUP BY event_name, channel`
      ).bind(tenantId);

  const { results } = await query.all();
  return c.json({ funnel: results });
});
