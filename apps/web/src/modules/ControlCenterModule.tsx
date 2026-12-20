import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '../components/common/KpiCard';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  formatChannelLabel,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRoas,
} from '../lib/formatters';
import {
  DailyTrendPoint,
  GoalTarget,
  ModuleId,
  RecommendationItem,
} from '../types/domain';

interface ControlCenterModuleProps {
  totalRevenue: number;
  totalSpend: number;
  totalNetProfit: number;
  totalOrders: number;
  avgEmq: number;
  goal: GoalTarget;
  trendData: DailyTrendPoint[];
  topAlerts: RecommendationItem[];
  onNavigate: (module: ModuleId) => void;
}

export const ControlCenterModule: React.FC<ControlCenterModuleProps> = ({
  totalRevenue,
  totalSpend,
  totalNetProfit,
  totalOrders,
  avgEmq,
  goal,
  trendData,
  topAlerts,
  onNavigate,
}) => {
  const blendedRoas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
  const avgCpa = totalOrders > 0 ? totalSpend / totalOrders : 0;
  const netMarginPct = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;

  // Proyección de cierre mensual asumiendo día 18 de 31 (ritmo actual)
  const dayOfMonth = 18;
  const daysInMonth = 31;
  const projectedRevenue = (totalRevenue / dayOfMonth) * daysInMonth;
  const projectedProfit = (totalNetProfit / dayOfMonth) * daysInMonth;
  const projectedPct =
    goal.revenue_target > 0 ? (projectedRevenue / goal.revenue_target) * 100 : 0;

  const progressBars = [
    {
      label: 'Ventas vs. Meta del mes',
      current: formatCurrency(totalRevenue),
      target: formatCurrency(goal.revenue_target),
      pct: Math.min((totalRevenue / Math.max(goal.revenue_target, 1)) * 100, 120),
      healthy: totalRevenue / Math.max(goal.revenue_target, 1) >= 0.55,
    },
    {
      label: 'Ganancia Neta vs. Meta',
      current: formatCurrency(totalNetProfit),
      target: formatCurrency(goal.net_profit_target),
      pct: Math.min(
        (Math.max(totalNetProfit, 0) / Math.max(goal.net_profit_target, 1)) * 100,
        120
      ),
      healthy: totalNetProfit / Math.max(goal.net_profit_target, 1) >= 0.55,
    },
    {
      label: 'Retorno por Publicidad vs. Objetivo',
      current: formatRoas(blendedRoas),
      target: formatRoas(goal.roas_target),
      pct: Math.min((blendedRoas / Math.max(goal.roas_target, 0.1)) * 100, 120),
      healthy: blendedRoas >= goal.roas_target,
    },
    {
      label: 'Calidad de Medición vs. Mínimo',
      current: `${avgEmq.toFixed(1)} / 10`,
      target: `${goal.min_emq_target.toFixed(1)} / 10`,
      pct: Math.min((avgEmq / 10) * 100, 100),
      healthy: avgEmq >= goal.min_emq_target,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
            Resumen y Metas del Mes
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Cómo van tus ventas y ganancias frente a tus objetivos ({goal.period_label}), proyección de cierre y las 3 prioridades del día.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs shrink-0">
          <StatusBadge
            label={`Cierre estimado: ${formatCurrency(projectedRevenue)} (${formatPercent(projectedPct, 0)})`}
            variant={projectedPct >= 95 ? 'emerald' : 'amber'}
          />
        </div>
      </div>

      {/* KPIs de cabecera (mobile-first: 2 cols móvil -> 3 cols tablet -> 6 cols desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-4">
        <KpiCard
          label="Ventas Totales"
          value={formatCurrency(totalRevenue)}
          sublabel={`${formatNumber(totalOrders)} pedidos`}
          deltaLabel="+12.4%"
          deltaPositive
          accent="indigo"
          icon={<DollarSign className="h-4 w-4" />}
        />
        <KpiCard
          label="Inversión en Publicidad"
          value={formatCurrency(totalSpend)}
          sublabel={`Costo por venta: ${formatCurrency(avgCpa, 2)}`}
          deltaLabel={avgCpa <= goal.max_cpa_target ? 'En meta' : 'Alto'}
          deltaPositive={avgCpa <= goal.max_cpa_target}
          icon={<Wallet className="h-4 w-4" />}
        />
        <KpiCard
          label="Ganancia Neta Real"
          value={formatCurrency(totalNetProfit)}
          sublabel={`Margen: ${formatPercent(netMarginPct)}`}
          deltaLabel={totalNetProfit >= 0 ? 'Rentable' : 'Pérdida'}
          deltaPositive={totalNetProfit >= 0}
          accent={totalNetProfit >= 0 ? 'emerald' : 'rose'}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          label="Retorno por Publicidad"
          value={formatRoas(blendedRoas)}
          sublabel={`Meta: ${formatRoas(goal.roas_target)} por cada $1`}
          deltaLabel={blendedRoas >= goal.roas_target ? 'Cumple' : 'Por mejorar'}
          deltaPositive={blendedRoas >= goal.roas_target}
        />
        <KpiCard
          label="Calidad de Medición"
          value={`${avgEmq.toFixed(1)}/10`}
          sublabel={`Mínimo ideal: ${goal.min_emq_target.toFixed(1)}`}
          deltaLabel={avgEmq >= goal.min_emq_target ? 'Confiable' : 'Revisar'}
          deltaPositive={avgEmq >= goal.min_emq_target}
          accent={avgEmq >= goal.min_emq_target ? 'default' : 'amber'}
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiCard
          label="Ganancia Estimada Mes"
          value={formatCurrency(projectedProfit)}
          sublabel={`Meta mes: ${formatCurrency(goal.net_profit_target)}`}
          deltaLabel={`Día ${dayOfMonth}/${daysInMonth}`}
          deltaPositive={projectedProfit >= goal.net_profit_target}
        />
      </div>

      {/* Avance de metas + Tendencia */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-5 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Avance vs. Metas ({goal.period_label})
            </h2>
            <button
              onClick={() => onNavigate('settings-rules')}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              Editar metas →
            </button>
          </div>
          <div className="space-y-4">
            {progressBars.map((bar) => (
              <div key={bar.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">{bar.label}</span>
                  <span className="text-slate-400">
                    <strong className="text-slate-100">{bar.current}</strong> / {bar.target}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      bar.healthy ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(bar.pct, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Ritmo Diario: Ventas vs. Ganancia Neta
              </h2>
              <p className="text-[11px] text-slate-500">
                Meta diaria de ventas: {formatCurrency(goal.revenue_target / 30)}
              </p>
            </div>
          </div>
          <div className="h-52 sm:h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} width={50} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    color: 'var(--chart-tooltip-text)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Ventas"
                  stroke="var(--chart-primary)"
                  fill="url(#revGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="net_profit"
                  name="Ganancia Neta"
                  stroke="var(--chart-secondary)"
                  fill="url(#profitGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top 3 alertas críticas */}
      <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-100">
              3 Prioridades Urgentes para Hoy
            </h2>
          </div>
          <button
            onClick={() => onNavigate('recommendations')}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 self-start sm:self-auto"
          >
            Ver todas las acciones sugeridas <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          {topAlerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-lg bg-slate-950/70 border border-slate-800 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge
                    label={`Prioridad ${alert.priority_tier}`}
                    variant={
                      alert.priority_tier === 1
                        ? 'rose'
                        : alert.priority_tier === 2
                          ? 'amber'
                          : 'indigo'
                    }
                  />
                  <span className="text-[11px] text-slate-500">
                    {formatChannelLabel(alert.channel)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-100 leading-snug">
                  {alert.title}
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {alert.summary}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 truncate">{alert.entity_ref}</span>
                <button
                  onClick={() => onNavigate('recommendations')}
                  className="text-indigo-400 hover:text-indigo-300 font-medium shrink-0"
                >
                  Revisar →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
