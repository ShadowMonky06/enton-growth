import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Filter,
  Megaphone,
  Menu,
  Moon,
  Package,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Terminal,
} from 'lucide-react';
import {
  ChannelType,
  DateRangePreset,
  GlobalFilters,
  Product,
  Tenant,
} from '../../types/domain';

interface TopFilterBarProps {
  filters: GlobalFilters;
  onChangeFilters: (next: GlobalFilters) => void;
  onResetFilters: () => void;
  products: Product[];
  campaigns: { id: string; name: string }[];
  onToggleLogDrawer: () => void;
  logCount: number;
  theme: 'dark' | 'light';
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  apiMode: 'live' | 'demo';
  activeTenant: Tenant;
  onOpenMobileMenu: () => void;
}

const DATE_OPTIONS: { value: DateRangePreset; label: string; shortLabel: string }[] = [
  { value: 'today', label: 'Hoy', shortLabel: 'Hoy' },
  { value: '7d', label: 'Últimos 7 días', shortLabel: '7d' },
  { value: '30d', label: 'Últimos 30 días', shortLabel: '30d' },
  { value: 'mtd', label: 'Este mes', shortLabel: 'Mes' },
  { value: 'custom', label: 'Fechas', shortLabel: 'Fechas' },
];

const CHANNEL_OPTIONS: { value: ChannelType; label: string }[] = [
  { value: 'ALL', label: 'Todos los canales' },
  { value: 'META', label: 'Facebook / Instagram' },
  { value: 'GOOGLE', label: 'Google' },
  { value: 'TIKTOK', label: 'TikTok' },
  { value: 'WEB', label: 'Tienda Web (Directo)' },
];

