import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Check,
  ChevronsUpDown,
  DollarSign,
  Layers,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { AppUser, ClientModuleId, ModuleId, Tenant } from '../../types/domain';
import { EntonLogo } from '../common/EntonLogo';

interface SidebarProps {
  currentUser: AppUser;
  activeModule: ModuleId;
  allowedModules: ClientModuleId[];
  onSelectModule: (module: ModuleId) => void;
  pendingRecommendationsCount: number;
  criticalAlertsCount: number;
  tenants: Tenant[];
  activeTenant: Tenant;
  onSelectTenant: (tenantId: string) => void;
  onReturnToAgency?: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const NAV_ITEMS: {
  id: ClientModuleId;
  shortNum: string;
  label: string;
  mobileLabel: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'control-center',
    shortNum: '1',
    label: 'Resumen y Metas',
    mobileLabel: 'Resumen',
    subtitle: 'Objetivos del mes',
    icon: Target,
  },
  {
    id: 'acquisition-capi',
    shortNum: '2',
    label: 'Visitas y Medición',
    mobileLabel: 'Medición',
    subtitle: 'Embudo y página web',
    icon: Activity,
  },
  {
    id: 'creatives',
    shortNum: '3',
    label: 'Anuncios y Videos',
    mobileLabel: 'Anuncios',
    subtitle: 'Resultados y notas',
    icon: Layers,
  },
  {
    id: 'profitability',
    shortNum: '4',
    label: 'Ganancias por Producto',
    mobileLabel: 'Ganancias',
    subtitle: 'Costos y recompra',
    icon: DollarSign,
  },
  {
    id: 'recommendations',
    shortNum: '5',
    label: 'Acciones Sugeridas',
    mobileLabel: 'Acciones',
    subtitle: 'Qué mejorar hoy',
    icon: Sparkles,
  },
  {
    id: 'settings-rules',
    shortNum: '6',
    label: 'Configuración',
    mobileLabel: 'Config',
    subtitle: 'Comisiones y metas',
    icon: Settings,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeModule,
  allowedModules,
  onSelectModule,
  pendingRecommendationsCount,
  criticalAlertsCount,
  tenants,
  activeTenant,
  onSelectTenant,
  onReturnToAgency,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const [tenantMenuOpen, setTenantMenuOpen] = useState(false);
  const isAgency = currentUser.role === 'AGENCY_ADMIN';

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    allowedModules.includes(item.id)
  );

  // Cerrar el drawer móvil con tecla Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen, onCloseMobile]);

