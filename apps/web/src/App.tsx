import React, { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { X } from 'lucide-react';
import { BrandSplashLoader } from './components/auth/BrandSplashLoader';
import {
  ActiveLoginBrand,
  DEFAULT_ENTON_BRAND,
} from './components/auth/DynamicBrandBackdrop';
import { LoginScreen } from './components/auth/LoginScreen';
import { MobileBottomNav, Sidebar } from './components/layout/Sidebar';
import { TopFilterBar } from './components/layout/TopFilterBar';
import { apiClient, ApiError } from './lib/apiClient';
import { appLogger, StructuredLogEntry } from './lib/logger';
import {
  ALL_CLIENT_MODULES,
  ALL_INTEGRATION_PROVIDERS,
  CAPI_EVENT_SAMPLES,
  CAPI_FUNNEL_METRICS,
  CUSTOMER_LTA_COHORTS,
  DAILY_TREND_30D,
  DATE_RANGE_MULTIPLIER,
  INITIAL_ADS,
  INITIAL_ALERT_THRESHOLDS,
  INITIAL_COMMISSION_RULES,
  INITIAL_GOALS_TARGETS,
  INITIAL_PLATFORM_ACTIVITY,
  INITIAL_PRODUCTS,
  INITIAL_RECOMMENDATIONS,
  INITIAL_TENANTS,
  INITIAL_TENANT_INTEGRATIONS,
  INITIAL_TENANT_REQUESTS,
  INITIAL_USERS,
  ORDER_SNAPSHOT_ROWS,
  WEB_PAGE_METRICS,
} from './mocks/dashboardData';
import { AcquisitionCapiModule } from './modules/AcquisitionCapiModule';
import { ControlCenterModule } from './modules/ControlCenterModule';
import { CreativesModule } from './modules/CreativesModule';
import { ProfitabilityModule } from './modules/ProfitabilityModule';
import { RecommendationsModule } from './modules/RecommendationsModule';
import { SettingsRulesModule } from './modules/SettingsRulesModule';
import { SuperAdminModule } from './modules/SuperAdminModule';
import {
  AdCampaignAd,
  AlertThresholds,
  AppUser,
  ClientModuleId,
  CommissionRule,
  CreativeTag,
  GlobalFilters,
  GoalTarget,
  IntegrationProvider,
  LoginMotionStyle,
  ModuleId,
  PlatformActivityItem,
  Product,
  RecommendationItem,
  RecommendationStatus,
  Tenant,
  TenantBrandConfig,
  TenantIntegration,
  TenantPlan,
  TenantRequest,
  TenantRequestStatus,
} from './types/domain';

const DEFAULT_FILTERS: GlobalFilters = {
  dateRange: '30d',
  channel: 'ALL',
  productId: 'ALL',
  campaignId: 'ALL',
};

export const App: React.FC = () => {
  const [users, setUsers] = useState<AppUser[]>(INITIAL_USERS);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'agency' | 'tenant'>('agency');
  const [activeModule, setActiveModule] = useState<ModuleId>('control-center');
  const [filters, setFilters] = useState<GlobalFilters>(DEFAULT_FILTERS);
  const [apiMode, setApiMode] = useState<'live' | 'demo'>('demo');
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [splashState, setSplashState] = useState<{
    brand: ActiveLoginBrand;
    subtitle?: string;
    fadingOut: boolean;
  } | null>(null);

  const triggerBrandSplash = (brand: ActiveLoginBrand, subtitle?: string) => {
    setSplashState({ brand, subtitle, fadingOut: false });
    window.setTimeout(() => {
      setSplashState((prev) => (prev ? { ...prev, fadingOut: true } : null));
    }, 1950);
    window.setTimeout(() => {
      setSplashState(null);
    }, 2350);
  };

  const resolveBrandForUser = (user: AppUser): ActiveLoginBrand => {
    if (user.role === 'AGENCY_ADMIN' || !user.tenant_id) {
      return DEFAULT_ENTON_BRAND;
    }
    const t = tenants.find((item) => item.id === user.tenant_id);
    if (!t) return DEFAULT_ENTON_BRAND;
    return {
      isDefaultEnton: false,
      name: t.name,
      initials: t.initials,
      industry: t.industry,
      logo_url: t.logo_url,
      brand_primary: t.brand_primary,
      brand_secondary: t.brand_secondary,
      login_motion: t.login_motion,
      tagline: t.tagline,
    };
  };
  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [activeTenantId, setActiveTenantId] = useState<string>(INITIAL_TENANTS[0].id);
  const [integrations, setIntegrations] = useState<TenantIntegration[]>(
    INITIAL_TENANT_INTEGRATIONS
  );
  const [tenantRequests, setTenantRequests] = useState<TenantRequest[]>(
    INITIAL_TENANT_REQUESTS
  );
  const [platformActivities, setPlatformActivities] = useState<PlatformActivityItem[]>(
    INITIAL_PLATFORM_ACTIVITY
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark';
    return window.localStorage.getItem('enton-growth-theme') === 'light'
      ? 'light'
      : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
    window.localStorage.setItem('enton-growth-theme', theme);
  }, [theme]);

  const handleToggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const applyThemeDom = () => {
      const root = document.documentElement;
      if (nextTheme === 'light') {
        root.classList.add('light');
      } else {
        root.classList.remove('light');
      }
      flushSync(() => {
        setTheme(nextTheme);
      });
    };

    const docWithTransition = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (docWithTransition.startViewTransition && !prefersReducedMotion) {
      const transition = docWithTransition.startViewTransition(applyThemeDom);
      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 780,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      });
    } else {
      applyThemeDom();
    }

    appLogger.info('UI', 'THEME_CHANGED', { theme: nextTheme });
    refreshLogs();
  };

  // Estado interactivo en memoria (Fase 0)
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [commissionRules, setCommissionRules] = useState<CommissionRule[]>(
    INITIAL_COMMISSION_RULES
  );
  const [goals, setGoals] = useState<GoalTarget[]>(INITIAL_GOALS_TARGETS);
  const [thresholds, setThresholds] = useState<AlertThresholds>(
    INITIAL_ALERT_THRESHOLDS
  );
  const [ads, setAds] = useState<AdCampaignAd[]>(INITIAL_ADS);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>(
    INITIAL_RECOMMENDATIONS
  );

  // Panel de logs estructurados y navegación móvil
  const [showLogDrawer, setShowLogDrawer] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logs, setLogs] = useState<StructuredLogEntry[]>(() => {
    appLogger.info('UI', 'DASHBOARD_INITIALIZED', {
      mode: 'MOCKUP_PHASE_0',
      modules: 6,
    });
    return appLogger.getRecentLogs();
  });

  const refreshLogs = () => setLogs(appLogger.getRecentLogs());

  const handleChangeFilters = (next: GlobalFilters) => {
    setFilters(next);
    appLogger.info('FILTERS', 'GLOBAL_FILTERS_UPDATED', { ...next });
    refreshLogs();
  };

  const currentUser =
    users.find((u) => u.id === currentUserId) ?? null;

  const activeTenant =
    tenants.find((t) => t.id === activeTenantId) ?? tenants[0];

  const allowedModules: ClientModuleId[] = useMemo(() => {
    if (!currentUser || currentUser.role === 'AGENCY_ADMIN') {
      return ALL_CLIENT_MODULES.map((m) => m.id);
    }
    return currentUser.allowed_modules.length > 0
      ? currentUser.allowed_modules
      : ['control-center'];
  }, [currentUser]);

  const tenantIntegrations = useMemo(() => {
    const byTenant = integrations.filter((i) => i.tenant_id === activeTenant.id);
    if (!currentUser || currentUser.role === 'AGENCY_ADMIN') {
      return byTenant;
    }
    return byTenant.filter((i) =>
      currentUser.allowed_integrations.includes(i.provider)
    );
  }, [integrations, activeTenant.id, currentUser]);

  const handleLogin = async (
    email: string,
    password: string
  ): Promise<{ user?: AppUser; error?: string }> => {
    try {
      const authRes = await apiClient.login(email, password);
      const apiUser: AppUser = {
        id: authRes.user.userId,
        name: authRes.user.name,
        email: authRes.user.email,
        role: authRes.user.role as AppUser['role'],
        role_label: authRes.user.role_label,
        tenant_id: authRes.user.tenantId,
        active: true,
        allowed_modules: authRes.user.allowedModules as ClientModuleId[],
        allowed_integrations: authRes.user
          .allowedIntegrations as IntegrationProvider[],
      };

      // Asegurar que el usuario exista en el estado local
      setUsers((prev) =>
        prev.some((u) => u.id === apiUser.id)
          ? prev.map((u) => (u.id === apiUser.id ? apiUser : u))
          : [...prev, apiUser]
      );
      setCurrentUserId(apiUser.id);
      setApiMode('live');
      triggerBrandSplash(
        resolveBrandForUser(apiUser),
        apiUser.role === 'AGENCY_ADMIN'
          ? 'Cargando Vista de Agencia · EntonGrowth...'
          : undefined
      );

      if (apiUser.role === 'AGENCY_ADMIN') {
        setViewMode('agency');
      } else {
        if (apiUser.tenant_id) {
          setActiveTenantId(apiUser.tenant_id);
        }
        setViewMode('tenant');
        setActiveModule(apiUser.allowed_modules[0] ?? 'control-center');
      }

      const targetTenant = apiUser.tenant_id ?? activeTenantId;
      const [prodRes, commRes] = await Promise.all([
        apiClient.getProducts(targetTenant).catch(() => null),
        apiClient.getCommissions(targetTenant).catch(() => null),
      ]);
      if (prodRes?.products && prodRes.products.length > 0) {
        setProducts(prodRes.products);
      }
      if (commRes?.commission_rules && commRes.commission_rules.length > 0) {
        setCommissionRules(commRes.commission_rules);
      }

      appLogger.info('UI', 'API_LIVE_LOGIN_SUCCESS', {
        user_id: apiUser.id,
        role: apiUser.role,
        tenant_id: apiUser.tenant_id,
      });
      refreshLogs();
      return { user: apiUser };
    } catch (err) {
      // Si el backend respondió explícitamente 400/401/403, respetar el rechazo de contraseña
      if (err instanceof ApiError) {
        return { error: err.message };
      }

      // Solo si el Worker no está disponible en red (modo offline local), fallback controlado
      const localUser = users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      if (!localUser) {
        return { error: 'Correo o contraseña incorrectos.' };
      }
      if (!localUser.active) {
        return { error: 'Este usuario está desactivado.' };
      }

      setApiMode('demo');
      setCurrentUserId(localUser.id);
      triggerBrandSplash(
        resolveBrandForUser(localUser),
        localUser.role === 'AGENCY_ADMIN'
          ? 'Cargando Vista de Agencia · EntonGrowth...'
          : undefined
      );
      if (localUser.role === 'AGENCY_ADMIN') {
        setViewMode('agency');
      } else {
        if (localUser.tenant_id) setActiveTenantId(localUser.tenant_id);
        setViewMode('tenant');
        setActiveModule(localUser.allowed_modules[0] ?? 'control-center');
      }
      appLogger.warn('UI', 'API_FALLBACK_DEMO_LOGIN', {
        user_id: localUser.id,
      });
      refreshLogs();
      return { user: localUser };
    }
  };

  const handleLogout = () => {
    apiClient.logout();
    appLogger.info('UI', 'USER_LOGGED_OUT', { user_id: currentUserId });
    setCurrentUserId(null);
    setViewMode('agency');
    setMobileNavOpen(false);
    setShowLogDrawer(false);
    setApiNotice(null);
    refreshLogs();
  };

  const handleCreateTenant = (payload: {
    name: string;
    industry: string;
    plan: TenantPlan;
    currency: string;
    enabled_modules: ClientModuleId[];
    enabled_integrations: IntegrationProvider[];
  }) => {
    const slug = payload.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `tenant-${Date.now()}`;
    const initials = payload.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
    const palette = [
      'bg-indigo-600',
      'bg-emerald-600',
      'bg-amber-600',
      'bg-sky-600',
      'bg-fuchsia-600',
    ];
    const motionOrder: LoginMotionStyle[] = [
      'aurora',
      'pulse-grid',
      'floating-orbs',
      'diagonal-beams',
    ];
    const colorPairs: [string, string][] = [
      ['#6366f1', '#8b5cf6'],
      ['#10b981', '#06b6d4'],
      ['#f59e0b', '#f97316'],
      ['#ec4899', '#8b5cf6'],
      ['#0ea5e9', '#6366f1'],
    ];
    const [brandPrimary, brandSecondary] =
      colorPairs[tenants.length % colorPairs.length];
    const assignedMotion = motionOrder[tenants.length % motionOrder.length];

    const created: Tenant = {
      id,
      slug: slug || id,
      name: payload.name,
      initials: initials || 'EM',
      industry: payload.industry,
      currency: payload.currency,
      accentColor: palette[tenants.length % palette.length],
      plan: payload.plan,
      status: payload.plan === 'Prueba' ? 'trial' : 'active',
      active_users: 0,
      monthly_gmv: 0,
      events_24h: 0,
      created_at: new Date().toISOString().slice(0, 10),
      logo_url: null,
      brand_primary: brandPrimary,
      brand_secondary: brandSecondary,
      login_motion: assignedMotion,
      tagline: `Panel de crecimiento de ${payload.name}`,
      email_domain: `${slug || 'empresa'}.com`,
      enabled_modules: payload.enabled_modules,
      enabled_integrations: payload.enabled_integrations,
    };

    if (apiMode === 'live') {
      apiClient
        .createAgencyTenant({
          ...payload,
          brand_primary: brandPrimary,
          brand_secondary: brandSecondary,
          login_motion: assignedMotion,
          tagline: created.tagline,
          email_domain: created.email_domain,
        })
        .catch(() => undefined);
    }

    // Inicializar tarjetas de integraciones desconectadas para la nueva empresa
    const seededIntegrations: TenantIntegration[] = ALL_INTEGRATION_PROVIDERS.map(
      (p) => ({
        id: `int-${id}-${p.provider.toLowerCase()}`,
        tenant_id: id,
        provider: p.provider,
        name: p.label,
        category:
          p.provider === 'META_ADS_CAPI' ||
          p.provider === 'GOOGLE_ADS_GA4' ||
          p.provider === 'TIKTOK_ADS_EVENTS'
            ? 'ADS_MEASUREMENT'
            : 'STORE_PAYMENTS',
        auth_mode:
          p.provider === 'STRIPE' || p.provider === 'WOOCOMMERCE'
            ? 'API_KEY'
            : 'OAUTH',
        description: `Conexión aislada de ${p.label} para ${payload.name}.`,
        status: 'disconnected',
        external_account_label: null,
        last_sync_at: null,
      })
    );

    setTenants((prev) => [created, ...prev]);
    setIntegrations((prev) => [...prev, ...seededIntegrations]);
    appLogger.info('UI', 'TENANT_CREATED', {
      tenant_id: id,
      name: payload.name,
      enabled_modules: payload.enabled_modules,
    });
    setPlatformActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        tenant_id: id,
        tenant_name: payload.name,
        category: 'ACCOUNT',
        message: `Nueva empresa creada (${payload.plan}) con ${payload.enabled_modules.length} módulos activos.`,
        timestamp: 'Ahora',
      },
      ...prev,
    ]);
    refreshLogs();
  };

  const handleToggleTenantModule = (
    tenantId: string,
    moduleId: ClientModuleId
  ) => {
    let nextEnabledModules: ClientModuleId[] | null = null;
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== tenantId) return t;
        const exists = t.enabled_modules.includes(moduleId);
        const updated = exists
          ? t.enabled_modules.filter((m) => m !== moduleId)
          : [...t.enabled_modules, moduleId];
        if (updated.length === 0) return t;
        nextEnabledModules = updated;
        return { ...t, enabled_modules: updated };
      })
    );

    // Sincronizar automáticamente con usuarios asignados a esta empresa
    setUsers((prev) =>
      prev.map((u) => {
        if (u.tenant_id !== tenantId) return u;
        if (!nextEnabledModules) return u;
        return { ...u, allowed_modules: nextEnabledModules };
      })
    );

    appLogger.info('UI', 'TENANT_MODULE_UPDATED', { tenantId, moduleId });
    pushActivity(
      tenantId,
      'RULE',
      `Módulo "${moduleId}" actualizado en la empresa y sincronizado a sus usuarios.`
    );
    refreshLogs();
  };

  const handleToggleTenantIntegration = (
    tenantId: string,
    provider: IntegrationProvider
  ) => {
    let nextEnabledInts: IntegrationProvider[] | null = null;
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== tenantId) return t;
        const exists = t.enabled_integrations.includes(provider);
        const updated = exists
          ? t.enabled_integrations.filter((p) => p !== provider)
          : [...t.enabled_integrations, provider];
        nextEnabledInts = updated;
        return { ...t, enabled_integrations: updated };
      })
    );

    // Sincronizar automáticamente con usuarios asignados a esta empresa
    setUsers((prev) =>
      prev.map((u) => {
        if (u.tenant_id !== tenantId) return u;
        if (!nextEnabledInts) return u;
        return { ...u, allowed_integrations: nextEnabledInts };
      })
    );

    appLogger.info('UI', 'TENANT_INTEGRATION_UPDATED', { tenantId, provider });
    pushActivity(
      tenantId,
      'RULE',
      `Integración "${provider}" actualizada en la empresa y sincronizada a sus usuarios.`
    );
    refreshLogs();
  };

  const handleUpdateTenantBrand = (
    tenantId: string,
    patch: Partial<TenantBrandConfig>
  ) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === tenantId ? { ...t, ...patch } : t))
    );
    if (apiMode === 'live') {
      apiClient.patchAgencyTenant(tenantId, patch).catch(() => undefined);
    }
    appLogger.info('UI', 'TENANT_BRAND_UPDATED', {
      tenant_id: tenantId,
      fields: Object.keys(patch),
    });
    pushActivity(
      tenantId,
      'ACCOUNT',
      'Identidad visual y dinamismo de inicio actualizados.'
    );
    refreshLogs();
  };

  const handleUpdateUser = (
    userId: string,
    patch: Partial<Pick<AppUser, 'name' | 'email' | 'role_label' | 'tenant_id'>>
  ) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const targetTenant = patch.tenant_id
          ? tenants.find((t) => t.id === patch.tenant_id)
          : undefined;
        const isReassignment =
          Boolean(patch.tenant_id) && patch.tenant_id !== u.tenant_id;

        const updated: AppUser = {
          ...u,
          ...patch,
          // Al cambiar de empresa, hereda automáticamente los módulos e integraciones predeterminados de la nueva empresa
          ...(isReassignment && targetTenant
            ? {
                allowed_modules: [...targetTenant.enabled_modules],
                allowed_integrations: [...targetTenant.enabled_integrations],
              }
            : {}),
        };

        if (isReassignment && patch.tenant_id) {
          const prevTenantName =
            tenants.find((t) => t.id === u.tenant_id)?.name ?? 'Sin empresa';
          const nextTenantName = targetTenant?.name ?? 'Sin empresa';
          appLogger.info('UI', 'USER_TENANT_REASSIGNED', {
            userId,
            from_tenant_id: u.tenant_id,
            to_tenant_id: patch.tenant_id,
            inherited_modules: updated.allowed_modules,
          });
          pushActivity(
            patch.tenant_id,
            'ACCOUNT',
            `${u.name} fue reasignado de ${prevTenantName} a ${nextTenantName} (heredó ${updated.allowed_modules.length} módulos).`
          );
        } else {
          appLogger.info('UI', 'USER_UPDATED', { userId, ...patch });
        }
        return updated;
      })
    );
    refreshLogs();
  };

  const handleToggleUserActive = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const nextActive = !u.active;
        appLogger.warn('UI', 'USER_ACTIVE_TOGGLED', { userId, active: nextActive });
        if (u.tenant_id) {
          pushActivity(
            u.tenant_id,
            'ACCOUNT',
            `Acceso de ${u.name} ${nextActive ? 'activado' : 'desactivado'} por Agencia.`
          );
        }
        return { ...u, active: nextActive };
      })
    );
    refreshLogs();
  };

  const handleToggleUserModule = (userId: string, moduleId: ClientModuleId) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const exists = u.allowed_modules.includes(moduleId);
        const nextModules = exists
          ? u.allowed_modules.filter((m) => m !== moduleId)
          : [...u.allowed_modules, moduleId];
        if (nextModules.length === 0) return u;
        appLogger.info('UI', 'USER_MODULE_PERMISSION_UPDATED', {
          userId,
          moduleId,
          visible: !exists,
        });
        if (u.tenant_id) {
          pushActivity(
            u.tenant_id,
            'RULE',
            `Módulo "${moduleId}" ${!exists ? 'habilitado' : 'ocultado'} para ${u.name}.`
          );
        }
        return { ...u, allowed_modules: nextModules };
      })
    );
    refreshLogs();
  };

  const handleToggleUserIntegration = (
    userId: string,
    provider: IntegrationProvider
  ) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const exists = u.allowed_integrations.includes(provider);
        const nextIntegrations = exists
          ? u.allowed_integrations.filter((p) => p !== provider)
          : [...u.allowed_integrations, provider];
        appLogger.info('UI', 'USER_INTEGRATION_PERMISSION_UPDATED', {
          userId,
          provider,
          visible: !exists,
        });
        if (u.tenant_id) {
          pushActivity(
            u.tenant_id,
            'RULE',
            `Integración "${provider}" ${!exists ? 'habilitada' : 'ocultada'} para ${u.name}.`
          );
        }
        return { ...u, allowed_integrations: nextIntegrations };
      })
    );
    refreshLogs();
  };

  const handleCreateUser = (payload: {
    name: string;
    email: string;
    password: string;
    role_label: string;
    tenant_id: string;
  }) => {
    if (apiMode === 'live') {
      apiClient.createAgencyUser(payload).catch(() => undefined);
    }
    const targetTenant = tenants.find((t) => t.id === payload.tenant_id);
    const created: AppUser = {
      id: `usr-${Date.now()}`,
      name: payload.name,
      email: payload.email,
      role: 'CLIENT_MEMBER',
      role_label: payload.role_label,
      tenant_id: payload.tenant_id,
      active: true,
      allowed_modules: targetTenant
        ? [...targetTenant.enabled_modules]
        : ALL_CLIENT_MODULES.map((m) => m.id),
      allowed_integrations: targetTenant
        ? [...targetTenant.enabled_integrations]
        : ALL_INTEGRATION_PROVIDERS.map((p) => p.provider),
    };
    setUsers((prev) => [...prev, created]);
    appLogger.info('UI', 'CLIENT_USER_CREATED', {
      user_id: created.id,
      tenant_id: created.tenant_id,
    });
    pushActivity(
      created.tenant_id ?? 'platform',
      'ACCOUNT',
      `Nuevo usuario asignado: ${created.name} (${created.email}).`
    );
    refreshLogs();
  };

  const handleChangeOwnPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<string | null> => {
    if (apiMode !== 'live') {
      return 'Conecta el Worker API para cambiar tu contraseña en D1.';
    }
    try {
      await apiClient.changePassword(currentPassword, newPassword);
      appLogger.info('UI', 'ADMIN_PASSWORD_CHANGED');
      refreshLogs();
      return null;
    } catch (err) {
      return err instanceof ApiError
        ? err.message
        : 'No se pudo actualizar la contraseña.';
    }
  };

  const handleResetUserPassword = async (
    userId: string,
    newPassword: string
  ): Promise<string | null> => {
    if (apiMode !== 'live') {
      return 'Conecta el Worker API para actualizar contraseñas en D1.';
    }
    try {
      await apiClient.resetAgencyUserPassword(userId, newPassword);
      appLogger.info('UI', 'CLIENT_PASSWORD_RESET', { userId });
      refreshLogs();
      return null;
    } catch (err) {
      return err instanceof ApiError
        ? err.message
        : 'No se pudo restablecer la contraseña.';
    }
  };

  const pushActivity = (
    tenantId: string,
    category: PlatformActivityItem['category'],
    message: string
  ) => {
    const tName = tenants.find((t) => t.id === tenantId)?.name ?? 'Plataforma';
    setPlatformActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        tenant_id: tenantId,
        tenant_name: tName,
        category,
        message,
        timestamp: 'Ahora',
      },
      ...prev,
    ]);
  };

  const handleSelectTenant = (tenantId: string) => {
    setActiveTenantId(tenantId);
    const chosen = tenants.find((t) => t.id === tenantId);
    appLogger.info('UI', 'TENANT_SWITCHED', {
      tenant_id: tenantId,
      tenant_name: chosen?.name,
    });
    refreshLogs();
  };

  const handleOpenTenantFromAdmin = (tenantId: string) => {
    handleSelectTenant(tenantId);
    setViewMode('tenant');
    setActiveModule('control-center');
  };

  const handleToggleTenantStatus = (tenantId: string) => {
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== tenantId) return t;
        const nextStatus = t.status === 'suspended' ? 'active' : 'suspended';
        appLogger.warn('UI', 'TENANT_STATUS_CHANGED', {
          tenant_id: tenantId,
          nextStatus,
        });
        pushActivity(
          tenantId,
          'ACCOUNT',
          nextStatus === 'active'
            ? 'Cuenta reactivada por Super Admin.'
            : 'Cuenta suspendida temporalmente por Super Admin.'
        );
        return { ...t, status: nextStatus };
      })
    );
    refreshLogs();
  };

  const handleUpdateRequestStatus = (
    requestId: string,
    status: TenantRequestStatus
  ) => {
    setTenantRequests((prev) =>
      prev.map((r) => {
        if (r.id !== requestId) return r;
        appLogger.info('UI', 'TENANT_REQUEST_UPDATED', {
          requestId,
          tenant_id: r.tenant_id,
          status,
        });
        pushActivity(
          r.tenant_id,
          'REQUEST',
          `Petición "${r.title}" actualizada a estado: ${status}.`
        );
        return { ...r, status };
      })
    );
    refreshLogs();
  };

  const handleCreateRequest = (
    req: Pick<
      TenantRequest,
      'tenant_id' | 'type' | 'title' | 'details' | 'priority' | 'requested_by'
    >
  ) => {
    const tName =
      tenants.find((t) => t.id === req.tenant_id)?.name ?? 'Empresa';
    const created: TenantRequest = {
      ...req,
      id: `req-${Date.now()}`,
      tenant_name: tName,
      status: 'pending',
      created_at: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setTenantRequests((prev) => [created, ...prev]);
    appLogger.info('UI', 'TENANT_REQUEST_CREATED', {
      id: created.id,
      tenant_id: created.tenant_id,
      type: created.type,
    });
    pushActivity(created.tenant_id, 'REQUEST', `Nueva petición: ${created.title}`);
    refreshLogs();
  };

  const handleConnectIntegration = (
    integrationId: string,
    accountLabel: string
  ) => {
    // TODO: CONECTAR_REAL — En Fase 2 iniciar flujo OAuth2 / guardar credenciales cifradas AES-256-GCM en tenant_integrations
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === integrationId
          ? {
              ...item,
              status: 'connected',
              external_account_label: accountLabel,
              last_sync_at: 'Recién conectado',
              status_message: undefined,
            }
          : item
      )
    );
    appLogger.info('CAPI', 'INTEGRATION_CONNECTED', {
      tenant_id: activeTenant.id,
      integrationId,
      accountLabel,
    });
    refreshLogs();
  };

  const handleDisconnectIntegration = (integrationId: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === integrationId
          ? {
              ...item,
              status: 'disconnected',
              external_account_label: null,
              last_sync_at: null,
              status_message: undefined,
            }
          : item
      )
    );
    appLogger.warn('CAPI', 'INTEGRATION_DISCONNECTED', {
      tenant_id: activeTenant.id,
      integrationId,
    });
    refreshLogs();
  };

  const handleTestIntegration = (integrationId: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === integrationId
          ? {
              ...item,
              status: 'connected',
              last_sync_at: 'Verificado ahora',
              status_message: undefined,
            }
          : item
      )
    );
    appLogger.info('CAPI', 'INTEGRATION_HEALTHCHECK_OK', {
      tenant_id: activeTenant.id,
      integrationId,
    });
    refreshLogs();
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    appLogger.info('FILTERS', 'GLOBAL_FILTERS_RESET');
    refreshLogs();
  };

  // Campañas únicas para selector global
  const campaigns = useMemo(() => {
    const map = new Map<string, string>();
    ads.forEach((a) => map.set(a.campaign_id, a.campaign_name));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [ads]);

  const dateMult = DATE_RANGE_MULTIPLIER[filters.dateRange];

  // Datos filtrados por barra global
  const filteredAds = useMemo(() => {
    return ads
      .filter((a) => filters.channel === 'ALL' || a.channel === filters.channel)
      .filter((a) => filters.productId === 'ALL' || a.product_id === filters.productId)
      .filter((a) => filters.campaignId === 'ALL' || a.campaign_id === filters.campaignId)
      .map((a) => ({
        ...a,
        spend: a.spend * dateMult,
        impressions: Math.round(a.impressions * dateMult),
        clicks: Math.round(a.clicks * dateMult),
        video_3s_views: Math.round(a.video_3s_views * dateMult),
        thruplays: Math.round(a.thruplays * dateMult),
        purchases: Math.max(1, Math.round(a.purchases * dateMult)),
        attributed_revenue: a.attributed_revenue * dateMult,
      }));
  }, [ads, filters, dateMult]);

  const filteredSnapshots = useMemo(() => {
    return ORDER_SNAPSHOT_ROWS.filter(
      (r) => filters.channel === 'ALL' || r.channel === filters.channel
    )
      .filter((r) => filters.productId === 'ALL' || r.product_id === filters.productId)
      .map((r) => ({
        ...r,
        units_sold: Math.max(1, Math.round(r.units_sold * dateMult)),
        gross_revenue: r.gross_revenue * dateMult,
        net_profit: r.net_profit * dateMult,
      }));
  }, [filters, dateMult]);

  const filteredCapiMetrics = useMemo(() => {
    return CAPI_FUNNEL_METRICS.filter(
      (m) => filters.channel === 'ALL' || m.channel === filters.channel
    ).map((m) => ({
      ...m,
      pixel_events: Math.round(m.pixel_events * dateMult),
      capi_events: Math.round(m.capi_events * dateMult),
      deduplicated_events: Math.round(m.deduplicated_events * dateMult),
    }));
  }, [filters.channel, dateMult]);

  const filteredCapiSamples = useMemo(() => {
    return CAPI_EVENT_SAMPLES.filter(
      (s) => filters.channel === 'ALL' || s.channel === filters.channel
    ).filter((s) => filters.productId === 'ALL' || s.product_id === filters.productId);
  }, [filters.channel, filters.productId]);

  const filteredWebPages = useMemo(() => {
    return WEB_PAGE_METRICS.filter(
      (w) => filters.channel === 'ALL' || w.channel === filters.channel
    )
      .filter((w) => filters.productId === 'ALL' || w.product_id === filters.productId)
      .map((w) => ({
        ...w,
        sessions: Math.max(10, Math.round(w.sessions * dateMult)),
      }));
  }, [filters.channel, filters.productId, dateMult]);

  const filteredCohorts = useMemo(() => {
    return CUSTOMER_LTA_COHORTS.filter(
      (c) => filters.channel === 'ALL' || c.channel === filters.channel
    ).filter((c) => filters.productId === 'ALL' || c.product_id === filters.productId);
  }, [filters.channel, filters.productId]);

  const filteredRecommendations = useMemo(() => {
    return recommendations
      .filter(
        (r) =>
          filters.channel === 'ALL' ||
          r.channel === 'ALL' ||
          r.channel === filters.channel
      )
      .filter(
        (r) =>
          filters.productId === 'ALL' ||
          r.product_id === 'ALL' ||
          r.product_id === filters.productId
      );
  }, [recommendations, filters.channel, filters.productId]);

  // Agregados para Módulo 1
  const totalRevenue = filteredSnapshots.reduce((s, r) => s + r.gross_revenue, 0);
  const totalNetProfit = filteredSnapshots.reduce((s, r) => s + r.net_profit, 0);
  const totalOrders = filteredSnapshots.reduce((s, r) => s + r.units_sold, 0);
  const totalSpend = filteredSnapshots.reduce(
    (s, r) => s + r.allocated_cpa * r.units_sold,
    0
  );
  const avgEmq =
    filteredCapiMetrics.length > 0
      ? filteredCapiMetrics.reduce((s, m) => s + m.emq_score, 0) /
        filteredCapiMetrics.length
      : 0;

  const activeGoal =
    goals.find((g) => g.channel === filters.channel) ?? goals[0];

  const scaledTrend = useMemo(
    () =>
      DAILY_TREND_30D.map((pt) => ({
        ...pt,
        revenue: Math.round(pt.revenue * (filters.channel === 'ALL' ? 1 : 0.48)),
        net_profit: Math.round(pt.net_profit * (filters.channel === 'ALL' ? 1 : 0.48)),
      })),
    [filters.channel]
  );

  const pendingRecs = recommendations.filter((r) => r.status === 'pending');
  const top3Alerts = [...filteredRecommendations]
    .filter((r) => r.status === 'pending')
    .sort((a, b) => a.priority_tier - b.priority_tier)
    .slice(0, 3);

  // Handlers interactivos con logging estructurado
  const handleUpdateAdTag = (adId: string, tag: CreativeTag) => {
    setAds((prev) => prev.map((a) => (a.id === adId ? { ...a, tag } : a)));
    appLogger.info('UI', 'AD_TAG_UPDATED', { adId, tag });
    refreshLogs();
  };

  const handleUpdateAdNotes = (adId: string, notes: string) => {
    setAds((prev) => prev.map((a) => (a.id === adId ? { ...a, notes } : a)));
    appLogger.info('UI', 'AD_NOTES_UPDATED', { adId, length: notes.length });
    refreshLogs();
  };

  const handleChangeRecommendationStatus = (
    id: string,
    status: RecommendationStatus
  ) => {
    if (apiMode === 'live') {
      apiClient
        .patchRecommendation(id, status, status === 'applied' ? 8.5 : null, activeTenant.id)
        .catch((err) => {
          if (err instanceof ApiError && err.status === 409) {
            setApiNotice(
              'El backend bloqueó esta acción por guardrail de integridad pendiente.'
            );
          }
        });
    }

    setRecommendations((prev) =>
      prev.map((rec) => {
        if (rec.id !== id) return rec;
        const now = new Date();
        const cooldownDate = new Date(
          now.getTime() + rec.cooldown_hours * 3600 * 1000
        );
        const cooldownStr =
          status === 'applied' || status === 'dismissed'
            ? cooldownDate.toISOString().slice(0, 16).replace('T', ' ')
            : null;
        const simulatedDelta =
          status === 'applied' ? rec.impact_delta_pct ?? 8.5 : rec.impact_delta_pct;

        appLogger.info('RULE_EVAL', 'RECOMMENDATION_STATUS_CHANGED', {
          id: rec.id,
          rule_code: rec.rule_code,
          prev_status: rec.status,
          next_status: status,
          cooldown_hours: rec.cooldown_hours,
          cooldown_until: cooldownStr,
        });

        return {
          ...rec,
          status,
          cooldown_until: cooldownStr,
          impact_delta_pct: simulatedDelta,
          updated_at: now.toISOString().slice(0, 16).replace('T', ' '),
        };
      })
    );
    refreshLogs();
  };

  const handleAddCommissionRule = (rule: Omit<CommissionRule, 'id'>) => {
    if (apiMode === 'live') {
      apiClient.createCommission(rule, activeTenant.id).catch(() => undefined);
    }
    const id = `comm-${Date.now()}`;
    setCommissionRules((prev) => [{ ...rule, id }, ...prev]);
    appLogger.info('COMMISSION', 'COMMISSION_RULE_CREATED', {
      id,
      scope: `${rule.scope_type}:${rule.scope_value}`,
      rate_pct: rule.rate_pct,
      effective_from: rule.effective_from,
      historical_snapshots_recalculated: false,
    });
    refreshLogs();
  };

  const handleCloseCommissionRule = (id: string) => {
    if (apiMode === 'live') {
      apiClient.closeCommission(id, activeTenant.id).catch(() => undefined);
    }
    const today = new Date().toISOString().slice(0, 10);
    setCommissionRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, effective_to: today } : r))
    );
    appLogger.info('COMMISSION', 'COMMISSION_RULE_CLOSED', {
      id,
      effective_to: today,
    });
    refreshLogs();
  };

  const handleDeleteCommissionRule = (id: string) => {
    setCommissionRules((prev) => prev.filter((r) => r.id !== id));
    appLogger.warn('COMMISSION', 'COMMISSION_RULE_DELETED_IN_MEMORY', { id });
    refreshLogs();
  };

  const handleUpdateProductCosts = (
    productId: string,
    patch: Pick<Product, 'sale_price' | 'base_unit_cost' | 'base_shipping_cost'>
  ) => {
    if (apiMode === 'live') {
      apiClient.patchProduct(productId, patch, activeTenant.id).catch(() => undefined);
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );
    appLogger.info('SNAPSHOT', 'PRODUCT_BASE_COSTS_UPDATED', {
      productId,
      ...patch,
      applies_to: 'FUTURE_ORDERS_ONLY',
    });
    refreshLogs();
  };

  const handleUpdateGoal = (goalId: string, patch: Partial<GoalTarget>) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, ...patch } : g))
    );
    appLogger.info('UI', 'GOAL_TARGET_UPDATED', { goalId, ...patch });
    refreshLogs();
  };

  const handleUpdateThresholds = (next: AlertThresholds) => {
    setThresholds(next);
    appLogger.info('RULE_EVAL', 'ALERT_THRESHOLDS_UPDATED', { ...next });
    refreshLogs();
  };

  // 1. Pantalla de Inicio de Sesión
  if (!currentUser) {
    return (
      <LoginScreen
        tenants={tenants}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onLogin={handleLogin}
      />
    );
  }

  // 2. Vista de Agencia (Dashboard aparte para AGENCY_ADMIN)
  if (currentUser.role === 'AGENCY_ADMIN' && viewMode === 'agency') {
    return (
      <>
        <SuperAdminModule
          currentUser={currentUser}
          tenants={tenants}
          users={users}
          allIntegrations={integrations}
          requests={tenantRequests}
          activities={platformActivities}
          theme={theme}
          logCount={logs.length}
          onToggleTheme={handleToggleTheme}
          onToggleLogDrawer={() => setShowLogDrawer((v) => !v)}
          onLogout={handleLogout}
          onOpenTenant={handleOpenTenantFromAdmin}
          onToggleTenantStatus={handleToggleTenantStatus}
          onCreateTenant={handleCreateTenant}
          onToggleTenantModule={handleToggleTenantModule}
          onToggleTenantIntegration={handleToggleTenantIntegration}
          onUpdateTenantBrand={handleUpdateTenantBrand}
          onPreviewBrandSplash={(brand) =>
            triggerBrandSplash(brand, `Vista previa de inicio · ${brand.name}`)
          }
          onToggleUserActive={handleToggleUserActive}
          onUpdateUser={handleUpdateUser}
          onToggleUserModule={handleToggleUserModule}
          onToggleUserIntegration={handleToggleUserIntegration}
          onCreateUser={handleCreateUser}
          onChangeOwnPassword={handleChangeOwnPassword}
          onResetUserPassword={handleResetUserPassword}
          onUpdateRequestStatus={handleUpdateRequestStatus}
          onCreateRequest={handleCreateRequest}
        />

        {splashState && (
          <BrandSplashLoader
            brand={splashState.brand}
            subtitle={splashState.subtitle}
            fadingOut={splashState.fadingOut}
          />
        )}

        {showLogDrawer && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div
              aria-hidden="true"
              onClick={() => setShowLogDrawer(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />
            <div className="relative z-10 w-full sm:w-96 max-w-full h-full bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100">
                    Registro de Actividad del Sistema
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    Historial técnico de sesiones, permisos y cambios
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogDrawer(false)}
                  aria-label="Cerrar actividad"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-400 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 font-mono text-[11px] pb-safe">
                {logs.map((entry, idx) => (
                  <div
                    key={`${entry.timestamp}-${idx}`}
                    className="rounded-lg bg-slate-900 border border-slate-800 p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-indigo-400 font-semibold break-all">
                        [{entry.domain}] {entry.event}
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {entry.timestamp.slice(11, 19)}
                      </span>
                    </div>
                    {entry.payload && (
                      <pre className="text-[10px] text-slate-400 overflow-x-auto whitespace-pre-wrap break-words">
                        {JSON.stringify(entry.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // 3. Dashboard de Empresa (filtrado por permisos del usuario)
  const effectiveModule: ClientModuleId = allowedModules.includes(
    activeModule as ClientModuleId
  )
    ? (activeModule as ClientModuleId)
    : allowedModules[0];

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      <Sidebar
        currentUser={currentUser}
        activeModule={effectiveModule}
        allowedModules={allowedModules}
        onSelectModule={setActiveModule}
        pendingRecommendationsCount={pendingRecs.length}
        criticalAlertsCount={
          pendingRecs.filter((r) => r.severity === 'critical').length
        }
        tenants={tenants}
        activeTenant={activeTenant}
        onSelectTenant={handleSelectTenant}
        onReturnToAgency={
          currentUser.role === 'AGENCY_ADMIN'
            ? () => setViewMode('agency')
            : undefined
        }
        onLogout={handleLogout}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopFilterBar
          filters={filters}
          onChangeFilters={handleChangeFilters}
          onResetFilters={handleResetFilters}
          products={products}
          campaigns={campaigns}
          onToggleLogDrawer={() => setShowLogDrawer((v) => !v)}
          logCount={logs.length}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          apiMode={apiMode}
          activeTenant={activeTenant}
          onOpenMobileMenu={() => setMobileNavOpen(true)}
        />

        {apiNotice && (
          <div className="mx-3 sm:mx-5 lg:mx-6 mt-3 sm:mt-4 rounded-lg bg-amber-500/15 border border-amber-500/35 px-3.5 sm:px-4 py-2.5 text-xs text-amber-300 flex items-center justify-between gap-2">
            <span className="leading-snug">{apiNotice}</span>
            <button
              type="button"
              onClick={() => setApiNotice(null)}
              className="text-xs underline shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 bottom-nav-spacer max-w-[1600px] w-full mx-auto min-w-0">
          {effectiveModule === 'control-center' && (
            <ControlCenterModule
              totalRevenue={totalRevenue}
              totalSpend={totalSpend}
              totalNetProfit={totalNetProfit}
              totalOrders={totalOrders}
              avgEmq={avgEmq}
              goal={activeGoal}
              trendData={scaledTrend}
              topAlerts={top3Alerts}
              onNavigate={setActiveModule}
            />
          )}

          {effectiveModule === 'acquisition-capi' && (
            <AcquisitionCapiModule
              capiMetrics={filteredCapiMetrics}
              capiSamples={filteredCapiSamples}
              webPages={filteredWebPages}
              thresholds={thresholds}
            />
          )}

          {effectiveModule === 'creatives' && (
            <CreativesModule
              ads={filteredAds}
              products={products}
              onUpdateAdTag={handleUpdateAdTag}
              onUpdateAdNotes={handleUpdateAdNotes}
            />
          )}

          {effectiveModule === 'profitability' && (
            <ProfitabilityModule
              snapshotRows={filteredSnapshots}
              ltaCohorts={filteredCohorts}
            />
          )}

          {effectiveModule === 'recommendations' && (
            <RecommendationsModule
              recommendations={filteredRecommendations}
              allRecommendations={recommendations}
              onChangeStatus={handleChangeRecommendationStatus}
            />
          )}

          {effectiveModule === 'settings-rules' && (
            <SettingsRulesModule
              activeTenant={activeTenant}
              integrations={tenantIntegrations}
              commissionRules={commissionRules}
              products={products}
              goals={goals}
              thresholds={thresholds}
              onConnectIntegration={handleConnectIntegration}
              onDisconnectIntegration={handleDisconnectIntegration}
              onTestIntegration={handleTestIntegration}
              onAddCommissionRule={handleAddCommissionRule}
              onCloseCommissionRule={handleCloseCommissionRule}
              onDeleteCommissionRule={handleDeleteCommissionRule}
              onUpdateProductCosts={handleUpdateProductCosts}
              onUpdateGoal={handleUpdateGoal}
              onUpdateThresholds={handleUpdateThresholds}
            />
          )}
        </main>
      </div>

      {/* Navegación inferior fija mobile-first (< lg) */}
      <MobileBottomNav
        activeModule={effectiveModule}
        allowedModules={allowedModules}
        pendingRecommendationsCount={pendingRecs.length}
        onSelectModule={setActiveModule}
        onOpenMenu={() => setMobileNavOpen(true)}
      />

      {/* Splash Screen de carga personalizado al iniciar sesión */}
      {splashState && (
        <BrandSplashLoader
          brand={splashState.brand}
          subtitle={splashState.subtitle}
          fadingOut={splashState.fadingOut}
        />
      )}

      {/* Drawer lateral de logs estructurados */}
      {showLogDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            aria-hidden="true"
            onClick={() => setShowLogDrawer(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full sm:w-96 max-w-full h-full bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100">
                  Registro de Actividad del Sistema
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Historial técnico de filtros, acciones aplicadas y cambios en reglas
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLogDrawer(false)}
                aria-label="Cerrar actividad"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-400 shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 font-mono text-[11px] pb-safe">
              {logs.map((entry, idx) => (
                <div
                  key={`${entry.timestamp}-${idx}`}
                  className="rounded-lg bg-slate-900 border border-slate-800 p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-indigo-400 font-semibold break-all">
                      [{entry.domain}] {entry.event}
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {entry.timestamp.slice(11, 19)}
                    </span>
                  </div>
                  {entry.payload && (
                    <pre className="text-[10px] text-slate-400 overflow-x-auto whitespace-pre-wrap break-words">
                      {JSON.stringify(entry.payload, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
