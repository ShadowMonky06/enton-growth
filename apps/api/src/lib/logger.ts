export type ApiLogDomain =
  | 'AUTH'
  | 'TENANT'
  | 'AGENCY'
  | 'PRODUCTS'
  | 'COMMISSIONS'
  | 'CAPI'
  | 'ORDERS'
  | 'SNAPSHOT'
  | 'ANALYTICS'
  | 'RULE_EVAL'
  | 'COOLDOWN'
  | 'HTTP';

export type ApiLogLevel = 'info' | 'warn' | 'error';

/**
 * Logger JSON estructurado optimizado para Cloudflare Workers Logs & Traces.
 */
function emit(
  level: ApiLogLevel,
  domain: ApiLogDomain,
  event: string,
  meta?: Record<string, unknown>
): void {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    service: 'enton-growth-api',
    level,
    domain,
    event,
    ...(meta ?? {}),
  });

  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const apiLogger = {
  info: (domain: ApiLogDomain, event: string, meta?: Record<string, unknown>) =>
    emit('info', domain, event, meta),
  warn: (domain: ApiLogDomain, event: string, meta?: Record<string, unknown>) =>
    emit('warn', domain, event, meta),
  error: (domain: ApiLogDomain, event: string, meta?: Record<string, unknown>) =>
    emit('error', domain, event, meta),
};