  const handleNavClick = (id: ClientModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Backdrop oscuro para móvil y tablet (< lg) */}
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${
          mobileOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        aria-label="Navegación principal"
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-slate-800/80 bg-slate-950/95 backdrop-blur-xl flex flex-col transform transition-transform duration-300 ease-out lg:static lg:z-auto lg:w-64 lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="h-14 sm:h-16 px-4 sm:px-5 flex items-center justify-between gap-2 border-b border-slate-800/80 shrink-0">
          <EntonLogo subtitle="Ventas y Publicidad" />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Botón volver a Vista de Agencia (solo visible para AGENCY_ADMIN) */}
        {isAgency && onReturnToAgency && (
          <div className="px-3 pt-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onReturnToAgency();
              }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 lg:py-2 rounded-lg text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a Vista de Agencia
            </button>
          </div>
        )}

        {/* Tarjeta de empresa (con selector solo para Agencia; fija para Cliente) */}
        <div className="px-3 pt-3 pb-2 border-b border-slate-800/80 relative shrink-0">
          {isAgency ? (
            <>
              <button
                type="button"
                onClick={() => setTenantMenuOpen((o) => !o)}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-colors text-left"
              >
                <div
                  className="h-8 w-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden border border-slate-700"
                  style={{
                    background: activeTenant.logo_url
                      ? `linear-gradient(135deg, ${activeTenant.brand_primary}28, #0f172a)`
                      : `linear-gradient(135deg, ${activeTenant.brand_primary}, ${activeTenant.brand_secondary})`,
                  }}
                >
                  {activeTenant.logo_url ? (
                    <img
                      src={activeTenant.logo_url}
                      alt={activeTenant.name}
                      className="h-full w-full object-contain p-0.5"
                    />
                  ) : (
                    activeTenant.initials
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-100 truncate">
                    {activeTenant.name}
                  </p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                    {tenants.length} negocios · Cambiar
                  </p>
                </div>
                <ChevronsUpDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>

              {tenantMenuOpen && (
                <div className="absolute left-3 right-3 top-[62px] z-30 rounded-xl bg-slate-900 border border-slate-800 shadow-xl p-1.5 space-y-1 max-h-60 overflow-y-auto">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Cambiar de Negocio
                  </p>
                  {tenants.map((t) => {
                    const selected = t.id === activeTenant.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onSelectTenant(t.id);
                          setTenantMenuOpen(false);
                          onCloseMobile();
                        }}
                        className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left transition-colors ${
                          selected
                            ? 'bg-indigo-500/15 text-indigo-300'
                            : 'hover:bg-slate-800/60 text-slate-300'
                        }`}
                      >
                        <div
                          className={`h-6 w-6 rounded-full ${t.accentColor} text-white text-[10px] font-bold flex items-center justify-center shrink-0`}
                        >
                          {t.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">
                            {t.name}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {t.industry}
                          </p>
                        </div>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-slate-900 border border-slate-800">
              <div
                className="h-8 w-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden border border-slate-700"
                style={{
                  background: activeTenant.logo_url
                    ? `linear-gradient(135deg, ${activeTenant.brand_primary}28, #0f172a)`
                    : `linear-gradient(135deg, ${activeTenant.brand_primary}, ${activeTenant.brand_secondary})`,
                }}
              >
                {activeTenant.logo_url ? (
                  <img
                    src={activeTenant.logo_url}
                    alt={activeTenant.name}
                    className="h-full w-full object-contain p-0.5"
                  />
                ) : (
                  activeTenant.initials
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-100 truncate">
                  {activeTenant.name}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {activeTenant.industry}
                </p>
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Secciones ({visibleNavItems.length})
          </p>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-3 lg:py-2.5 rounded-lg text-left transition-colors ${
                  isActive
                    ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-indigo-400' : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium truncate">
                      {item.label}
                    </span>
                    {item.id === 'recommendations' &&
                      pendingRecommendationsCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          {pendingRecommendationsCount}
                        </span>
                      )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    Paso {item.shortNum} · {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Pie: usuario actual + cerrar sesión */}
        <div className="p-3 border-t border-slate-800/80 space-y-2 pb-safe lg:pb-3 shrink-0">
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100 truncate">
                  {currentUser.name}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {currentUser.role_label} · {criticalAlertsCount} alertas
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="h-9 w-9 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

interface MobileBottomNavProps {
  activeModule: ModuleId;
  allowedModules: ClientModuleId[];
  pendingRecommendationsCount: number;
  onSelectModule: (module: ModuleId) => void;
  onOpenMenu: () => void;
}

/**
 * Barra de navegación inferior fija mobile-first (< lg):
 * muestra accesos rápidos táctiles a los 4 módulos principales + botón Menú para el resto.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeModule,
  allowedModules,
  pendingRecommendationsCount,
  onSelectModule,
  onOpenMenu,
}) => {
  const visibleItems = NAV_ITEMS.filter((item) =>
    allowedModules.includes(item.id)
  );
  const quickItems = visibleItems.slice(0, 4);
  const hasHiddenActive = visibleItems
    .slice(4)
    .some((item) => item.id === activeModule);
  const recsHiddenInMenu =
    visibleItems.slice(4).some((item) => item.id === 'recommendations') &&
    pendingRecommendationsCount > 0;

  return (
    <nav
      aria-label="Acceso rápido móvil"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-800/80 bg-slate-950/95 backdrop-blur-lg pb-safe"
    >
      <div
        className="grid items-stretch max-w-xl mx-auto px-1 pt-1"
        style={{
          gridTemplateColumns: `repeat(${quickItems.length + 1}, minmax(0, 1fr))`,
        }}
      >
        {quickItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const showRecBadge =
            item.id === 'recommendations' && pendingRecommendationsCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg transition-colors min-w-0 ${
                isActive
                  ? 'text-indigo-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {showRecBadge && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {pendingRecommendationsCount}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium truncate max-w-full">
                {item.mobileLabel}
              </span>
              {isActive && (
                <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-indigo-400" />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg transition-colors min-w-0 ${
            hasHiddenActive
              ? 'text-indigo-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <span className="relative">
            <Menu className="h-5 w-5" />
            {recsHiddenInMenu && (
              <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                {pendingRecommendationsCount}
              </span>
            )}
          </span>
          <span className="text-[10px] font-medium truncate max-w-full">
            Más
          </span>
          {hasHiddenActive && (
            <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-indigo-400" />
          )}
        </button>
      </div>
    </nav>
  );
};
