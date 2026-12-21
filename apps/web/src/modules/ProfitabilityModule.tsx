import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Lock, TrendingUp } from 'lucide-react';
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
import { StatusBadge } from '../components/common/StatusBadge';
import {
  computeUnitEconomics,
  formatChannelLabel,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRoas,
} from '../lib/formatters';
import { CustomerLtaCohort, OrderItemSnapshotRow } from '../types/domain';

interface ProfitabilityModuleProps {
  snapshotRows: OrderItemSnapshotRow[];
  ltaCohorts: CustomerLtaCohort[];
}

interface SkuAggregate {
  product_id: string;
  sku: string;
  product_name: string;
  units: number;
  revenue: number;
  netProfit: number;
  weightedSalePrice: number;
  weightedUnitCost: number;
  weightedShipping: number;
  weightedCommission: number;
  weightedCpa: number;
  rows: OrderItemSnapshotRow[];
}

export const ProfitabilityModule: React.FC<ProfitabilityModuleProps> = ({
  snapshotRows,
  ltaCohorts,
}) => {
  const [expandedSku, setExpandedSku] = useState<string | null>(
    snapshotRows[0]?.product_id ?? null
  );

  // Agrupar filas por SKU manteniendo el desglose por canal al expandir
  const skuMap = new Map<string, SkuAggregate>();
  for (const row of snapshotRows) {
    const existing = skuMap.get(row.product_id);
    if (!existing) {
      skuMap.set(row.product_id, {
        product_id: row.product_id,
        sku: row.sku,
        product_name: row.product_name,
        units: row.units_sold,
        revenue: row.gross_revenue,
        netProfit: row.net_profit,
        weightedSalePrice: row.sale_price_avg * row.units_sold,
        weightedUnitCost: row.unit_cost_snapshot * row.units_sold,
        weightedShipping: row.shipping_cost_snapshot * row.units_sold,
        weightedCommission: row.commission_snapshot * row.units_sold,
        weightedCpa: row.allocated_cpa * row.units_sold,
        rows: [row],
      });
    } else {
      existing.units += row.units_sold;
      existing.revenue += row.gross_revenue;
      existing.netProfit += row.net_profit;
      existing.weightedSalePrice += row.sale_price_avg * row.units_sold;
      existing.weightedUnitCost += row.unit_cost_snapshot * row.units_sold;
      existing.weightedShipping += row.shipping_cost_snapshot * row.units_sold;
      existing.weightedCommission += row.commission_snapshot * row.units_sold;
      existing.weightedCpa += row.allocated_cpa * row.units_sold;
      existing.rows.push(row);
    }
  }

  const skuList = Array.from(skuMap.values());

  const cohortChartData = ltaCohorts.map((c) => ({
    label: `${c.cohort_month} (${formatChannelLabel(c.channel)})`,
    LTA_30d: c.lta_30d,
    LTA_60d: c.lta_60d,
    LTA_90d: c.lta_90d,
    LTA_180d: c.lta_180d ?? 0,
    CPA: c.avg_cpa,
  }));

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
            Ganancias por Producto y Recompra de Clientes
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Cálculo real:{' '}
            <span className="text-emerald-300 font-medium">
              Ganancia Neta = Precio de Venta − Costo Producto − Envío − Comisiones − Costo de Publicidad por Venta
            </span>
            .
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg self-start lg:self-auto">
          <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>Histórico protegido (los cambios nuevos no alteran ventas pasadas)</span>
        </div>
      </div>

      {/* Rentabilidad por producto: Tarjetas expandibles en móvil/tablet (< lg) + Tabla completa en escritorio (lg+) */}
      <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-slate-100 mb-3 sm:mb-4">
          Rentabilidad por Producto (toca una tarjeta o fila para ver el detalle por canal)
        </h2>

        {/* Vista móvil y tablet (< lg) */}
        <div className="space-y-3 lg:hidden">
          {skuList.map((sku) => {
            const avgPrice = sku.units > 0 ? sku.weightedSalePrice / sku.units : 0;
            const avgUnit = sku.units > 0 ? sku.weightedUnitCost / sku.units : 0;
            const avgShip = sku.units > 0 ? sku.weightedShipping / sku.units : 0;
            const avgComm = sku.units > 0 ? sku.weightedCommission / sku.units : 0;
            const avgCpa = sku.units > 0 ? sku.weightedCpa / sku.units : 0;

            const synthMetrics = computeUnitEconomics({
              product_id: sku.product_id,
              sku: sku.sku,
              product_name: sku.product_name,
              channel: 'META',
              units_sold: sku.units,
              gross_revenue: sku.revenue,
              sale_price_avg: avgPrice,
              unit_cost_snapshot: avgUnit,
              shipping_cost_snapshot: avgShip,
              commission_snapshot: avgComm,
              allocated_cpa: avgCpa,
              net_profit: sku.netProfit,
              refund_rate_pct: 0,
            });

            const isOpen = expandedSku === sku.product_id;

            return (
              <div
                key={sku.product_id}
                className="rounded-xl bg-slate-950/75 border border-slate-800 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedSku(isOpen ? null : sku.product_id)}
                  className="w-full p-3.5 text-left space-y-3 hover:bg-slate-900/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100 truncate">
                          {sku.product_name}
                        </p>
                        <p className="text-[10px] font-mono text-slate-500">
                          {sku.sku} · {formatNumber(sku.units)} uds
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      label={
                        sku.netProfit < 0
                          ? 'En pérdida'
                          : synthMetrics.netMarginPct >= 25
                            ? 'Muy rentable'
                            : 'Margen justo'
                      }
                      variant={
                        sku.netProfit < 0
                          ? 'rose'
                          : synthMetrics.netMarginPct >= 25
                            ? 'emerald'
                            : 'amber'
                      }
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-400">Ganancia Neta</p>
                      <p
                        className={`font-semibold ${
                          sku.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatCurrency(sku.netProfit)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-400">Costo / Venta</p>
                      <p
                        className={`font-semibold ${
                          avgCpa > synthMetrics.maxCpaBreakeven
                            ? 'text-rose-400'
                            : 'text-slate-100'
                        }`}
                      >
                        {formatCurrency(avgCpa, 2)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-400">Costo Máx.</p>
                      <p className="font-semibold text-indigo-300">
                        {formatCurrency(synthMetrics.maxCpaBreakeven, 2)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-400">Precio Prom.</p>
                      <p className="font-medium text-slate-200">{formatCurrency(avgPrice, 2)}</p>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-400">Costo + Envío + Com.</p>
                      <p className="font-medium text-slate-300">
                        {formatCurrency(avgUnit + avgShip + avgComm, 2)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-400">Retorno Mín.</p>
                      <p className="font-medium text-slate-200">
                        {formatRoas(synthMetrics.breakevenRoas)}
                      </p>
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-800 bg-slate-900/50 p-3 space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Desglose por canal ({sku.rows.length})
                    </p>
                    {sku.rows.map((chRow) => {
                      const m = computeUnitEconomics(chRow);
                      return (
                        <div
                          key={`${chRow.product_id}-${chRow.channel}`}
                          className="rounded-lg bg-slate-950/90 border border-slate-800/90 p-2.5 space-y-1.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-200">
                              {formatChannelLabel(chRow.channel)} · {formatNumber(chRow.units_sold)} uds
                            </span>
                            <span
                              className={`font-semibold ${
                                chRow.net_profit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {formatCurrency(chRow.net_profit)} ({formatPercent(m.netMarginPct)})
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-slate-400">
                            <span>
                              CPA:{' '}
                              <strong
                                className={
                                  chRow.allocated_cpa > m.maxCpaBreakeven
                                    ? 'text-rose-400'
                                    : 'text-slate-200'
                                }
                              >
                                {formatCurrency(chRow.allocated_cpa, 2)}
                              </strong>{' '}
                              / máx {formatCurrency(m.maxCpaBreakeven, 2)}
                            </span>
                            <span>Retorno {formatRoas(m.actualRoas)}</span>
                            <span>Devol. {formatPercent(chRow.refund_rate_pct)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Vista escritorio de tabla (lg+) */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2.5 pr-3">Producto / Código</th>
                <th className="py-2.5 px-2 text-right">Unidades</th>
                <th className="py-2.5 px-2 text-right">Precio Prom.</th>
                <th className="py-2.5 px-2 text-right">Costo + Envío</th>
                <th className="py-2.5 px-2 text-right">Comisión</th>
                <th className="py-2.5 px-2 text-right">Costo / Venta</th>
                <th className="py-2.5 px-2 text-right">Costo Máx. Permitido</th>
                <th className="py-2.5 px-2 text-right">Retorno Mín.</th>
                <th className="py-2.5 px-2 text-right">Ganancia Neta Total</th>
                <th className="py-2.5 pl-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {skuList.map((sku) => {
                const avgPrice = sku.units > 0 ? sku.weightedSalePrice / sku.units : 0;
                const avgUnit = sku.units > 0 ? sku.weightedUnitCost / sku.units : 0;
                const avgShip = sku.units > 0 ? sku.weightedShipping / sku.units : 0;
                const avgComm = sku.units > 0 ? sku.weightedCommission / sku.units : 0;
                const avgCpa = sku.units > 0 ? sku.weightedCpa / sku.units : 0;

                const synthMetrics = computeUnitEconomics({
                  product_id: sku.product_id,
                  sku: sku.sku,
                  product_name: sku.product_name,
                  channel: 'META',
                  units_sold: sku.units,
                  gross_revenue: sku.revenue,
                  sale_price_avg: avgPrice,
                  unit_cost_snapshot: avgUnit,
                  shipping_cost_snapshot: avgShip,
                  commission_snapshot: avgComm,
                  allocated_cpa: avgCpa,
                  net_profit: sku.netProfit,
                  refund_rate_pct: 0,
                });

                const isOpen = expandedSku === sku.product_id;

                return (
                  <React.Fragment key={sku.product_id}>
                    <tr
                      onClick={() =>
                        setExpandedSku(isOpen ? null : sku.product_id)
                      }
                      className="hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-indigo-400 shrink-0" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" />
                          )}
                          <div>
                            <p className="font-semibold text-slate-100">
                              {sku.product_name}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500">
                              {sku.sku}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right text-slate-200">
                        {formatNumber(sku.units)}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-200">
                        {formatCurrency(avgPrice, 2)}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-300">
                        {formatCurrency(avgUnit + avgShip, 2)}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-300">
                        {formatCurrency(avgComm, 2)}
                      </td>
                      <td
                        className={`py-3 px-2 text-right font-semibold ${
                          avgCpa > synthMetrics.maxCpaBreakeven
                            ? 'text-rose-400'
                            : 'text-slate-100'
                        }`}
                      >
                        {formatCurrency(avgCpa, 2)}
                      </td>
                      <td className="py-3 px-2 text-right text-indigo-300">
                        {formatCurrency(synthMetrics.maxCpaBreakeven, 2)}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-300">
                        {formatRoas(synthMetrics.breakevenRoas)}
                      </td>
                      <td
                        className={`py-3 px-2 text-right font-semibold ${
                          sku.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatCurrency(sku.netProfit)}
                      </td>
                      <td className="py-3 pl-2">
                        <StatusBadge
                          label={
                            sku.netProfit < 0
                              ? 'En pérdida'
                              : synthMetrics.netMarginPct >= 25
                                ? 'Muy rentable'
                                : 'Margen justo'
                          }
                          variant={
                            sku.netProfit < 0
                              ? 'rose'
                              : synthMetrics.netMarginPct >= 25
                                ? 'emerald'
                                : 'amber'
                          }
                        />
                      </td>
                    </tr>

                    {isOpen &&
                      sku.rows.map((chRow) => {
                        const m = computeUnitEconomics(chRow);
                        return (
                          <tr
                            key={`${chRow.product_id}-${chRow.channel}`}
                            className="bg-slate-950/70 text-[11px]"
                          >
                            <td className="py-2.5 pl-10 pr-3 text-slate-400">
                              Canal <strong className="text-slate-200">{formatChannelLabel(chRow.channel)}</strong> · Devoluciones {formatPercent(chRow.refund_rate_pct)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-300">
                              {formatNumber(chRow.units_sold)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-300">
                              {formatCurrency(chRow.sale_price_avg, 2)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-400">
                              {formatCurrency(chRow.unit_cost_snapshot, 2)} + {formatCurrency(chRow.shipping_cost_snapshot, 2)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-400">
                              {formatCurrency(chRow.commission_snapshot, 2)}
                            </td>
                            <td
                              className={`py-2.5 px-2 text-right font-medium ${
                                chRow.allocated_cpa > m.maxCpaBreakeven
                                  ? 'text-rose-400'
                                  : 'text-slate-200'
                              }`}
                            >
                              {formatCurrency(chRow.allocated_cpa, 2)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-indigo-300">
                              {formatCurrency(m.maxCpaBreakeven, 2)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-400">
                              {formatRoas(m.breakevenRoas)}
                            </td>
                            <td
                              className={`py-2.5 px-2 text-right font-semibold ${
                                chRow.net_profit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {formatCurrency(chRow.net_profit)} ({formatPercent(m.netMarginPct)})
                            </td>
                            <td className="py-2.5 pl-2 text-slate-400">
                              Retorno {formatRoas(m.actualRoas)}
                            </td>
                          </tr>
                        );
                      })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cohortes LTA (30, 60, 90, 180 días) + ratio LTA:CPA */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
        <div className="xl:col-span-8 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-4 w-4 text-emerald-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-100">
              Valor Acumulado por Cliente (30, 60, 90 y 180 días)
            </h2>
          </div>

          {/* Vista móvil de cohortes (< md) */}
          <div className="space-y-2.5 md:hidden">
            {ltaCohorts.map((c) => {
              const ratio90 = c.avg_cpa > 0 ? c.lta_90d / c.avg_cpa : 0;
              return (
                <div
                  key={`${c.cohort_month}-${c.channel}-${c.product_id}`}
                  className="rounded-lg bg-slate-950/75 border border-slate-800 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-mono font-semibold text-slate-100">
                        {c.cohort_month}
                      </span>
                      <StatusBadge label={formatChannelLabel(c.channel)} variant="slate" />
                    </div>
                    <StatusBadge
                      label={`90d: ${ratio90.toFixed(1)}x`}
                      variant={
                        ratio90 >= 5 ? 'emerald' : ratio90 >= 3.2 ? 'indigo' : 'amber'
                      }
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <div className="rounded bg-slate-900 px-2 py-1">
                      <span className="text-[10px] text-slate-500 block">Clientes / CPA</span>
                      <span className="text-slate-200 font-medium">
                        {formatNumber(c.customers_acquired)} · {formatCurrency(c.avg_cpa, 0)}
                      </span>
                    </div>
                    <div className="rounded bg-slate-900 px-2 py-1">
                      <span className="text-[10px] text-slate-500 block">30d / 60d</span>
                      <span className="text-slate-200 font-medium">
                        {formatCurrency(c.lta_30d, 0)} / {formatCurrency(c.lta_60d, 0)}
                      </span>
                    </div>
                    <div className="rounded bg-slate-900 px-2 py-1">
                      <span className="text-[10px] text-slate-500 block">90d / 180d</span>
                      <span className="text-indigo-300 font-semibold">
                        {formatCurrency(c.lta_90d, 0)} / {c.lta_180d !== null ? formatCurrency(c.lta_180d, 0) : '—'}
                      </span>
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
                  <th className="py-2 pr-2 whitespace-nowrap">Mes</th>
                  <th className="py-2 px-1.5 whitespace-nowrap">Canal</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">Clientes</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">CPA</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">30d</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">60d</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">90d</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">180d</th>
                  <th className="py-2 pl-1.5 text-right whitespace-nowrap">Retorno 90d</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {ltaCohorts.map((c) => {
                  const ratio90 = c.avg_cpa > 0 ? c.lta_90d / c.avg_cpa : 0;
                  return (
                    <tr
                      key={`${c.cohort_month}-${c.channel}-${c.product_id}`}
                      className="hover:bg-slate-800/30"
                    >
                      <td className="py-2.5 pr-2 font-mono text-slate-200 whitespace-nowrap">
                        {c.cohort_month}
                      </td>
                      <td className="py-2.5 px-1.5">
                        <StatusBadge label={formatChannelLabel(c.channel)} variant="slate" />
                      </td>
                      <td className="py-2.5 px-1.5 text-right text-slate-300 whitespace-nowrap">
                        {formatNumber(c.customers_acquired)}
                      </td>
                      <td className="py-2.5 px-1.5 text-right text-slate-300 whitespace-nowrap">
                        {formatCurrency(c.avg_cpa, 2)}
                      </td>
                      <td className="py-2.5 px-1.5 text-right text-slate-200 whitespace-nowrap">
                        {formatCurrency(c.lta_30d)}
                      </td>
                      <td className="py-2.5 px-1.5 text-right text-slate-200 whitespace-nowrap">
                        {formatCurrency(c.lta_60d)}
                      </td>
                      <td className="py-2.5 px-1.5 text-right font-semibold text-indigo-300 whitespace-nowrap">
                        {formatCurrency(c.lta_90d)}
                      </td>
                      <td className="py-2.5 px-1.5 text-right text-emerald-300 whitespace-nowrap">
                        {c.lta_180d !== null ? formatCurrency(c.lta_180d) : '—'}
                      </td>
                      <td className="py-2.5 pl-1.5 text-right whitespace-nowrap">
                        <StatusBadge
                          label={`${ratio90.toFixed(1)}x`}
                          variant={
                            ratio90 >= 5 ? 'emerald' : ratio90 >= 3.2 ? 'indigo' : 'amber'
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-1">
            Lo que Compra un Cliente vs. Costo de Conseguirlo
          </h2>
          <p className="text-[11px] text-slate-500 mb-4">
            Te muestra qué canales traen clientes que vuelven a comprar con el paso de los meses.
          </p>
          <div className="h-52 sm:h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cohortChartData} margin={{ top: 5, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={9} />
                <YAxis stroke="#64748b" fontSize={10} width={44} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    color: 'var(--chart-tooltip-text)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => formatCurrency(v)}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="CPA" name="Costo conseguir cliente" fill="var(--chart-danger)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="LTA_30d" name="Compras a 30 días" fill="var(--chart-primary)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="LTA_90d" name="Compras a 90 días" fill="var(--chart-secondary)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
