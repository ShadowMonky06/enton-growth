import { Hono } from 'hono';
import { z } from 'zod';
import { apiLogger } from '../../lib/logger';
import {
  computeCooldownUntil,
  evaluateRecommendationCandidates,
  ExistingRecommendationState,
  findActiveBlockers,
  RecommendationCandidate,
  RecommendationRuleDef,
} from '../../lib/recommendations-engine';
import {
  requireAuth,
  requireTenantContext,
} from '../../middleware/auth.middleware';
import { AppEnv } from '../../types/env';

const patchRecommendationSchema = z.object({
  status: z.enum(['pending', 'applied', 'dismissed']),
  impact_delta_pct: z.number().nullable().optional(),
});

interface RuleDbRow {
  code: string;
  priority_tier: 1 | 2 | 3 | 4;
  tier_label: string;
  severity: 'critical' | 'high' | 'medium' | 'opportunity';
  min_sample_required: number;
  cooldown_hours: number;
  blockers_json: string;
  active: number;
}

interface LogDbRow {
  id: string;
  tenant_id: string;
  rule_code: string;
  priority_tier: 1 | 2 | 3 | 4;
  severity: string;
  title: string;
  summary: string;
  recommended_action: string;
  channel: string;
  product_id: string | null;
  entity_ref: string;
  status: 'pending' | 'applied' | 'dismissed';
  impact_delta_pct: number | null;
  current_sample: number;
  cooldown_until: string | null;
  created_at: string;
  updated_at: string;
}

export const recommendationsRoutes = new Hono<AppEnv>();

recommendationsRoutes.use('*', requireAuth, requireTenantContext);

/**
 * Lista recomendaciones ordenadas estrictamente por precedencia (1 -> 4)
 * enriquecidas con blockers activos en tiempo real.
 */
recommendationsRoutes.get('/', async (c) => {
  const tenantId = c.get('tenantId');

  const [{ results: rules }, { results: logs }] = await Promise.all([
    c.env.DB.prepare(
      'SELECT code, priority_tier, tier_label, severity, min_sample_required, cooldown_hours, blockers_json, active FROM recommendation_rules'
    ).all<RuleDbRow>(),
    c.env.DB.prepare(
      `SELECT *
       FROM recommendations_log
       WHERE tenant_id = ?
       ORDER BY priority_tier ASC, created_at DESC`
    )
      .bind(tenantId)
      .all<LogDbRow>(),
  ]);

  const ruleMap = new Map(
    rules.map((r) => [
      r.code,
      {
        ...r,
        blockers: JSON.parse(r.blockers_json || '[]') as string[],
      },
    ])
  );

  const pendingCodes = new Set(
    logs.filter((l) => l.status === 'pending').map((l) => l.rule_code)
  );

  const enriched = logs.map((row) => {
    const rule = ruleMap.get(row.rule_code);
    const activeBlockers = rule
      ? findActiveBlockers(rule.blockers, pendingCodes)
      : [];
    return {
      ...row,
      tier_label: rule?.tier_label ?? 'General',
      min_sample_required: rule?.min_sample_required ?? 50,
      cooldown_hours: rule?.cooldown_hours ?? 48,
      blockers: rule?.blockers ?? [],
      active_blockers: activeBlockers,
      is_blocked: activeBlockers.length > 0,
    };
  });

  return c.json({ recommendations: enriched });
});

/**
 * Evalúa métricas actuales del tenant en D1 y genera nuevas recomendaciones
 * respetando min_sample, blockers, precedencia y cooldown_hours.
 */
