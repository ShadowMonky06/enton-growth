export type UserRole = 'AGENCY_ADMIN' | 'CLIENT_OWNER' | 'CLIENT_MEMBER';

export interface AuthContext {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string | null;
  allowedModules: string[];
  allowedIntegrations: string[];
}

export interface Bindings {
  DB: D1Database;
  // TODO: CONECTAR_REAL — Configurar en producción con `npx wrangler secret put JWT_SECRET`
  JWT_SECRET?: string;
}

export interface Variables {
  user: AuthContext;
  tenantId: string;
}

export interface AppEnv {
  Bindings: Bindings;
  Variables: Variables;
}
