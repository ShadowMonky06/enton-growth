export interface RecommendationRuleDef {
  code: string;
  priority_tier: 1 | 2 | 3 | 4;
  tier_label: string;
  severity: 'critical' | 'high' | 'medium' | 'opportunity';
  min_sample_required: number;
  cooldown_hours: number;
  blockers: string[];
  active: boolean;
}

export interface RecommendationCandidate {
  rule_code: string;
  title: string;
  summary: string;
  recommended_action: string;
  channel: 'ALL' | 'META' | 'GOOGLE' | 'TIKTOK' | 'WEB';
  product_id: string | null;
  entity_ref: string;
  current_sample: number;
}

export interface ExistingRecommendationState {
  rule_code: string;
  entity_ref: string;
  channel: string;
  status: 'pending' | 'applied' | 'dismissed';
  cooldown_until: string | null;
}

export interface EvaluatedRecommendation extends RecommendationCandidate {
  priority_tier: 1 | 2 | 3 | 4;
  tier_label: string;
  severity: 'critical' | 'high' | 'medium' | 'opportunity';
  cooldown_hours: number;
  active_blockers: string[];
  is_blocked: boolean;
}

export interface EvaluationSkipReason {
  rule_code: string;
  entity_ref: string;
  reason: 'RULE_INACTIVE_OR_MISSING' | 'MIN_SAMPLE_NOT_MET' | 'COOLDOWN_ACTIVE' | 'ALREADY_PENDING';
}

export interface EvaluationResult {
  accepted: EvaluatedRecommendation[];
  skipped: EvaluationSkipReason[];
}

export function computeCooldownUntil(
  nowIso: string,
  cooldownHours: number
): string {
  const base = new Date(nowIso);
  const next = new Date(base.getTime() + cooldownHours * 3600 * 1000);
  return next.toISOString();
}

export function findActiveBlockers(
  ruleBlockers: string[],
  pendingRuleCodes: Set<string>
): string[] {
  return ruleBlockers.filter((code) => pendingRuleCodes.has(code));
}

/**
 * Evalúa candidatos contra reglas aplicando:
 * 1) Regla activa
 * 2) Muestra mínima (`min_sample_required`)
 * 3) Anti-loop (`ALREADY_PENDING` y `cooldown_until > now`)
 * 4) Precedencia estricta (1° Integridad -> 2° UX -> 3° Rentabilidad -> 4° Escalado)
 * 5) Guardrail de `blockers` activos
 */
export function evaluateRecommendationCandidates(
  candidates: RecommendationCandidate[],
  rules: RecommendationRuleDef[],
  existingLogs: ExistingRecommendationState[],
  nowIso: string
): EvaluationResult {
  const ruleMap = new Map(rules.map((r) => [r.code, r]));
  const nowMs = new Date(nowIso).getTime();

  const accepted: EvaluatedRecommendation[] = [];
  const skipped: EvaluationSkipReason[] = [];

  // Códigos ya pendientes (previos + los nuevos de mayor prioridad que pasen)
  const pendingCodes = new Set(
    existingLogs
      .filter((e) => e.status === 'pending')
      .map((e) => e.rule_code)
  );

  // Ordenamos candidatos por priority_tier antes de evaluar blockers
  const sortedCandidates = [...candidates].sort((a, b) => {
    const tierA = ruleMap.get(a.rule_code)?.priority_tier ?? 99;
    const tierB = ruleMap.get(b.rule_code)?.priority_tier ?? 99;
    return tierA - tierB;
  });

  for (const cand of sortedCandidates) {
    const rule = ruleMap.get(cand.rule_code);
    if (!rule || !rule.active) {
      skipped.push({
        rule_code: cand.rule_code,
        entity_ref: cand.entity_ref,
        reason: 'RULE_INACTIVE_OR_MISSING',
      });
      continue;
    }

    if (cand.current_sample < rule.min_sample_required) {
      skipped.push({
        rule_code: cand.rule_code,
        entity_ref: cand.entity_ref,
        reason: 'MIN_SAMPLE_NOT_MET',
      });
      continue;
    }

    const matchingLogs = existingLogs.filter(
      (e) => e.rule_code === cand.rule_code && e.entity_ref === cand.entity_ref
    );

    if (matchingLogs.some((e) => e.status === 'pending')) {
      skipped.push({
        rule_code: cand.rule_code,
        entity_ref: cand.entity_ref,
        reason: 'ALREADY_PENDING',
      });
      continue;
    }

    const inCooldown = matchingLogs.some(
      (e) => e.cooldown_until && new Date(e.cooldown_until).getTime() > nowMs
    );
    if (inCooldown) {
      skipped.push({
        rule_code: cand.rule_code,
        entity_ref: cand.entity_ref,
        reason: 'COOLDOWN_ACTIVE',
      });
      continue;
    }

    const activeBlockers = findActiveBlockers(rule.blockers, pendingCodes);
    pendingCodes.add(cand.rule_code);

    accepted.push({
      ...cand,
      priority_tier: rule.priority_tier,
      tier_label: rule.tier_label,
      severity: rule.severity,
      cooldown_hours: rule.cooldown_hours,
      active_blockers: activeBlockers,
      is_blocked: activeBlockers.length > 0,
    });
  }

  accepted.sort((a, b) => a.priority_tier - b.priority_tier);
  return { accepted, skipped };
}
