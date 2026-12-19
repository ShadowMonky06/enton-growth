import React from 'react';
import {
  Calendar,
  Filter,
  Megaphone,
  Moon,
  Package,
  RotateCcw,
  Sun,
  Terminal,
} from 'lucide-react';
import {
  ChannelType,
  DateRangePreset,
  GlobalFilters,
  Product,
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
}

const DATE_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: '7d', label: 'Últimos 7 días' },
  { value: '30d', label: 'Últimos 30 días' },
  { value: 'mtd', label: 'Este mes' },
  { value: 'custom', label: 'Fechas' },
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
}) => {
  const hasActiveFilter =
    filters.channel !== 'ALL' ||
    filters.productId !== 'ALL' ||
    filters.campaignId !== 'ALL' ||
    filters.dateRange !== '30d';

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur px-6 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Rango de fechas */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg p-1">
            <Calendar className="h-3.5 w-3.5 text-slate-400 ml-1.5" />
            {DATE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() =>
                  onChangeFilters({ ...filters, dateRange: opt.value })
                }
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filters.dateRange === opt.value
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {filters.dateRange === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={filters.customStart ?? '2026-11-25'}
                onChange={(e) =>
                  onChangeFilters({ ...filters, customStart: e.target.value })
                }
                className="bg-slate-900 border border-slate-800 rounded-md px-2 py-1 text-slate-200 text-xs"
              />
              <span className="text-slate-500">→</span>
              <input
                type="date"
                value={filters.customEnd ?? '2026-12-18'}
                onChange={(e) =>
                  onChangeFilters({ ...filters, customEnd: e.target.value })
                }
                className="bg-slate-900 border border-slate-800 rounded-md px-2 py-1 text-slate-200 text-xs"
              />
            </div>
          )}
        </div>

        {/* Canal, Producto, Campaña y Logs */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Canal"
              value={filters.channel}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  channel: e.target.value as ChannelType,
                })
              }
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              {CHANNEL_OPTIONS.map((ch) => (
                <option key={ch.value} value={ch.value} className="bg-slate-900">
                  {ch.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
            <Package className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Producto"
              value={filters.productId}
              onChange={(e) =>
                onChangeFilters({ ...filters, productId: e.target.value })
              }
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer max-w-[170px]"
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

          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
            <Megaphone className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Campaña"
              value={filters.campaignId}
              onChange={(e) =>
                onChangeFilters({ ...filters, campaignId: e.target.value })
              }
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer max-w-[180px]"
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
              onClick={onResetFilters}
              title="Restablecer filtros"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-100 bg-slate-900 border border-slate-800 hover:border-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar
            </button>
          )}

          <span
            title={
              apiMode === 'live'
                ? 'Conectado en vivo al Worker Cloudflare + D1'
                : 'Worker local apagado: operando en modo demostración'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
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
            onClick={onToggleLogDrawer}
            title="Ver registro de cambios realizados en esta sesión"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 hover:bg-indigo-500/20"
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
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-400 transition-transform duration-300 active:scale-90"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400 transition-transform duration-500 rotate-0 hover:rotate-45" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500 transition-transform duration-500 rotate-0 hover:-rotate-12" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
