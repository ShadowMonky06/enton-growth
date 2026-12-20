import React, { useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Inbox,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  PauseCircle,
  PlayCircle,
  Plug,
  Plus,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Terminal,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ActiveLoginBrand,
  CompanyBrandEmblem,
  LOGIN_MOTION_LABELS,
} from '../components/auth/DynamicBrandBackdrop';
import { EntonLogo } from '../components/common/EntonLogo';
import { KpiCard } from '../components/common/KpiCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { processUploadedLogo } from '../lib/colorExtractor';
import { formatCurrency, formatNumber } from '../lib/formatters';
import {
  ALL_CLIENT_MODULES,
  ALL_INTEGRATION_PROVIDERS,
} from '../mocks/dashboardData';
import {
  AppUser,
  ClientModuleId,
  IntegrationProvider,
  LoginMotionStyle,
  PlatformActivityItem,
  Tenant,
  TenantBrandConfig,
  TenantIntegration,
  TenantPlan,
  TenantRequest,
  TenantRequestStatus,
  TenantRequestType,
  TenantStatus,
} from '../types/domain';

type AgencyTab = 'tenants' | 'users' | 'requests' | 'activity';

interface SuperAdminModuleProps {
  currentUser: AppUser;
  tenants: Tenant[];
  users: AppUser[];
  allIntegrations: TenantIntegration[];
  requests: TenantRequest[];
  activities: PlatformActivityItem[];
  theme: 'dark' | 'light';
  logCount: number;
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleLogDrawer: () => void;
  onLogout: () => void;
  onOpenTenant: (tenantId: string) => void;
  onToggleTenantStatus: (tenantId: string) => void;
  onCreateTenant: (payload: {
    name: string;
    industry: string;
    plan: TenantPlan;
    currency: string;
    enabled_modules: ClientModuleId[];
    enabled_integrations: IntegrationProvider[];
  }) => void;
  onToggleTenantModule: (tenantId: string, moduleId: ClientModuleId) => void;
  onToggleTenantIntegration: (
    tenantId: string,
    provider: IntegrationProvider
  ) => void;
  onUpdateTenantBrand: (
    tenantId: string,
    patch: Partial<TenantBrandConfig>
  ) => void;
  onPreviewBrandSplash: (brand: ActiveLoginBrand) => void;
  onToggleUserActive: (userId: string) => void;
  onUpdateUser: (
    userId: string,
    patch: Partial<Pick<AppUser, 'name' | 'email' | 'role_label' | 'tenant_id'>>
  ) => void;
  onToggleUserModule: (userId: string, moduleId: ClientModuleId) => void;
  onToggleUserIntegration: (
    userId: string,
    provider: IntegrationProvider
  ) => void;
  onCreateUser: (payload: {
    name: string;
    email: string;
    password: string;
    role_label: string;
    tenant_id: string;
  }) => void;
  onChangeOwnPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<string | null>;
  onResetUserPassword: (
    userId: string,
    newPassword: string
  ) => Promise<string | null>;
  onUpdateRequestStatus: (requestId: string, status: TenantRequestStatus) => void;
  onCreateRequest: (
    req: Pick<
      TenantRequest,
      'tenant_id' | 'type' | 'title' | 'details' | 'priority' | 'requested_by'
    >
  ) => void;
}

const REQUEST_TYPE_LABEL: Record<TenantRequestType, string> = {
  NEW_INTEGRATION: 'Nueva integración',
  SUPPORT: 'Soporte técnico',
  PLAN_UPGRADE: 'Ampliación de plan',
};

const TENANT_STATUS_META: Record<
  TenantStatus,
  { label: string; variant: 'emerald' | 'amber' | 'rose' }
> = {
  active: { label: 'Activa', variant: 'emerald' },
  trial: { label: 'En prueba', variant: 'amber' },
  suspended: { label: 'Suspendida', variant: 'rose' },
};

