export type LogLevel = 'info' | 'warn' | 'error' | 'debug';
export type LogDomain =
  | 'CAPI'
  | 'SNAPSHOT'
  | 'RULE_EVAL'
  | 'COOLDOWN'
  | 'COMMISSION'
  | 'FILTERS'
  | 'UI';

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  domain: LogDomain;
  event: string;
  payload?: Record<string, unknown>;
}

const MAX_LOG_BUFFER = 100;
const logBuffer: StructuredLogEntry[] = [];

function emit(
  level: LogLevel,
  domain: LogDomain,
  event: string,
  payload?: Record<string, unknown>
): void {
  const entry: StructuredLogEntry = {
    timestamp: new Date().toISOString(),
    level,
    domain,
    event,
    payload,
  };

  logBuffer.unshift(entry);
  if (logBuffer.length > MAX_LOG_BUFFER) {
    logBuffer.pop();
  }

  const prefix = `[${entry.timestamp}] [${domain}] ${event}`;
  if (level === 'error') {
    console.error(prefix, payload ?? {});
  } else if (level === 'warn') {
    console.warn(prefix, payload ?? {});
  } else if (level === 'debug') {
    console.debug(prefix, payload ?? {});
  } else {
    console.info(prefix, payload ?? {});
  }
}

export const appLogger = {
  info: (domain: LogDomain, event: string, payload?: Record<string, unknown>) =>
    emit('info', domain, event, payload),
  warn: (domain: LogDomain, event: string, payload?: Record<string, unknown>) =>
    emit('warn', domain, event, payload),
  error: (domain: LogDomain, event: string, payload?: Record<string, unknown>) =>
    emit('error', domain, event, payload),
  debug: (domain: LogDomain, event: string, payload?: Record<string, unknown>) =>
    emit('debug', domain, event, payload),
  getRecentLogs: (): StructuredLogEntry[] => [...logBuffer],
};
