import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { AppUser, Tenant } from '../../types/domain';
import { EntonLogo } from '../common/EntonLogo';
import { StatusBadge } from '../common/StatusBadge';
import {
  ActiveLoginBrand,
  CompanyBrandEmblem,
  DEFAULT_ENTON_BRAND,
  DynamicBrandBackdrop,
  LOGIN_MOTION_LABELS,
} from './DynamicBrandBackdrop';

const REMEMBERED_ACCOUNTS_KEY = 'enton-growth-remembered-accounts';

interface RememberedAccount {
  email: string;
  name: string;
  role_label: string;
  tenant_name: string | null;
  tenant_slug: string | null;
  is_agency: boolean;
  accentColor: string;
  initials: string;
}

function loadRememberedAccounts(): RememberedAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMEMBERED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RememberedAccount[]) : [];
  } catch {
    return [];
  }
}

function saveRememberedAccounts(list: RememberedAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignorar errores de cuota de localStorage
  }
}

function tenantToActiveBrand(t: Tenant): ActiveLoginBrand {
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
}

interface LoginScreenProps {
  tenants: Tenant[];
  theme: 'dark' | 'light';
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onLogin: (
    email: string,
    password: string
  ) => Promise<{ user?: AppUser; error?: string }>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  tenants,
  theme,
  onToggleTheme,
  onLogin,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberAccount, setRememberAccount] = useState(true);
  const [rememberedAccounts, setRememberedAccounts] = useState<
    RememberedAccount[]
  >(() => loadRememberedAccounts());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remoteUrlBrand, setRemoteUrlBrand] = useState<ActiveLoginBrand | null>(
    null
  );
  const passwordInputRef = useRef<HTMLInputElement>(null);

  // Leer ?empresa=<slug> de la URL (enlace personalizado de cada cliente)
  const urlEmpresaSlug = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('empresa')?.trim().toLowerCase() || null;
  }, []);

  useEffect(() => {
    if (!urlEmpresaSlug) return;
    let cancelled = false;
    apiClient
      .getTenantBrand(urlEmpresaSlug)
      .then(({ brand }) => {
        if (cancelled || !brand) return;
        const initials = brand.name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() ?? '')
          .join('');
        setRemoteUrlBrand({
          isDefaultEnton: false,
          name: brand.name,
          initials: initials || 'EM',
          industry: brand.industry,
          logo_url: brand.logo_url,
          brand_primary: brand.brand_primary,
          brand_secondary: brand.brand_secondary,
          login_motion: brand.login_motion,
          tagline: brand.tagline,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [urlEmpresaSlug]);

  // Determinar la marca y dinamismo activos en vivo:
  // 1) Dominio del correo escrito (ej. @lumiaskincare.com -> muta en vivo!)
  // 2) Parámetro ?empresa=<slug> en la URL (remoto o local)
  // 3) Marca oficial EntonGrowth por defecto
  const activeBrand: ActiveLoginBrand = useMemo(() => {
    const typedDomain = email.includes('@')
      ? email.split('@')[1]?.trim().toLowerCase()
      : '';

    if (typedDomain) {
      const byDomain = tenants.find(
        (t) => t.email_domain && t.email_domain.toLowerCase() === typedDomain
      );
      if (byDomain) return tenantToActiveBrand(byDomain);
    }

    if (urlEmpresaSlug) {
      const localMatch = tenants.find(
        (t) => t.slug.toLowerCase() === urlEmpresaSlug
      );
      if (localMatch) return tenantToActiveBrand(localMatch);
      if (remoteUrlBrand) return remoteUrlBrand;
    }

    return DEFAULT_ENTON_BRAND;
  }, [email, tenants, urlEmpresaSlug, remoteUrlBrand]);

  const persistAccountIfRequested = (user: AppUser) => {
    if (!rememberAccount) return;
    const tenant = tenants.find((t) => t.id === user.tenant_id);
    const isAgency = user.role === 'AGENCY_ADMIN';
    const entry: RememberedAccount = {
      email: user.email,
      name: user.name,
      role_label: user.role_label,
      tenant_name: isAgency ? 'Vista de Agencia' : tenant?.name ?? 'Empresa',
      tenant_slug: tenant?.slug ?? null,
      is_agency: isAgency,
      accentColor: isAgency
        ? 'bg-indigo-600'
        : tenant?.accentColor ?? 'bg-slate-700',
      initials: tenant?.initials ?? user.name.slice(0, 2).toUpperCase(),
    };
    const next = [
      entry,
      ...rememberedAccounts.filter(
        (a) => a.email.toLowerCase() !== user.email.toLowerCase()
      ),
    ].slice(0, 5);
    setRememberedAccounts(next);
    saveRememberedAccounts(next);
  };

  const handleRemoveRemembered = (targetEmail: string) => {
    const next = rememberedAccounts.filter(
      (a) => a.email.toLowerCase() !== targetEmail.toLowerCase()
    );
    setRememberedAccounts(next);
    saveRememberedAccounts(next);
  };

  const handleSelectRemembered = (acc: RememberedAccount) => {
    setEmail(acc.email);
    setPassword('');
    setError(null);
    passwordInputRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await onLogin(email.trim(), password);
      if (result.error) {
        setError(result.error);
      } else if (result.user) {
        persistAccountIfRequested(result.user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const hasRemembered = rememberedAccounts.length > 0;

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 flex flex-col overflow-hidden">
      {/* Fondo dinámico reactivo a la empresa */}
      <DynamicBrandBackdrop brand={activeBrand} />

      {/* Barra superior minimalista */}
      <div className="relative z-10 h-14 sm:h-16 px-3.5 sm:px-6 flex items-center justify-between gap-2 border-b border-slate-800/70 bg-slate-950/60 backdrop-blur-md">
        <EntonLogo subtitle="Plataforma Multi-Empresa" size="sm" />

        <div className="flex items-center gap-2 shrink-0">
          {!activeBrand.isDefaultEnton && (
            <span
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border bg-slate-900/80 max-w-[240px] truncate"
              style={{
                borderColor: `${activeBrand.brand_primary}55`,
                color: activeBrand.brand_primary,
              }}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {activeBrand.name} · {LOGIN_MOTION_LABELS[activeBrand.login_motion].name}
              </span>
            </span>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            }
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-900/90 border border-slate-800 hover:border-indigo-500/50 text-slate-300 transition-transform active:scale-90 shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
          </button>
        </div>
      </div>

      {/* Contenido centrado */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 pb-8">
        <div
          className={`w-full ${
            hasRemembered
              ? 'max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch'
              : 'max-w-md'
          }`}
        >
          {/* Tarjeta principal con emblema dinámico de la empresa */}
          <div
            className={`${
              hasRemembered ? 'lg:col-span-6' : ''
            } rounded-2xl bg-slate-900/85 backdrop-blur-xl border p-5 sm:p-7 flex flex-col justify-between gap-5 sm:gap-6 shadow-2xl transition-colors duration-500`}
            style={{ borderColor: `${activeBrand.brand_primary}35` }}
          >
            {/* Cabecera animada con el logo de la empresa */}
            <div className="flex flex-col items-center text-center gap-3 pt-1">
              <CompanyBrandEmblem brand={activeBrand} size="lg" />
              <div className="space-y-1">
                <h1 className="text-lg sm:text-xl font-semibold text-slate-100 tracking-tight">
                  {activeBrand.isDefaultEnton
                    ? 'Iniciar Sesión'
                    : `Bienvenido a ${activeBrand.name}`}
                </h1>
                <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                  {activeBrand.tagline}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-xs font-medium text-slate-300"
                >
                  Correo electrónico
                </label>
                <div className="flex items-center gap-2.5 bg-slate-950/90 border border-slate-800 focus-within:border-indigo-500 rounded-lg px-3 py-3 sm:py-2.5">
                  <Mail className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@empresa.com"
                    autoComplete="email"
                    className="bg-transparent text-sm sm:text-xs text-slate-100 w-full focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-medium text-slate-300"
                >
                  Contraseña
                </label>
                <div className="flex items-center gap-2.5 bg-slate-950/90 border border-slate-800 focus-within:border-indigo-500 rounded-lg px-3 py-3 sm:py-2.5">
                  <Lock className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    ref={passwordInputRef}
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                    autoComplete="current-password"
                    className="bg-transparent text-sm sm:text-xs text-slate-100 w-full focus:outline-none"
                    required
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 py-0.5 text-xs text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberAccount}
                  onChange={(e) => setRememberAccount(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                />
                Recordar esta cuenta en este navegador
              </label>

              {error && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 disabled:opacity-60 text-white rounded-lg py-3 sm:py-2.5 text-sm sm:text-xs font-semibold transition-all shadow-md hover:brightness-110 active:scale-[0.99]"
                style={{
                  background: `linear-gradient(135deg, ${activeBrand.brand_primary}, ${activeBrand.brand_secondary})`,
                }}
              >
                {submitting ? 'Verificando...' : 'Ingresar'}{' '}
                <ArrowRight className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </button>
            </form>

            <p className="text-[11px] text-slate-500 text-center">
              {activeBrand.isDefaultEnton
                ? 'Acceso privado cifrado · EntonGrowth by Monni Agency'
                : `${activeBrand.name} · Impulsado por EntonGrowth`}
            </p>
          </div>

          {/* Solo se muestra si el propio usuario guardó cuentas en ESTE navegador */}
          {hasRemembered && (
            <div className="lg:col-span-6 rounded-2xl bg-slate-900/85 backdrop-blur-xl border border-slate-800 p-5 sm:p-7 space-y-4 shadow-2xl">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Cuentas guardadas en este navegador
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Toca tu cuenta para activar su identidad visual y escribir tu contraseña.
                </p>
              </div>

              <div className="space-y-2.5">
                {rememberedAccounts.map((acc) => (
                  <div
                    key={acc.email}
                    className="rounded-xl border border-slate-800 bg-slate-950/75 hover:border-indigo-500/40 transition-colors p-3 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectRemembered(acc)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0"
                    >
                      <div
                        className={`h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${acc.accentColor}`}
                      >
                        {acc.is_agency ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : (
                          acc.initials
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {acc.name}
                          </span>
                          {acc.tenant_name && (
                            <StatusBadge
                              label={acc.tenant_name}
                              variant={acc.is_agency ? 'indigo' : 'emerald'}
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {acc.email} · {acc.role_label}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveRemembered(acc.email)}
                      title="Quitar de este navegador"
                      aria-label={`Quitar ${acc.email}`}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