recommendationsRoutes.post('/evaluate', async (c) => {
  const tenantId = c.get('tenantId');
  const nowIso = new Date().toISOString();

  const [{ results: ruleRows }, { results: existingLogs }] = await Promise.all([
    c.env.DB.prepare(
      'SELECT code, priority_tier, tier_label, severity, min_sample_required, cooldown_hours, blockers_json, active FROM recommendation_rules'
    ).all<RuleDbRow>(),
    c.env.DB.prepare(
      'SELECT rule_code, entity_ref, channel, status, cooldown_until FROM recommendations_log WHERE tenant_id = ?'
    )
      .bind(tenantId)
      .all<ExistingRecommendationState>(),
  ]);

  const rules: RecommendationRuleDef[] = ruleRows.map((r) => ({
    code: r.code,
    priority_tier: r.priority_tier,
    tier_label: r.tier_label,
    severity: r.severity,
    min_sample_required: r.min_sample_required,
    cooldown_hours: r.cooldown_hours,
    blockers: JSON.parse(r.blockers_json || '[]') as string[],
    active: r.active === 1,
  }));

  const candidates: RecommendationCandidate[] = [];

  // Señal Nivel 1: Calidad CAPI degradada por canal
  const { results: capiChannels } = await c.env.DB.prepare(
    `SELECT channel, COUNT(*) AS sample, AVG(emq_score) AS avg_emq
     FROM capi_events
     WHERE tenant_id = ?
     GROUP BY channel`
  )
    .bind(tenantId)
    .all<{ channel: 'META' | 'GOOGLE' | 'TIKTOK' | 'WEB'; sample: number; avg_emq: number }>();

  for (const ch of capiChannels) {
    if (ch.avg_emq < 7.0) {
      candidates.push({
        rule_code: 'CAPI_DEGRADED_ATTRIBUTION',
        title: `Medición incompleta en ${ch.channel} (Calidad ${ch.avg_emq.toFixed(1)}/10)`,
        summary: `El puntaje promedio de medición en ${ch.channel} está por debajo del mínimo (7.0).`,
        recommended_action: `Revisar conexión de eventos servidor en ${ch.channel}.`,
        channel: ch.channel,
        product_id: null,
        entity_ref: `capi_channel:${ch.channel}`,
        current_sample: ch.sample,
      });
    }
  }

  // Señal Nivel 2: Rebote móvil alto por landing
  const { results: slowLandings } = await c.env.DB.prepare(
    `SELECT landing_path, channel, product_id, SUM(sessions) AS total_sessions, AVG(bounce_rate_pct) AS avg_bounce, AVG(avg_lcp_sec) AS avg_lcp
     FROM web_page_metrics_daily
     WHERE tenant_id = ? AND device = 'Mobile'
     GROUP BY landing_path, channel, product_id`
  )
    .bind(tenantId)
    .all<{
      landing_path: string;
      channel: 'META' | 'GOOGLE' | 'TIKTOK' | 'WEB';
      product_id: string | null;
      total_sessions: number;
      avg_bounce: number;
      avg_lcp: number;
    }>();

  for (const lp of slowLandings) {
    if (lp.avg_bounce > 58.0 || lp.avg_lcp > 3.0) {
      candidates.push({
        rule_code: 'BOUNCE_HIGH_MOBILE',
        title: `Salidas rápidas altas (${lp.avg_bounce.toFixed(1)}%) en ${lp.landing_path}`,
        summary: `Tiempo de carga móvil promedio de ${lp.avg_lcp.toFixed(1)}s afecta el paso a pago.`,
        recommended_action: `Optimizar imágenes/video principal de ${lp.landing_path} para cargar en <2.5s.`,
        channel: lp.channel,
        product_id: lp.product_id,
        entity_ref: lp.landing_path,
        current_sample: lp.total_sessions,
      });
    }
  }

  const evaluation = evaluateRecommendationCandidates(
    candidates,
    rules,
    existingLogs,
    nowIso
  );

  for (const rec of evaluation.accepted) {
    const id = `rec-${crypto.randomUUID().slice(0, 8)}`;
    await c.env.DB.prepare(
      `INSERT INTO recommendations_log
         (id, tenant_id, rule_code, priority_tier, severity, title, summary, recommended_action, channel, product_id, entity_ref, status, current_sample)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
      .bind(
        id,
        tenantId,
        rec.rule_code,
        rec.priority_tier,
        rec.severity,
        rec.title,
        rec.summary,
        rec.recommended_action,
        rec.channel,
        rec.product_id,
        rec.entity_ref,
        rec.current_sample
      )
      .run();
  }

  apiLogger.info('RULE_EVAL', 'RECOMMENDATIONS_EVALUATED', {
    tenant_id: tenantId,
    candidates_count: candidates.length,
    accepted_count: evaluation.accepted.length,
    skipped_count: evaluation.skipped.length,
    skipped: evaluation.skipped,
  });

  return c.json({
    evaluated_at: nowIso,
    accepted: evaluation.accepted,
    skipped: evaluation.skipped,
  });
});

/**
 * Cambia el estado de una recomendación (`pending` | `applied` | `dismissed`).
 * Bloquea con 409 Conflict si tiene un blocker de mayor prioridad aún pendiente.
 */
recommendationsRoutes.patch('/:id', async (c) => {
  const tenantId = c.get('tenantId');
  const recId = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = patchRecommendationSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: 'Estado inválido.', details: parsed.error.flatten() },
      400
    );
  }

  const existing = await c.env.DB.prepare(
    'SELECT * FROM recommendations_log WHERE id = ? AND tenant_id = ?'
  )
    .bind(recId, tenantId)
    .first<LogDbRow>();

  if (!existing) {
    return c.json({ error: 'Recomendación no encontrada.' }, 404);
  }

  const rule = await c.env.DB.prepare(
    'SELECT cooldown_hours, blockers_json FROM recommendation_rules WHERE code = ?'
  )
    .bind(existing.rule_code)
    .first<{ cooldown_hours: number; blockers_json: string }>();

  const nextStatus = parsed.data.status;

  if (nextStatus === 'applied' && rule) {
    const blockers = JSON.parse(rule.blockers_json || '[]') as string[];
    if (blockers.length > 0) {
      const { results: pendingRows } = await c.env.DB.prepare(
        `SELECT rule_code FROM recommendations_log WHERE tenant_id = ? AND status = 'pending'`
      )
        .bind(tenantId)
        .all<{ rule_code: string }>();

      const pendingSet = new Set(pendingRows.map((r) => r.rule_code));
      const activeBlockers = findActiveBlockers(blockers, pendingSet);

      if (activeBlockers.length > 0) {
        apiLogger.warn('RULE_EVAL', 'RECOMMENDATION_BLOCKED_BY_GUARDRAIL', {
          tenant_id: tenantId,
          recommendation_id: recId,
          rule_code: existing.rule_code,
          active_blockers: activeBlockers,
        });
        return c.json(
          {
            error: 'Acción bloqueada por guardrail de integridad pendiente.',
            active_blockers: activeBlockers,
          },
          409
        );
      }
    }
  }

  const nowIso = new Date().toISOString();
  const cooldownUntil =
    nextStatus === 'applied' || nextStatus === 'dismissed'
      ? computeCooldownUntil(nowIso, rule?.cooldown_hours ?? 48)
      : null;

  await c.env.DB.prepare(
    `UPDATE recommendations_log
     SET status = ?,
         impact_delta_pct = COALESCE(?, impact_delta_pct),
         cooldown_until = ?,
         updated_at = datetime('now')
     WHERE id = ? AND tenant_id = ?`
  )
    .bind(
      nextStatus,
      parsed.data.impact_delta_pct ?? null,
      cooldownUntil,
      recId,
      tenantId
    )
    .run();

  apiLogger.info('COOLDOWN', 'RECOMMENDATION_STATUS_UPDATED', {
    tenant_id: tenantId,
    recommendation_id: recId,
    rule_code: existing.rule_code,
    next_status: nextStatus,
    cooldown_until: cooldownUntil,
  });

  return c.json({
    ok: true,
    id: recId,
    status: nextStatus,
    cooldown_until: cooldownUntil,
  });
});
