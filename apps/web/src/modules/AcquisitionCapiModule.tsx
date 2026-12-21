import React from 'react';
import { Activity, CheckCircle2, Gauge, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
} from '../lib/formatters';
import {
  AlertThresholds,
  CapiEventName,
  CapiEventSample,
  CapiFunnelMetric,
  WebPageMetricDaily,
} from '../types/domain';

interface AcquisitionCapiModuleProps {
  capiMetrics: CapiFunnelMetric[];
  capiSamples: CapiEventSample[];
  webPages: WebPageMetricDaily[];
  thresholds: AlertThresholds;
}

const EVENT_LABELS: Record<CapiEventName, string> = {
  ViewContent: 'Vieron producto',
  AddToCart: 'Agregaron al carrito',
  InitiateCheckout: 'Iniciaron pago',
  Purchase: 'Compraron',
};

const SOURCE_LABELS: Record<CapiEventSample['source'], string> = {
  PIXEL_AND_CAPI: 'Navegador + Servidor',
  CAPI_ONLY: 'Solo Servidor',
  PIXEL_ONLY: 'Solo Navegador',
};

export const AcquisitionCapiModule: React.FC<AcquisitionCapiModuleProps> = ({
  capiMetrics,
  capiSamples,
  webPages,
  thresholds,
}) => {
  // Agrupar por etapa del embudo
  const EVENT_ORDER: CapiEventName[] = [
    'ViewContent',
    'AddToCart',
    'InitiateCheckout',
    'Purchase',
  ];
  const funnelByEvent = EVENT_ORDER.map((ev) => {
    const rows = capiMetrics.filter((m) => m.event_name === ev);
    const pixel = rows.reduce((s, r) => s + r.pixel_events, 0);
    const capi = rows.reduce((s, r) => s + r.capi_events, 0);
    const dedup = rows.reduce((s, r) => s + r.deduplicated_events, 0);
    const avgEmq =
      rows.length > 0 ? rows.reduce((s, r) => s + r.emq_score, 0) / rows.length : 0;
    const avgDedupRate =
      rows.length > 0
        ? rows.reduce((s, r) => s + r.dedup_rate_pct, 0) / rows.length
        : 0;
    return {
      event_name: EVENT_LABELS[ev],
      pixel,
      capi,
      dedup,
      avgEmq,
      avgDedupRate,
    };
  });

  const viewContentTotal = funnelByEvent[0]?.dedup ?? 0;
  const purchaseTotal = funnelByEvent[3]?.dedup ?? 0;
  const overallCvr =
    viewContentTotal > 0 ? (purchaseTotal / viewContentTotal) * 100 : 0;
  const globalEmq =
    funnelByEvent.reduce((s, e) => s + e.avgEmq, 0) / Math.max(funnelByEvent.length, 1);
  const globalDedup =
    funnelByEvent.reduce((s, e) => s + e.avgDedupRate, 0) /
    Math.max(funnelByEvent.length, 1);
  const avgMobileBounce = (() => {
    const mob = webPages.filter((w) => w.device === 'Mobile');
    return mob.length > 0
      ? mob.reduce((s, w) => s + w.bounce_rate_pct, 0) / mob.length
      : 0;
  })();

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
          Visitas, Embudo de Compra y Calidad de Medición
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Revisa cuántas personas avanzan hasta comprar, qué tan bien se registran tus ventas (sin conteo doble) y si tu página carga rápido en celular.
        </p>
      </div>

      {/* KPIs CAPI & UX (mobile-first: 2 cols móvil -> 4 cols desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <KpiCard
          label="Calidad de Medición (0–10)"
          value={globalEmq.toFixed(2)}
          sublabel={`Mínimo recomendado: ${thresholds.min_emq_score.toFixed(1)}`}
          deltaLabel={globalEmq >= thresholds.min_emq_score ? 'Óptima' : 'Revisar'}
          deltaPositive={globalEmq >= thresholds.min_emq_score}
          accent={globalEmq >= thresholds.min_emq_score ? 'emerald' : 'rose'}
          icon={<Activity className="h-4 w-4" />}
        />
        <KpiCard
          label="Precisión Sin Duplicados"
          value={formatPercent(globalDedup)}
          sublabel="Coincidencia Navegador ↔ Servidor"
          deltaLabel={globalDedup >= 90 ? 'Saludable' : 'Mejorar'}
          deltaPositive={globalDedup >= 90}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Porcentaje de Compra"
          value={formatPercent(overallCvr, 2)}
          sublabel={`${formatNumber(purchaseTotal)} compras confirmadas`}
          accent="indigo"
        />
        <KpiCard
          label="Salidas Rápidas en Celular"
          value={formatPercent(avgMobileBounce)}
          sublabel={`Límite ideal: ${formatPercent(thresholds.max_mobile_bounce_pct)}`}
          deltaLabel={
            avgMobileBounce <= thresholds.max_mobile_bounce_pct
              ? 'Bajo control'
              : 'Alto'
          }
          deltaPositive={avgMobileBounce <= thresholds.max_mobile_bounce_pct}
          accent={
            avgMobileBounce <= thresholds.max_mobile_bounce_pct ? 'default' : 'amber'
          }
          icon={<Gauge className="h-4 w-4" />}
        />
      </div>

      {/* Comparativa Pixel vs CAPI + Embudo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-7 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-1">
            Registros del Navegador vs. Servidor (Sin Duplicados)
          </h2>
          <p className="text-[11px] text-slate-500 mb-4">
            Compara lo que mide el navegador del cliente frente a la medición directa de tu servidor para no perder ventas por bloqueadores.
          </p>
          <div className="h-56 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelByEvent} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="event_name" stroke="#64748b" fontSize={10} interval={0} />
                <YAxis
                  stroke="#64748b"
                  fontSize={10}
                  width={44}
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    color: 'var(--chart-tooltip-text)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => formatNumber(v)}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="pixel" name="Navegador" fill="var(--chart-neutral)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="capi" name="Servidor" fill="var(--chart-primary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="dedup" name="Total Único" fill="var(--chart-secondary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100">
            Recorrido del Cliente Paso a Paso
          </h2>
          <div className="space-y-2.5 sm:space-y-3">
            {funnelByEvent.map((step, idx) => {
              const prev = idx > 0 ? funnelByEvent[idx - 1].dedup : step.dedup;
              const stepRate = prev > 0 ? (step.dedup / prev) * 100 : 100;
              return (
                <div
                  key={step.event_name}
                  className="rounded-lg bg-slate-950/70 border border-slate-800 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-xs font-semibold text-slate-100">
                        {idx + 1}. {step.event_name}
                      </span>
                      <StatusBadge
                        label={`Calidad ${step.avgEmq.toFixed(1)}`}
                        variant={
                          step.avgEmq >= thresholds.min_emq_score ? 'emerald' : 'rose'
                        }
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Sin duplicados: {formatPercent(step.avgDedupRate)} · Nav. {formatNumber(step.pixel)} vs. Serv. {formatNumber(step.capi)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-slate-100">
                      {formatNumber(step.dedup)}
                    </p>
                    {idx > 0 && (
                      <p className="text-[11px] text-indigo-300">
                        Avanzó: {formatPercent(stepRate)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rebote por landing: Tarjetas en móvil (< md) y Tabla en tablet/desktop (md+) */}
      <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Velocidad y Salidas Rápidas por Página de Venta
            </h2>
            <p className="text-[11px] text-slate-500">
              Si una página supera {thresholds.max_mobile_bounce_pct}% de salidas rápidas en celular o tarda más de 3 segundos en abrir, se marca para optimizar.
            </p>
          </div>
        </div>

        {/* Vista móvil de tarjetas */}
        <div className="space-y-3 md:hidden">
          {webPages.map((row) => {
            const highBounce =
              row.device === 'Mobile' &&
              row.bounce_rate_pct > thresholds.max_mobile_bounce_pct;
            const slowLcp = row.avg_lcp_sec > 3.0;
            return (
              <div
                key={row.id}
                className="rounded-lg bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-medium text-slate-100 break-all">
                      {row.landing_path}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <StatusBadge label={formatChannelLabel(row.channel)} variant="slate" />
                      <span className="text-[11px] text-slate-400">
                        {row.device === 'Mobile' ? 'Celular' : 'Computadora'}
                      </span>
                    </div>
                  </div>
                  {highBounce || slowLcp ? (
                    <StatusBadge label="Revisar página" variant="rose" />
                  ) : (
                    <StatusBadge label="Óptima" variant="emerald" />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                    <p className="text-[10px] text-slate-400">Visitas</p>
                    <p className="font-semibold text-slate-100">{formatNumber(row.sessions)}</p>
                  </div>
                  <div className="rounded-md bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                    <p className="text-[10px] text-slate-400">Salidas Rápidas</p>
                    <p className={`font-semibold ${highBounce ? 'text-rose-400' : 'text-slate-100'}`}>
                      {formatPercent(row.bounce_rate_pct)}
                    </p>
                  </div>
                  <div className="rounded-md bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                    <p className="text-[10px] text-slate-400">Tiempo de Carga</p>
                    <p className={`font-semibold ${slowLcp ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {row.avg_lcp_sec.toFixed(1)}s
                    </p>
                  </div>
                  <div className="rounded-md bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                    <p className="text-[10px] text-slate-400">Pasaron a Pago</p>
                    <p className="font-semibold text-slate-100">{formatPercent(row.checkout_rate_pct)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Vista tablet / escritorio de tabla */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2.5 pr-4">Página de Venta</th>
                <th className="py-2.5 px-3">Canal</th>
                <th className="py-2.5 px-3">Dispositivo</th>
                <th className="py-2.5 px-3 text-right">Visitas</th>
                <th className="py-2.5 px-3 text-right">Salidas Rápidas</th>
                <th className="py-2.5 px-3 text-right">Tiempo de Carga</th>
                <th className="py-2.5 px-3 text-right">Pasaron a Pago</th>
                <th className="py-2.5 pl-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {webPages.map((row) => {
                const highBounce =
                  row.device === 'Mobile' &&
                  row.bounce_rate_pct > thresholds.max_mobile_bounce_pct;
                const slowLcp = row.avg_lcp_sec > 3.0;
                return (
                  <tr key={row.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 pr-4 font-mono text-slate-200">
                      {row.landing_path}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge label={formatChannelLabel(row.channel)} variant="slate" />
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {row.device === 'Mobile' ? 'Celular' : 'Computadora'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {formatNumber(row.sessions)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-semibold ${
                        highBounce ? 'text-rose-400' : 'text-slate-200'
                      }`}
                    >
                      {formatPercent(row.bounce_rate_pct)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-semibold ${
                        slowLcp ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {row.avg_lcp_sec.toFixed(1)}s
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {formatPercent(row.checkout_rate_pct)}
                    </td>
                    <td className="py-2.5 pl-3">
                      {highBounce || slowLcp ? (
                        <StatusBadge label="Revisar página" variant="rose" />
                      ) : (
                        <StatusBadge label="Óptima" variant="emerald" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Últimos eventos: Tarjetas en móvil (< md) y Tabla en tablet/desktop (md+) */}
      <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <ShieldAlert className="h-4 w-4 text-indigo-400 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-100">
            Últimos Eventos Recibidos (Verificación Sin Conteo Doble)
          </h2>
        </div>

        {/* Vista móvil de tarjetas */}
        <div className="space-y-2.5 md:hidden">
          {capiSamples.map((ev) => (
            <div
              key={ev.event_id}
              className="rounded-lg bg-slate-950/70 border border-slate-800 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  {EVENT_LABELS[ev.event_name]}
                </span>
                <span className="text-xs font-semibold text-emerald-400">
                  {formatCurrency(ev.value)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge
                  label={SOURCE_LABELS[ev.source]}
                  variant={
                    ev.source === 'PIXEL_AND_CAPI'
                      ? 'emerald'
                      : ev.source === 'CAPI_ONLY'
                        ? 'sky'
                        : 'amber'
                  }
                />
                <StatusBadge label={formatChannelLabel(ev.channel)} variant="slate" />
                <StatusBadge
                  label={`Calidad ${ev.emq_score.toFixed(1)}`}
                  variant={ev.emq_score >= thresholds.min_emq_score ? 'emerald' : 'rose'}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 pt-1 border-t border-slate-800/80">
                <span className="font-mono text-indigo-300 truncate">{ev.event_id}</span>
                <span className="shrink-0">{ev.event_time}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Vista tablet / escritorio de tabla */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2 pr-3">Folio Único</th>
                <th className="py-2 px-3">Acción del Cliente</th>
                <th className="py-2 px-3">Canal</th>
                <th className="py-2 px-3">Cómo se midió</th>
                <th className="py-2 px-3 text-right">Calidad</th>
                <th className="py-2 px-3 text-right">Monto</th>
                <th className="py-2 pl-3">Fecha y Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {capiSamples.map((ev) => (
                <tr key={ev.event_id} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-3 font-mono text-indigo-300">{ev.event_id}</td>
                  <td className="py-2 px-3 text-slate-200">{EVENT_LABELS[ev.event_name]}</td>
                  <td className="py-2 px-3 text-slate-300">{formatChannelLabel(ev.channel)}</td>
                  <td className="py-2 px-3">
                    <StatusBadge
                      label={SOURCE_LABELS[ev.source]}
                      variant={
                        ev.source === 'PIXEL_AND_CAPI'
                          ? 'emerald'
                          : ev.source === 'CAPI_ONLY'
                            ? 'sky'
                            : 'amber'
                      }
                    />
                  </td>
                  <td className="py-2 px-3 text-right text-slate-200">
                    {ev.emq_score.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-200">
                    {formatCurrency(ev.value)}
                  </td>
                  <td className="py-2 pl-3 text-slate-500">{ev.event_time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
