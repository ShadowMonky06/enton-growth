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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">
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
        <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          Histórico protegido (los cambios nuevos no alteran ventas pasadas)
        </div>
      </div>

      {/* Tabla expandible por producto */}
      <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-5">
        <h2 className="text-sm font-semibold text-slate-100 mb-4">
          Rentabilidad por Producto (haz clic en una fila para ver el detalle por canal)
        </h2>
        <div className="overflow-x-auto">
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl bg-slate-900/85 border border-slate-800/80 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Valor Acumulado por Cliente (30, 60, 90 y 180 días)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Mes 1ª Compra</th>
                  <th className="py-2 px-2">Canal</th>
                  <th className="py-2 px-2 text-right">Clientes</th>
                  <th className="py-2 px-2 text-right">Costo Adq.</th>
                  <th className="py-2 px-2 text-right">30 días</th>
                  <th className="py-2 px-2 text-right">60 días</th>
                  <th className="py-2 px-2 text-right">90 días</th>
                  <th className="py-2 px-2 text-right">180 días</th>
                  <th className="py-2 pl-2 text-right">Retorno 90d</th>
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
                      <td className="py-2.5 pr-3 font-mono text-slate-200">
                        {c.cohort_month}
                      </td>
                      <td className="py-2.5 px-2">
                        <StatusBadge label={formatChannelLabel(c.channel)} variant="slate" />
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-300">
                        {formatNumber(c.customers_acquired)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-300">
                        {formatCurrency(c.avg_cpa, 2)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-200">
                        {formatCurrency(c.lta_30d)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-200">
                        {formatCurrency(c.lta_60d)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-indigo-300">
                        {formatCurrency(c.lta_90d)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-emerald-300">
                        {c.lta_180d !== null ? formatCurrency(c.lta_180d) : '—'}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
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

        <div className="lg:col-span-5 rounded-xl bg-slate-900/85 border border-slate-800/80 p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-1">
            Lo que Compra un Cliente vs. Costo de Conseguirlo
          </h2>
          <p className="text-[11px] text-slate-500 mb-4">
            Te muestra qué canales traen clientes que vuelven a comprar con el paso de los meses.
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cohortChartData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `$${v}`} />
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