export const TopFilterBar: React.FC<TopFilterBarProps> = ({
  filters,
  onChangeFilters,
  onResetFilters,
  products,
  campaigns,
  onToggleLogDrawer,
  logCount,
  theme,
  onToggleTheme,
  apiMode,
  activeTenant,
  onOpenMobileMenu,
}) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (filters.channel !== 'ALL' ? 1 : 0) +
    (filters.productId !== 'ALL' ? 1 : 0) +
    (filters.campaignId !== 'ALL' ? 1 : 0) +
    (filters.dateRange !== '30d' ? 1 : 0);

  const hasActiveFilter = activeFilterCount > 0;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md">
      {/* Cabecera compacta móvil y tablet (< lg) */}
      <div className="flex lg:hidden items-center justify-between gap-2 px-3 sm:px-5 h-14 border-b border-slate-800/60 md:border-b-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú de navegación"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-200 hover:border-indigo-500/50 shrink-0"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <div
              className="h-7 w-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 overflow-hidden border border-slate-700"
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
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100 truncate leading-tight">
                {activeTenant.name}
              </p>
              <p className="text-[10px] text-slate-400 truncate leading-tight">
                EntonGrowth
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Botón desplegable de filtros solo en móvil (< md) */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className={`md:hidden inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
              mobileFiltersOpen || hasActiveFilter
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40'
                : 'bg-slate-900 text-slate-300 border-slate-800'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[16px] h-4 px-1 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-3 w-3 transition-transform ${
                mobileFiltersOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <span
            title={
              apiMode === 'live'
                ? 'Conectado en vivo al Worker Cloudflare + D1'
                : 'Worker local apagado: operando en modo demostración'
            }
            className={`inline-flex items-center gap-1.5 h-9 px-2 sm:px-2.5 rounded-lg text-[11px] font-medium border ${
              apiMode === 'live'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                apiMode === 'live' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="hidden sm:inline">
              {apiMode === 'live' ? 'API en vivo' : 'Modo Demo'}
            </span>
          </span>

          <button
            type="button"
            onClick={onToggleLogDrawer}
            aria-label={`Ver actividad (${logCount})`}
            title="Ver registro de cambios realizados en esta sesión"
            className="h-9 px-2 sm:px-2.5 inline-flex items-center gap-1 rounded-lg text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 hover:bg-indigo-500/20"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span className="text-[11px] font-medium">{logCount}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            }
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 transition-transform duration-300 active:scale-90"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
          </button>
        </div>
      </div>

      {/* Barra de filtros: colapsable en móvil (< md), siempre visible en tablet/escritorio (md+) */}
      <div
        className={`${
          mobileFiltersOpen ? 'block' : 'hidden'
        } md:block px-3 sm:px-5 lg:px-6 py-3`}
      >
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-2.5 sm:gap-3">
          {/* Rango de fechas */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 min-w-0">
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1 overflow-x-auto no-scrollbar max-w-full">
              <Calendar className="h-3.5 w-3.5 text-slate-400 ml-1.5 shrink-0" />
              {DATE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onChangeFilters({ ...filters, dateRange: opt.value })
                  }
                  className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filters.dateRange === opt.value
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="sm:hidden">{opt.shortLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              ))}
            </div>

            {filters.dateRange === 'custom' && (
              <div className="grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={filters.customStart ?? '2026-11-25'}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, customStart: e.target.value })
                  }
                  className="bg-slate-900 border border-slate-800 rounded-md px-2 py-1.5 sm:py-1 text-slate-200 text-xs w-full sm:w-auto"
                />
                <span className="text-slate-500 text-center">→</span>
                <input
                  type="date"
                  value={filters.customEnd ?? '2026-12-18'}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, customEnd: e.target.value })
                  }
                  className="bg-slate-900 border border-slate-800 rounded-md px-2 py-1.5 sm:py-1 text-slate-200 text-xs w-full sm:w-auto"
                />
              </div>
            )}
          </div>

          {/* Canal, Producto, Campaña + Acciones de escritorio */}
          <div className="grid grid-cols-1 sm:grid-cols-3 md:flex md:flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 md:py-1.5 min-w-0">
              <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Canal"
                value={filters.channel}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    channel: e.target.value as ChannelType,
                  })
                }
                className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer w-full md:w-auto truncate"
              >
                {CHANNEL_OPTIONS.map((ch) => (
                  <option key={ch.value} value={ch.value} className="bg-slate-900">
                    {ch.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 md:py-1.5 min-w-0">
              <Package className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Producto"
                value={filters.productId}
                onChange={(e) =>
                  onChangeFilters({ ...filters, productId: e.target.value })
                }
                className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer w-full md:max-w-[170px] truncate"
              >
                <option value="ALL" className="bg-slate-900">
                  Todos los productos
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 md:py-1.5 min-w-0">
              <Megaphone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Campaña"
                value={filters.campaignId}
                onChange={(e) =>
                  onChangeFilters({ ...filters, campaignId: e.target.value })
                }
                className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer w-full md:max-w-[180px] truncate"
              >
                <option value="ALL" className="bg-slate-900">
                  Todas las campañas
                </option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                title="Restablecer filtros"
                className="sm:col-span-3 md:col-span-1 flex items-center justify-center gap-1 px-2.5 py-2 md:py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-100 bg-slate-900 border border-slate-800 hover:border-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar
              </button>
            )}

            {/* Controles globales visibles solo en escritorio (lg+, en móvil/tablet están en la barra superior compacta) */}
            <span
              title={
                apiMode === 'live'
                  ? 'Conectado en vivo al Worker Cloudflare + D1'
                  : 'Worker local apagado: operando en modo demostración'
              }
              className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                apiMode === 'live'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiMode === 'live' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {apiMode === 'live' ? 'API en vivo' : 'Modo Demo'}
            </span>

            <button
              type="button"
              onClick={onToggleLogDrawer}
              title="Ver registro de cambios realizados en esta sesión"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 hover:bg-indigo-500/20"
            >
              <Terminal className="h-3.5 w-3.5" />
              Actividad ({logCount})
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              title={
                theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-400 transition-transform duration-300 active:scale-90"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400 transition-transform duration-500 rotate-0 hover:rotate-45" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500 transition-transform duration-500 rotate-0 hover:-rotate-12" />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
