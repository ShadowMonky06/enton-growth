import {
  ClientModuleId,
  CommissionRule,
  IntegrationProvider,
  LoginMotionStyle,
  Product,
  RecommendationStatus,
  TenantPlan,
  TenantRequestStatus,
} from '../types/domain';

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8787';

const TOKEN_STORAGE_KEY = 'enton-growth-jwt';

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

let inMemoryToken: string | null =
  typeof window !== 'undefined'
    ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
    : null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    tenantId?: string;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 5000);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }
  if (options.tenantId) {
    headers['X-Tenant-Id'] = options.tenantId;
  }

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(
        res.status,
        (data as { error?: string }).error || `HTTP ${res.status}`,
        data
      );
    }
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const apiClient = {
  baseUrl: API_BASE_URL,

  health: () =>
    request<{ service: string; runtime: string; phase: number; status: string }>(
      '/health',
      { timeoutMs: 2500 }
    ),

  login: async (email: string, password: string) => {
    const data = await request<{
      token: string;
      user: {
        userId: string;
        email: string;
        name: string;
        role: string;
        role_label: string;
        tenantId: string | null;
        allowedModules: string[];
        allowedIntegrations: string[];
      };
    }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setAuthToken(data.token);
    return data;
  },

  logout: () => setAuthToken(null),

  changePassword: (current_password: string, new_password: string) =>
    request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: { current_password, new_password },
    }),

  getTenantBrand: (slug: string) =>
    request<{
      brand: {
        id: string;
        slug: string;
        name: string;
        industry: string;
        logo_url: string | null;
        brand_primary: string;
        brand_secondary: string;
        login_motion: LoginMotionStyle;
        tagline: string;
        email_domain: string | null;
      };
    }>(`/api/auth/brand/${encodeURIComponent(slug)}`, { timeoutMs: 3000 }),

  getProducts: (tenantId?: string) =>
    request<{ products: Product[] }>('/api/products', { tenantId }),

  patchProduct: (
    productId: string,
    patch: Partial<Pick<Product, 'sale_price' | 'base_unit_cost' | 'base_shipping_cost'>>,
    tenantId?: string
  ) =>
    request<{ ok: boolean }>(`/api/products/${productId}`, {
      method: 'PATCH',
      body: patch,
      tenantId,
    }),

  getCommissions: (tenantId?: string) =>
    request<{ commission_rules: CommissionRule[] }>('/api/commissions', {
      tenantId,
    }),

  createCommission: (rule: Omit<CommissionRule, 'id'>, tenantId?: string) =>
    request<{ id: string; effective_from: string }>('/api/commissions', {
      method: 'POST',
      body: rule,
      tenantId,
    }),

  closeCommission: (id: string, tenantId?: string) =>
    request<{ ok: boolean; effective_to: string }>(
      `/api/commissions/${id}/close`,
      { method: 'PATCH', body: {}, tenantId }
    ),

  getRecommendations: (tenantId?: string) =>
    request<{ recommendations: Array<Record<string, unknown>> }>(
      '/api/recommendations',
      { tenantId }
    ),

  patchRecommendation: (
    id: string,
    status: RecommendationStatus,
    impactDeltaPct?: number | null,
    tenantId?: string
  ) =>
    request<{ ok: boolean; status: RecommendationStatus; cooldown_until: string | null }>(
      `/api/recommendations/${id}`,
      {
        method: 'PATCH',
        body: { status, impact_delta_pct: impactDeltaPct ?? null },
        tenantId,
      }
    ),

  // Endpoints de Agencia
  createAgencyTenant: (payload: {
    name: string;
    industry: string;
    plan: TenantPlan;
    currency: string;
    enabled_modules: ClientModuleId[];
    enabled_integrations: IntegrationProvider[];
    logo_url?: string | null;
    brand_primary?: string;
    brand_secondary?: string;
    login_motion?: LoginMotionStyle;
    tagline?: string;
    email_domain?: string | null;
  }) =>
    request<{ id: string; slug: string }>('/api/agency/tenants', {
      method: 'POST',
      body: payload,
    }),

  patchAgencyTenant: (
    tenantId: string,
    patch: {
      status?: 'active' | 'trial' | 'suspended';
      enabled_modules?: ClientModuleId[];
      enabled_integrations?: IntegrationProvider[];
      logo_url?: string | null;
      brand_primary?: string;
      brand_secondary?: string;
      login_motion?: LoginMotionStyle;
      tagline?: string;
      email_domain?: string | null;
    }
  ) =>
    request<{ ok: boolean }>(`/api/agency/tenants/${tenantId}`, {
      method: 'PATCH',
      body: patch,
    }),

  createAgencyUser: (payload: {
    name: string;
    email: string;
    password: string;
    role_label: string;
    tenant_id: string;
  }) =>
    request<{ id: string }>('/api/agency/users', {
      method: 'POST',
      body: payload,
    }),

  resetAgencyUserPassword: (userId: string, new_password: string) =>
    request<{ ok: boolean }>(`/api/agency/users/${userId}/password`, {
      method: 'PATCH',
      body: { new_password },
    }),

  patchAgencyUser: (
    userId: string,
    patch: {
      role_label?: string;
      tenant_id?: string;
      active?: boolean;
      allowed_modules?: ClientModuleId[];
      allowed_integrations?: IntegrationProvider[];
    }
  ) =>
    request<{ ok: boolean }>(`/api/agency/users/${userId}`, {
      method: 'PATCH',
      body: patch,
    }),

  patchAgencyRequest: (requestId: string, status: TenantRequestStatus) =>
    request<{ ok: boolean }>(`/api/agency/requests/${requestId}`, {
      method: 'PATCH',
      body: { status },
    }),
};