const ACTIVITY_BADGE: Record<
  PlatformActivityItem['category'],
  { label: string; variant: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' }
> = {
  WEBHOOK: { label: 'Webhook', variant: 'emerald' },
  INTEGRATION: { label: 'Integración', variant: 'amber' },
  REQUEST: { label: 'Petición', variant: 'indigo' },
  ACCOUNT: { label: 'Cuenta', variant: 'sky' },
  RULE: { label: 'Permisos', variant: 'rose' },
};

export const SuperAdminModule: React.FC<SuperAdminModuleProps> = ({
  currentUser,
  tenants,
  users,
  allIntegrations,
  requests,
  activities,
  theme,
  logCount,
  onToggleTheme,
  onToggleLogDrawer,
  onLogout,
  onOpenTenant,
  onToggleTenantStatus,
  onCreateTenant,
  onToggleTenantModule,
  onToggleTenantIntegration,
  onUpdateTenantBrand,
  onPreviewBrandSplash,
  onToggleUserActive,
  onUpdateUser,
  onToggleUserModule,
  onToggleUserIntegration,
  onCreateUser,
  onChangeOwnPassword,
  onResetUserPassword,
  onUpdateRequestStatus,
  onCreateRequest,
}) => {
  const [activeTab, setActiveTab] = useState<AgencyTab>('tenants');
  const [searchTerm, setSearchTerm] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState<TenantStatus | 'ALL'>('ALL');
  const [requestFilter, setRequestFilter] = useState<TenantRequestStatus | 'ALL'>('ALL');
  const [showNewReqForm, setShowNewReqForm] = useState(false);
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [showNewTenantForm, setShowNewTenantForm] = useState(false);
  const [configTenantId, setConfigTenantId] = useState<string | null>(null);

  const [newTenant, setNewTenant] = useState<{
    name: string;
    industry: string;
    plan: TenantPlan;
    currency: string;
    enabled_modules: ClientModuleId[];
    enabled_integrations: IntegrationProvider[];
  }>({
    name: '',
    industry: 'Comercio Electrónico',
    plan: 'Pro',
    currency: 'USD',
    enabled_modules: ['control-center', 'creatives', 'profitability', 'recommendations'],
    enabled_integrations: ['META_ADS_CAPI', 'SHOPIFY', 'STRIPE'],
  });

  const clientUsers = users.filter((u) => u.role !== 'AGENCY_ADMIN');
  const [selectedUserId, setSelectedUserId] = useState<string>(
    clientUsers[0]?.id ?? ''
  );

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role_label: 'Gerente Comercial',
    tenant_id: tenants[0]?.id ?? '',
  });
  const [showOwnPwdModal, setShowOwnPwdModal] = useState(false);
  const [ownCurrentPwd, setOwnCurrentPwd] = useState('');
  const [ownNewPwd, setOwnNewPwd] = useState('');
  const [ownPwdMsg, setOwnPwdMsg] = useState<string | null>(null);
  const [clientResetPwd, setClientResetPwd] = useState('');
  const [clientResetMsg, setClientResetMsg] = useState<string | null>(null);
  const [copiedLoginLinkId, setCopiedLoginLinkId] = useState<string | null>(null);
  const [autoColorNotice, setAutoColorNotice] = useState<{
    tenantId: string;
    text: string;
  } | null>(null);

  const handleCopyTenantLoginUrl = (tenant: Tenant) => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://enton.monniagency.com';
    const link = `${origin}/?empresa=${tenant.slug}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link).catch(() => undefined);
    }
    setCopiedLoginLinkId(tenant.id);
    setTimeout(() => setCopiedLoginLinkId(null), 1800);
  };

  const handleLogoFileUpload = (
    tenantId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        const processed = await processUploadedLogo(dataUrl);
        if (processed) {
          onUpdateTenantBrand(tenantId, {
            logo_url: processed.processedDataUrl,
            brand_primary: processed.primary,
            brand_secondary: processed.secondary,
          });
          setAutoColorNotice({
            tenantId,
            text: processed.backgroundRemoved
              ? 'Fondo recortado + colores detectados'
              : 'Colores detectados del logo',
          });
          setTimeout(() => setAutoColorNotice(null), 3500);
        } else {
          onUpdateTenantBrand(tenantId, { logo_url: dataUrl });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const [newReq, setNewReq] = useState<{
    tenant_id: string;
    type: TenantRequestType;
    title: string;
    details: string;
    priority: 'high' | 'medium' | 'low';
  }>({
    tenant_id: tenants[0]?.id ?? '',
    type: 'NEW_INTEGRATION',
    title: '',
    details: '',
    priority: 'high',
  });

  const selectedUser =
    clientUsers.find((u) => u.id === selectedUserId) ?? clientUsers[0] ?? null;

  // KPIs globales de plataforma
  const activeTenantsCount = tenants.filter((t) => t.status === 'active').length;
  const trialTenantsCount = tenants.filter((t) => t.status === 'trial').length;
  const connectedIntegrations = allIntegrations.filter(
    (i) => i.status === 'connected'
  ).length;
  const attentionIntegrations = allIntegrations.filter(
    (i) => i.status === 'attention'
  ).length;
  const totalGmv = tenants.reduce((sum, t) => sum + t.monthly_gmv, 0);
  const totalEvents24h = tenants.reduce((sum, t) => sum + t.events_24h, 0);
  const pendingRequestsCount = requests.filter(
    (r) => r.status === 'pending' || r.status === 'in_progress'
  ).length;

  const filteredTenants = tenants.filter((t) => {
    const matchesStatus =
      tenantStatusFilter === 'ALL' || t.status === tenantStatusFilter;
    const matchesQuery =
      !searchTerm.trim() ||
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.industry.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const filteredRequests = requests.filter(
    (r) => requestFilter === 'ALL' || r.status === requestFilter
  );

  const handleSubmitNewTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenant.name.trim()) return;
    onCreateTenant({
      ...newTenant,
      name: newTenant.name.trim(),
      industry: newTenant.industry.trim() || 'Comercio Electrónico',
      enabled_modules:
        newTenant.enabled_modules.length > 0
          ? newTenant.enabled_modules
          : ['control-center'],
    });
    setNewTenant({
      name: '',
      industry: 'Comercio Electrónico',
      plan: 'Pro',
      currency: 'USD',
      enabled_modules: ['control-center', 'creatives', 'profitability', 'recommendations'],
      enabled_integrations: ['META_ADS_CAPI', 'SHOPIFY', 'STRIPE'],
    });
    setShowNewTenantForm(false);
  };

  const handleSubmitNewUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name.trim() || !newUser.email.trim() || newUser.password.length < 8)
      return;
    onCreateUser({
      name: newUser.name.trim(),
      email: newUser.email.trim(),
      password: newUser.password,
      role_label: newUser.role_label.trim() || 'Usuario Comercial',
      tenant_id: newUser.tenant_id,
    });
    setNewUser({
      name: '',
      email: '',
      password: '',
      role_label: 'Gerente Comercial',
      tenant_id: tenants[0]?.id ?? '',
    });
    setShowNewUserForm(false);
  };

  const handleSubmitOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnPwdMsg(null);
    const err = await onChangeOwnPassword(ownCurrentPwd, ownNewPwd);
    if (err) {
      setOwnPwdMsg(err);
    } else {
      setOwnCurrentPwd('');
      setOwnNewPwd('');
      setOwnPwdMsg('Contraseña actualizada correctamente.');
      setTimeout(() => {
        setShowOwnPwdModal(false);
        setOwnPwdMsg(null);
      }, 1200);
    }
  };

  const handleSubmitClientReset = async (e: React.FormEvent, userId: string) => {
    e.preventDefault();
    if (clientResetPwd.length < 8) {
      setClientResetMsg('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    const err = await onResetUserPassword(userId, clientResetPwd);
    if (err) {
      setClientResetMsg(err);
    } else {
      setClientResetPwd('');
      setClientResetMsg('Nueva contraseña guardada.');
      setTimeout(() => setClientResetMsg(null), 2000);
    }
  };

  const handleSubmitNewRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReq.title.trim()) return;
    onCreateRequest({
      ...newReq,
      title: newReq.title.trim(),
      details: newReq.details.trim() || 'Registrada desde Vista de Agencia.',
      requested_by: currentUser.name,
    });
    setNewReq((prev) => ({ ...prev, title: '', details: '' }));
    setShowNewReqForm(false);
  };

  // Panel reutilizable de Marca, Logo, Módulos e Integraciones (para tarjetas móvil/tablet y tabla escritorio)
  const renderTenantConfigPanel = (tenant: Tenant, assignedUsersCount: number) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-100">
          Módulos e Integraciones Habilitados para {tenant.name}
        </p>
        <span className="text-[11px] text-slate-400">
          Se sincroniza automáticamente como vista predeterminada de sus{' '}
          <strong>{assignedUsersCount}</strong> usuarios asignados.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-[11px] font-medium text-slate-400">
            Módulos Generales de la Empresa:
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_CLIENT_MODULES.map((mod) => {
              const on = tenant.enabled_modules.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onToggleTenantModule(tenant.id, mod.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                    on
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-slate-100'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  {on ? (
                    <Eye className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  )}
                  {mod.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-medium text-slate-400">
            Integraciones Permitidas para la Empresa:
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_INTEGRATION_PROVIDERS.map((prov) => {
              const on = tenant.enabled_integrations.includes(prov.provider);
              return (
                <button
                  key={prov.provider}
                  type="button"
                  onClick={() =>
                    onToggleTenantIntegration(tenant.id, prov.provider)
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                    on
                      ? 'bg-indigo-500/15 border-indigo-500/40 text-slate-100'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  {on ? (
                    <Eye className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  )}
                  {prov.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Identidad visual, logo y dinamismo de inicio */}
      <div className="pt-4 border-t border-slate-800/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Palette className="h-4 w-4 text-indigo-400 shrink-0" />
            <p className="text-xs font-semibold text-slate-100">
              Logo y Dinamismo de Pantalla de Inicio
            </p>
            {autoColorNotice?.tenantId === tenant.id && (
              <StatusBadge label={autoColorNotice.text} variant="emerald" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onPreviewBrandSplash({
                  isDefaultEnton: false,
                  name: tenant.name,
                  initials: tenant.initials,
                  industry: tenant.industry,
                  logo_url: tenant.logo_url,
                  brand_primary: tenant.brand_primary,
                  brand_secondary: tenant.brand_secondary,
                  login_motion: tenant.login_motion,
                  tagline: tenant.tagline,
                })
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-medium hover:bg-emerald-500/25"
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              Probar carga
            </button>
            <button
              type="button"
              onClick={() => handleCopyTenantLoginUrl(tenant)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-md bg-indigo-500/15 border border-indigo-500/35 text-indigo-300 text-[11px] font-medium hover:bg-indigo-500/25"
            >
              <Copy className="h-3 w-3 shrink-0" />
              {copiedLoginLinkId === tenant.id
                ? 'Enlace copiado'
                : `Copiar enlace (?empresa=${tenant.slug})`}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Vista previa del emblema */}
          <div className="lg:col-span-3 flex items-center gap-3 rounded-xl bg-slate-900/90 border border-slate-800 p-3">
            <CompanyBrandEmblem
              size="sm"
              brand={{
                isDefaultEnton: false,
                name: tenant.name,
                initials: tenant.initials,
                industry: tenant.industry,
                logo_url: tenant.logo_url,
                brand_primary: tenant.brand_primary,
                brand_secondary: tenant.brand_secondary,
                login_motion: tenant.login_motion,
                tagline: tenant.tagline,
              }}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100 truncate">
                {tenant.name}
              </p>
              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-indigo-400 shrink-0" />
                <span className="truncate">
                  {LOGIN_MOTION_LABELS[tenant.login_motion].name}
                </span>
              </p>
            </div>
          </div>

          {/* Controles de logo, colores, dominio y dinamismo */}
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[11px] text-slate-400">
                Dinamismo de inicio
              </span>
              <select
                value={tenant.login_motion}
                onChange={(e) =>
                  onUpdateTenantBrand(tenant.id, {
                    login_motion: e.target.value as LoginMotionStyle,
                  })
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-2 sm:py-1.5 text-xs text-slate-100"
              >
                {(
                  Object.keys(LOGIN_MOTION_LABELS) as LoginMotionStyle[]
                ).map((m) => (
                  <option key={m} value={m}>
                    {LOGIN_MOTION_LABELS[m].name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 block">
                Colores de marca
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={tenant.brand_primary}
                  onChange={(e) =>
                    onUpdateTenantBrand(tenant.id, {
                      brand_primary: e.target.value,
                    })
                  }
                  title="Color primario"
                  className="h-9 sm:h-8 w-11 sm:w-10 rounded bg-transparent cursor-pointer border border-slate-700"
                />
                <input
                  type="color"
                  value={tenant.brand_secondary}
                  onChange={(e) =>
                    onUpdateTenantBrand(tenant.id, {
                      brand_secondary: e.target.value,
                    })
                  }
                  title="Color secundario"
                  className="h-9 sm:h-8 w-11 sm:w-10 rounded bg-transparent cursor-pointer border border-slate-700"
                />
              </div>
            </div>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-400">
                Dominio de correo
              </span>
              <input
                type="text"
                placeholder="ej. empresa.com"
                value={tenant.email_domain ?? ''}
                onChange={(e) =>
                  onUpdateTenantBrand(tenant.id, {
                    email_domain: e.target.value.trim() || null,
                  })
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-2 sm:py-1.5 text-xs text-slate-100"
              />
            </label>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 block">
                Logo de la empresa
              </span>
              <label className="inline-flex items-center justify-center gap-1.5 w-full px-2.5 py-2 sm:py-1.5 rounded-md bg-slate-900 border border-slate-700 hover:border-indigo-500/50 text-xs text-slate-200 cursor-pointer">
                <ImagePlus className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                {tenant.logo_url ? 'Cambiar logo' : 'Subir logo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleLogoFileUpload(tenant.id, e)}
                  className="hidden"
                />
              </label>
            </div>

            <label className="sm:col-span-2 lg:col-span-4 space-y-1">
              <span className="text-[11px] text-slate-400">
                Frase de bienvenida en el inicio
              </span>
              <input
                type="text"
                value={tenant.tagline}
                onChange={(e) =>
                  onUpdateTenantBrand(tenant.id, {
                    tagline: e.target.value,
                  })
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-2 sm:py-1.5 text-xs text-slate-100"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Barra superior independiente de la Vista de Agencia (mobile-first) */}
      <header className="sticky top-0 z-20 h-14 sm:h-16 px-3 sm:px-6 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-4">
        <EntonLogo
          size="sm"
          badge={<StatusBadge label="Agencia" variant="indigo" />}
          subtitle={`${currentUser.name} · Control global`}
        />

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLogDrawer}
            aria-label={`Actividad (${logCount})`}
            title="Registro de actividad"
            className="h-9 sm:h-8 flex items-center gap-1.5 px-2 sm:px-2.5 rounded-lg text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 hover:bg-indigo-500/20"
          >
            <Terminal className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Actividad</span>
            <span className="text-[11px] font-medium">({logCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowOwnPwdModal((v) => !v)}
            aria-label="Cambiar mi contraseña"
            title="Cambiar mi contraseña"
            className="h-9 sm:h-8 flex items-center gap-1.5 px-2.5 rounded-lg text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:border-indigo-500/40"
          >
            <KeyRound className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Mi clave</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="h-9 sm:h-8 flex items-center gap-1.5 px-2.5 sm:px-3 rounded-lg text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:border-rose-500/40 hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            }
            className="h-9 w-9 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 transition-transform active:scale-90 shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 p-3.5 sm:p-5 lg:p-6 pb-8 max-w-[1500px] w-full mx-auto space-y-4 sm:space-y-6 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-400 shrink-0" />
              <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
                Dashboard de Agencia (Super Admin)
              </h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Administra tus empresas clientes, asigna usuarios, decide qué módulos e integraciones ve cada uno y atiende peticiones.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setActiveTab('tenants')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'tenants'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              Empresas ({tenants.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'users'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              Usuarios ({clientUsers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'requests'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Inbox className="h-3.5 w-3.5 shrink-0" />
              Peticiones ({pendingRequestsCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'activity'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Activity className="h-3.5 w-3.5 shrink-0" />
              Actividad ({activities.length})
            </button>
          </div>
        </div>

        {/* KPIs Globales (2 cols móvil -> 4 cols desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <KpiCard
            label="Empresas Activas"
            value={`${activeTenantsCount} / ${tenants.length}`}
            sublabel={`${trialTenantsCount} en prueba · ${
              tenants.filter((t) => t.status === 'suspended').length
            } suspendida`}
            accent="indigo"
            icon={<Building2 className="h-4 w-4" />}
          />
          <KpiCard
            label="Integraciones Activas"
            value={`${connectedIntegrations}`}
            sublabel={
              attentionIntegrations > 0
                ? `${attentionIntegrations} requiere atención`
                : 'Todas saludables'
            }
            deltaLabel={attentionIntegrations > 0 ? 'Revisar' : 'OK'}
            deltaPositive={attentionIntegrations === 0}
            accent={attentionIntegrations > 0 ? 'amber' : 'emerald'}
            icon={<Plug className="h-4 w-4" />}
          />
          <KpiCard
            label="Ventas Procesadas (Mes)"
            value={formatCurrency(totalGmv)}
            sublabel={`${formatNumber(totalEvents24h)} eventos en últimas 24h`}
            accent="emerald"
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <KpiCard
            label="Peticiones Abiertas"
            value={`${pendingRequestsCount}`}
            sublabel="Nuevas integraciones y soporte"
            deltaLabel={pendingRequestsCount > 0 ? 'Por atender' : 'Al día'}
            deltaPositive={pendingRequestsCount === 0}
            accent={pendingRequestsCount > 0 ? 'rose' : 'default'}
            icon={<Inbox className="h-4 w-4" />}
          />
        </div>

        {/* TAB 1: EMPRESAS Y ACTIVOS */}
        {activeTab === 'tenants' && (
          <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 sm:py-1.5 w-full md:w-72">
                <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Buscar empresa o rubro..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent text-xs text-slate-100 focus:outline-none w-full"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 max-w-full">
                  {(['ALL', 'active', 'trial', 'suspended'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTenantStatusFilter(st)}
                      className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                        tenantStatusFilter === st
                          ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {st === 'ALL'
                        ? 'Todas'
                        : st === 'active'
                          ? 'Activas'
                          : st === 'trial'
                            ? 'En prueba'
                            : 'Suspendidas'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewTenantForm((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> Nueva empresa
                </button>
              </div>
            </div>

            {showNewTenantForm && (
              <form
                onSubmit={handleSubmitNewTenant}
                className="rounded-xl bg-slate-950/80 border border-indigo-500/40 p-4 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-100">
                    Crear Nueva Empresa y Definir sus Módulos Predeterminados
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewTenantForm(false)}
                    className="text-xs text-slate-400 hover:text-slate-200"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="text"
                    placeholder="Nombre de la empresa (ej. Aura Moda)"
                    value={newTenant.name}
                    onChange={(e) =>
                      setNewTenant({ ...newTenant, name: e.target.value })
                    }
                    className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Rubro (ej. Moda, Salud, Hogar)"
                    value={newTenant.industry}
                    onChange={(e) =>
                      setNewTenant({ ...newTenant, industry: e.target.value })
                    }
                    className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  />
                  <select
                    value={newTenant.plan}
                    onChange={(e) =>
                      setNewTenant({
                        ...newTenant,
                        plan: e.target.value as TenantPlan,
                      })
                    }
                    className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    <option value="Prueba">Plan Prueba</option>
                    <option value="Pro">Plan Pro</option>
                    <option value="Escala">Plan Escala</option>
                  </select>
                  <select
                    value={newTenant.currency}
                    onChange={(e) =>
                      setNewTenant({ ...newTenant, currency: e.target.value })
                    }
                    className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    <option value="USD">Moneda: USD</option>
                    <option value="PEN">Moneda: PEN (Soles)</option>
                    <option value="MXN">Moneda: MXN</option>
                    <option value="COP">Moneda: COP</option>
                    <option value="ARS">Moneda: ARS</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-medium text-slate-400">
                    Módulos habilitados por defecto para los usuarios asignados a esta empresa:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ALL_CLIENT_MODULES.map((mod) => {
                      const active = newTenant.enabled_modules.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() =>
                            setNewTenant((prev) => ({
                              ...prev,
                              enabled_modules: active
                                ? prev.enabled_modules.filter((m) => m !== mod.id)
                                : [...prev.enabled_modules, mod.id],
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-medium'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {mod.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Crear empresa
                  </button>
                </div>
              </form>
            )}

            {/* Vista móvil y tablet de empresas (< lg) */}
            <div className="space-y-3 lg:hidden">
              {filteredTenants.map((tenant) => {
                const tInts = allIntegrations.filter(
                  (i) => i.tenant_id === tenant.id
                );
                const tConnected = tInts.filter(
                  (i) => i.status === 'connected'
                ).length;
                const tAttention = tInts.filter(
                  (i) => i.status === 'attention'
                ).length;
                const assignedUsersCount = clientUsers.filter(
                  (u) => u.tenant_id === tenant.id
                ).length;
                const isConfiguring = configTenantId === tenant.id;

                return (
                  <div
                    key={tenant.id}
                    className="rounded-xl bg-slate-950/75 border border-slate-800 overflow-hidden"
                  >
                    <div className="p-3.5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="h-9 w-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden border border-slate-700"
                            style={{
                              background: tenant.logo_url
                                ? `linear-gradient(135deg, ${tenant.brand_primary}28, #0f172a)`
                                : `linear-gradient(135deg, ${tenant.brand_primary}, ${tenant.brand_secondary})`,
                            }}
                          >
                            {tenant.logo_url ? (
                              <img
                                src={tenant.logo_url}
                                alt={tenant.name}
                                className="h-full w-full object-contain p-0.5"
                              />
                            ) : (
                              tenant.initials
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-100 truncate">
                              {tenant.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {tenant.industry} · {tenant.currency}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                          <StatusBadge label={tenant.plan} variant="indigo" />
                          <StatusBadge
                            label={TENANT_STATUS_META[tenant.status].label}
                            variant={TENANT_STATUS_META[tenant.status].variant}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                          <p className="text-[10px] text-slate-400">Ventas Mes</p>
                          <p className="font-semibold text-emerald-400">
                            {formatCurrency(tenant.monthly_gmv)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                          <p className="text-[10px] text-slate-400">Eventos 24h</p>
                          <p className="font-medium text-slate-200">
                            {formatNumber(tenant.events_24h)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                          <p className="text-[10px] text-slate-400">Usuarios / Módulos</p>
                          <p className="font-medium text-slate-200">
                            {assignedUsersCount} usr · {tenant.enabled_modules.length}/6
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                          <p className="text-[10px] text-slate-400">Integraciones</p>
                          <p className="font-medium text-slate-200">
                            {tConnected}/{tInts.length || 0}
                            {tAttention > 0 && (
                              <span className="ml-1 text-[10px] text-amber-400">
                                ({tAttention}!)
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onOpenTenant(tenant.id)}
                          className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Ver panel
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfigTenantId(isConfiguring ? null : tenant.id)
                          }
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs border ${
                            isConfiguring
                              ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-indigo-500/40'
                          }`}
                        >
                          <Sliders className="h-3.5 w-3.5" /> Marca y Módulos
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleTenantStatus(tenant.id)}
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs border ${
                            tenant.status === 'suspended'
                              ? 'text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15'
                              : 'text-rose-400 border-rose-500/30 hover:bg-rose-500/15'
                          }`}
                        >
                          {tenant.status === 'suspended' ? (
                            <>
                              <PlayCircle className="h-3.5 w-3.5" /> Activar
                            </>
                          ) : (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" /> Pausar
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {isConfiguring && (
                      <div className="border-t border-slate-800 bg-slate-900/50 p-3.5">
                        {renderTenantConfigPanel(tenant, assignedUsersCount)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Vista escritorio de empresas (lg+) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-3">Empresa</th>
                    <th className="py-2.5 px-2">Plan</th>
                    <th className="py-2.5 px-2">Estado</th>
                    <th className="py-2.5 px-2 text-right">Usuarios</th>
                    <th className="py-2.5 px-2 text-right">Módulos</th>
                    <th className="py-2.5 px-2 text-right">Integraciones</th>
                    <th className="py-2.5 px-2 text-right">Eventos (24h)</th>
                    <th className="py-2.5 px-2 text-right">Ventas Mes</th>
                    <th className="py-2.5 pl-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredTenants.map((tenant) => {
                    const tInts = allIntegrations.filter(
                      (i) => i.tenant_id === tenant.id
                    );
                    const tConnected = tInts.filter(
                      (i) => i.status === 'connected'
                    ).length;
                    const tAttention = tInts.filter(
                      (i) => i.status === 'attention'
                    ).length;
                    const assignedUsersCount = clientUsers.filter(
                      (u) => u.tenant_id === tenant.id
                    ).length;
                    const isConfiguring = configTenantId === tenant.id;

                    return (
                      <React.Fragment key={tenant.id}>
                        <tr className="hover:bg-slate-800/30">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="h-8 w-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden border border-slate-700"
                                style={{
                                  background: tenant.logo_url
                                    ? `linear-gradient(135deg, ${tenant.brand_primary}28, #0f172a)`
                                    : `linear-gradient(135deg, ${tenant.brand_primary}, ${tenant.brand_secondary})`,
                                }}
                              >
                                {tenant.logo_url ? (
                                  <img
                                    src={tenant.logo_url}
                                    alt={tenant.name}
                                    className="h-full w-full object-contain p-0.5"
                                  />
                                ) : (
                                  tenant.initials
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-slate-100">
                                  {tenant.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {tenant.industry} · {tenant.currency} · alta{' '}
                                  {tenant.created_at}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2">
                            <StatusBadge label={tenant.plan} variant="indigo" />
                          </td>
                          <td className="py-3 px-2">
                            <StatusBadge
                              label={TENANT_STATUS_META[tenant.status].label}
                              variant={TENANT_STATUS_META[tenant.status].variant}
                            />
                          </td>
                          <td className="py-3 px-2 text-right text-slate-200">
                            {assignedUsersCount}
                          </td>
                          <td className="py-3 px-2 text-right">
                            <StatusBadge
                              label={`${tenant.enabled_modules.length}/6`}
                              variant="emerald"
                            />
                          </td>
                          <td className="py-3 px-2 text-right">
                            <span className="text-slate-200 font-medium">
                              {tConnected}/{tInts.length || 0}
                            </span>
                            {tAttention > 0 && (
                              <span className="ml-1.5 text-[10px] text-amber-400">
                                ({tAttention} alerta)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right text-slate-300">
                            {formatNumber(tenant.events_24h)}
                          </td>
                          <td className="py-3 px-2 text-right font-semibold text-emerald-400">
                            {formatCurrency(tenant.monthly_gmv)}
                          </td>
                          <td className="py-3 pl-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfigTenantId(
                                    isConfiguring ? null : tenant.id
                                  )
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border ${
                                  isConfiguring
                                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-indigo-500/40'
                                }`}
                              >
                                <Sliders className="h-3 w-3" /> Marca y Módulos
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenTenant(tenant.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium"
                              >
                                <ExternalLink className="h-3 w-3" /> Ver panel
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleTenantStatus(tenant.id)}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border ${
                                  tenant.status === 'suspended'
                                    ? 'text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15'
                                    : 'text-rose-400 border-rose-500/30 hover:bg-rose-500/15'
                                }`}
                              >
                                {tenant.status === 'suspended' ? (
                                  <>
                                    <PlayCircle className="h-3 w-3" /> Activar
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="h-3 w-3" /> Pausar
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isConfiguring && (
                          <tr className="bg-slate-950/75">
                            <td colSpan={9} className="p-4">
                              {renderTenantConfigPanel(tenant, assignedUsersCount)}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: USUARIOS Y PERMISOS (OCULTAR/MOSTRAR MÓDULOS E INTEGRACIONES) */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Selecciona un usuario cliente para <strong>ocultar o mostrar</strong> sus módulos generales y sus integraciones permitidas. Al iniciar sesión con ese usuario, solo verá lo que esté encendido.
              </p>
              <button
                type="button"
                onClick={() => setShowNewUserForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
              >
                <UserPlus className="h-3.5 w-3.5" /> Nuevo usuario cliente
              </button>
            </div>

            {showNewUserForm && (
              <form
                onSubmit={handleSubmitNewUser}
                className="rounded-xl bg-slate-900/90 border border-indigo-500/40 p-4 grid grid-cols-1 md:grid-cols-6 gap-3"
              >
                <input
                  type="text"
                  placeholder="Nombre completo"
                  value={newUser.name}
                  onChange={(e) =>
                    setNewUser({ ...newUser, name: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  required
                />
                <input
                  type="email"
                  placeholder="correo@empresa.com"
                  value={newUser.email}
                  onChange={(e) =>
                    setNewUser({ ...newUser, email: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  required
                />
                <input
                  type="password"
                  placeholder="Contraseña (mín. 8)"
                  minLength={8}
                  value={newUser.password}
                  onChange={(e) =>
                    setNewUser({ ...newUser, password: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  required
                />
                <input
                  type="text"
                  placeholder="Cargo (ej. Gerente)"
                  value={newUser.role_label}
                  onChange={(e) =>
                    setNewUser({ ...newUser, role_label: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                />
                <select
                  value={newUser.tenant_id}
                  onChange={(e) =>
                    setNewUser({ ...newUser, tenant_id: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      Asignar a: {t.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-md px-3 py-1.5 text-xs font-medium"
                >
                  Crear y asignar
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Lista de usuarios */}
              <div className="lg:col-span-5 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1 pb-1">
                  Usuarios Asignados a Empresas
                </h2>
                {clientUsers.map((u) => {
                  const tenant = tenants.find((t) => t.id === u.tenant_id);
                  const isSelected = selectedUser?.id === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setSelectedUserId(u.id)}
                      className={`w-full text-left rounded-xl border p-3 transition-colors flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-indigo-500/15 border-indigo-500/40'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {u.name}
                          </span>
                          <StatusBadge
                            label={u.active ? 'Activo' : 'Desactivado'}
                            variant={u.active ? 'emerald' : 'rose'}
                          />
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {u.email}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Empresa: <strong>{tenant?.name ?? 'Sin asignar'}</strong> ·{' '}
                          {u.allowed_modules.length}/6 módulos ·{' '}
                          {u.allowed_integrations.length}/7 integraciones
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Panel de visibilidad granular */}
              <div className="lg:col-span-7 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-5 min-w-0">
                {selectedUser ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 border-b border-slate-800">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-100">
                            Permisos y Empresa de {selectedUser.name}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {selectedUser.email} · {selectedUser.role_label}
                          </p>
                        </div>

                        {/* Edición directa de empresa asignada y cargo */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <label className="space-y-1 text-[11px]">
                            <span className="text-slate-400 font-medium">
                              Empresa asignada
                            </span>
                            <select
                              aria-label="Empresa asignada al usuario"
                              value={selectedUser.tenant_id ?? ''}
                              onChange={(e) =>
                                onUpdateUser(selectedUser.id, {
                                  tenant_id: e.target.value,
                                })
                              }
                              className="w-full bg-slate-950 border border-indigo-500/40 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none"
                            >
                              {tenants.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name} ({t.industry})
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="space-y-1 text-[11px]">
                            <span className="text-slate-400 font-medium">
                              Cargo / Rol visible
                            </span>
                            <input
                              type="text"
                              value={selectedUser.role_label}
                              onChange={(e) =>
                                onUpdateUser(selectedUser.id, {
                                  role_label: e.target.value,
                                })
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                            />
                          </label>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleUserActive(selectedUser.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border shrink-0 ${
                          selectedUser.active
                            ? 'text-rose-400 border-rose-500/30 hover:bg-rose-500/15'
                            : 'text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15'
                        }`}
                      >
                        {selectedUser.active
                          ? 'Desactivar acceso'
                          : 'Reactivar acceso'}
                      </button>
                    </div>

                    {/* Módulos generales */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-semibold text-slate-200">
                        1. Módulos Generales Visibles
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ALL_CLIENT_MODULES.map((mod) => {
                          const enabled = selectedUser.allowed_modules.includes(
                            mod.id
                          );
                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() =>
                                onToggleUserModule(selectedUser.id, mod.id)
                              }
                              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs transition-colors ${
                                enabled
                                  ? 'bg-emerald-500/15 border-emerald-500/35 text-slate-100'
                                  : 'bg-slate-950/60 border-slate-800 text-slate-500'
                              }`}
                            >
                              <span className="font-medium">{mod.label}</span>
                              <span className="inline-flex items-center gap-1 text-[11px]">
                                {enabled ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5 text-emerald-400" />
                                    Visible
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                                    Oculto
                                  </>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Integraciones permitidas */}
                    <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                      <h4 className="text-xs font-semibold text-slate-200">
                        2. Integraciones Habilitadas para este Usuario
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ALL_INTEGRATION_PROVIDERS.map((prov) => {
                          const enabled =
                            selectedUser.allowed_integrations.includes(
                              prov.provider
                            );
                          return (
                            <button
                              key={prov.provider}
                              type="button"
                              onClick={() =>
                                onToggleUserIntegration(
                                  selectedUser.id,
                                  prov.provider
                                )
                              }
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-colors ${
                                enabled
                                  ? 'bg-indigo-500/15 border-indigo-500/35 text-slate-100'
                                  : 'bg-slate-950/60 border-slate-800 text-slate-500'
                              }`}
                            >
                              <span>{prov.label}</span>
                              <span className="inline-flex items-center gap-1 text-[11px]">
                                {enabled ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5 text-indigo-400" />
                                    Activa
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                                    Oculta
                                  </>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {/* Restablecer contraseña del usuario cliente */}
                    <form
                      onSubmit={(e) => handleSubmitClientReset(e, selectedUser.id)}
                      className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <KeyRound className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <input
                          type="password"
                          minLength={8}
                          placeholder="Asignar nueva contraseña (mín. 8 caracteres)"
                          value={clientResetPwd}
                          onChange={(e) => setClientResetPwd(e.target.value)}
                          className="flex-1 min-w-0 w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 sm:py-1.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-3 py-2 sm:py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-100 font-medium border border-slate-700"
                      >
                        Actualizar clave
                      </button>
                      {clientResetMsg && (
                        <span className="text-[11px] text-emerald-400 w-full">
                          {clientResetMsg}
                        </span>
                      )}
                    </form>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">
                    Selecciona un usuario para gestionar sus permisos.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PETICIONES DE CLIENTES */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 max-w-full">
                {(['ALL', 'pending', 'in_progress', 'resolved', 'rejected'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setRequestFilter(st)}
                      className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                        requestFilter === st
                          ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {st === 'ALL'
                        ? 'Todas'
                        : st === 'pending'
                          ? 'Pendientes'
                          : st === 'in_progress'
                            ? 'En progreso'
                            : st === 'resolved'
                              ? 'Resueltas'
                              : 'Rechazadas'}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowNewReqForm((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shrink-0"
              >
                <Plus className="h-3.5 w-3.5" /> Registrar petición
              </button>
            </div>

            {showNewReqForm && (
              <form
                onSubmit={handleSubmitNewRequest}
                className="rounded-xl bg-slate-900/90 border border-indigo-500/40 p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
              >
                <select
                  value={newReq.tenant_id}
                  onChange={(e) =>
                    setNewReq({ ...newReq, tenant_id: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newReq.type}
                  onChange={(e) =>
                    setNewReq({
                      ...newReq,
                      type: e.target.value as TenantRequestType,
                    })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                >
                  <option value="NEW_INTEGRATION">Nueva integración</option>
                  <option value="SUPPORT">Soporte técnico</option>
                  <option value="PLAN_UPGRADE">Ampliación de plan</option>
                </select>
                <input
                  type="text"
                  placeholder="Título (ej. Conectar VTEX o Hotmart)"
                  value={newReq.title}
                  onChange={(e) => setNewReq({ ...newReq, title: e.target.value })}
                  className="md:col-span-2 bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  required
                />
                <input
                  type="text"
                  placeholder="Detalle breve de lo que necesita el cliente..."
                  value={newReq.details}
                  onChange={(e) => setNewReq({ ...newReq, details: e.target.value })}
                  className="md:col-span-3 bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-md px-3 py-1.5 text-xs font-medium"
                >
                  Guardar petición
                </button>
              </form>
            )}

            <div className="space-y-3">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 flex flex-wrap items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={REQUEST_TYPE_LABEL[req.type]}
                        variant={
                          req.type === 'NEW_INTEGRATION'
                            ? 'indigo'
                            : req.type === 'PLAN_UPGRADE'
                              ? 'emerald'
                              : 'amber'
                        }
                      />
                      <StatusBadge label={req.tenant_name} variant="slate" />
                      <StatusBadge
                        label={
                          req.status === 'pending'
                            ? 'Pendiente'
                            : req.status === 'in_progress'
                              ? 'En progreso'
                              : req.status === 'resolved'
                                ? 'Resuelta'
                                : 'Rechazada'
                        }
                        variant={
                          req.status === 'resolved'
                            ? 'emerald'
                            : req.status === 'in_progress'
                              ? 'sky'
                              : req.status === 'pending'
                                ? 'amber'
                                : 'rose'
                        }
                      />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      {req.title}
                    </h3>
                    <p className="text-xs text-slate-400">{req.details}</p>
                    <p className="text-[11px] text-slate-500">
                      Solicitado por <strong>{req.requested_by}</strong> · {req.created_at}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => onUpdateRequestStatus(req.id, 'in_progress')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-sky-600/20 border border-sky-500/30 text-sky-300 text-xs font-medium hover:bg-sky-600/30"
                      >
                        <Clock className="h-3.5 w-3.5" /> Tomar
                      </button>
                    )}
                    {req.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => onUpdateRequestStatus(req.id, 'resolved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolver
                      </button>
                    )}
                    {req.status !== 'rejected' && req.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => onUpdateRequestStatus(req.id, 'rejected')}
                        className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                      >
                        Rechazar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ACTIVIDAD GLOBAL */}
        {activeTab === 'activity' && (
          <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Auditoría y Actividad Reciente en Toda la Plataforma
            </h2>
            <div className="divide-y divide-slate-800/60">
              {activities.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 min-w-0">
                    <StatusBadge
                      label={ACTIVITY_BADGE[item.category].label}
                      variant={ACTIVITY_BADGE[item.category].variant}
                    />
                    <span className="font-semibold text-slate-200">
                      {item.tenant_name}:
                    </span>
                    <span className="text-slate-300">{item.message}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {item.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modal cambiar contraseña propia del Admin */}
      {showOwnPwdModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitOwnPassword}
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">
                Cambiar mi contraseña
              </h3>
              <button
                type="button"
                onClick={() => setShowOwnPwdModal(false)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Cerrar
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="password"
                placeholder="Contraseña actual"
                value={ownCurrentPwd}
                onChange={(e) => setOwnCurrentPwd(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100"
                required
              />
              <input
                type="password"
                minLength={8}
                placeholder="Nueva contraseña (mín. 8 caracteres)"
                value={ownNewPwd}
                onChange={(e) => setOwnNewPwd(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100"
                required
              />
            </div>
            {ownPwdMsg && (
              <p className="text-xs text-indigo-300">{ownPwdMsg}</p>
            )}
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg py-2 text-xs font-semibold"
            >
              Guardar nueva contraseña
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
