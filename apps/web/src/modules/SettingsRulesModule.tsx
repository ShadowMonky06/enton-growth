import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Lock,
  Percent,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Target,
  Trash2,
  Unplug,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatChannelLabel, formatCurrency } from '../lib/formatters';
import {
  AlertThresholds,
  CommissionRule,
  CommissionScopeType,
  GoalTarget,
  Product,
  Tenant,
  TenantIntegration,
} from '../types/domain';

type SettingsTab = 'integrations' | 'commissions' | 'goals';

interface SettingsRulesModuleProps {
  activeTenant: Tenant;
  integrations: TenantIntegration[];
  commissionRules: CommissionRule[];
  products: Product[];
  goals: GoalTarget[];
  thresholds: AlertThresholds;
  onConnectIntegration: (integrationId: string, accountLabel: string) => void;
  onDisconnectIntegration: (integrationId: string) => void;
  onTestIntegration: (integrationId: string) => void;
  onAddCommissionRule: (rule: Omit<CommissionRule, 'id'>) => void;
  onCloseCommissionRule: (id: string) => void;
  onDeleteCommissionRule: (id: string) => void;
  onUpdateProductCosts: (
    productId: string,
    patch: Pick<Product, 'sale_price' | 'base_unit_cost' | 'base_shipping_cost'>
  ) => void;
  onUpdateGoal: (goalId: string, patch: Partial<GoalTarget>) => void;
  onUpdateThresholds: (next: AlertThresholds) => void;
}

const SCOPE_LABELS: Record<CommissionScopeType, string> = {
  GLOBAL: 'Todas las ventas',
  CHANNEL: 'Por canal',
  PAYMENT_GATEWAY: 'Pasarela de pago',
  PRODUCT: 'Por producto',
};

export const SettingsRulesModule: React.FC<SettingsRulesModuleProps> = ({
  activeTenant,
  integrations,
  commissionRules,
  products,
  goals,
  thresholds,
  onConnectIntegration,
  onDisconnectIntegration,
  onTestIntegration,
  onAddCommissionRule,
  onCloseCommissionRule,
  onDeleteCommissionRule,
  onUpdateProductCosts,
  onUpdateGoal,
  onUpdateThresholds,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('integrations');
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [accountInput, setAccountInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [newRule, setNewRule] = useState<{
    name: string;
    scope_type: CommissionScopeType;
    scope_value: string;
    rate_pct: string;
    fixed_fee: string;
    effective_from: string;
    effective_to: string;
  }>({
    name: '',
    scope_type: 'PAYMENT_GATEWAY',
    scope_value: 'STRIPE',
    rate_pct: '3.6',
    fixed_fee: '0.30',
    effective_from: '2026-12-19',
    effective_to: '',
  });

  const [draftThresholds, setDraftThresholds] = useState<AlertThresholds>(thresholds);

  const connectedCount = integrations.filter((i) => i.status === 'connected').length;
  const attentionCount = integrations.filter((i) => i.status === 'attention').length;

  const adsIntegrations = integrations.filter(
    (i) => i.category === 'ADS_MEASUREMENT'
  );
  const storeIntegrations = integrations.filter(
    (i) => i.category === 'STORE_PAYMENTS'
  );

  const handleOpenConnect = (integration: TenantIntegration) => {
    setConnectingId(integration.id);
    setAccountInput(
      integration.external_account_label ??
        (integration.auth_mode === 'OAUTH'
          ? `Cuenta ${activeTenant.name} · Píxel Principal`
          : `live_key_${activeTenant.slug}`)
    );
  };

  const handleConfirmConnect = (e: React.FormEvent, integrationId: string) => {
    e.preventDefault();
    if (!accountInput.trim()) return;
    onConnectIntegration(integrationId, accountInput.trim());
    setConnectingId(null);
    setAccountInput('');
  };

  const handleCopyWebhook = (integration: TenantIntegration) => {
    const url = `https://api-enton.monniagency.com/webhooks/${integration.provider.toLowerCase()}/${activeTenant.slug}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => undefined);
    }
    setCopiedId(integration.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.name.trim()) return;
    onAddCommissionRule({
      name: newRule.name.trim(),
      scope_type: newRule.scope_type,
      scope_value: newRule.scope_value.trim() || 'ALL',
      rate_pct: parseFloat(newRule.rate_pct) || 0,
      fixed_fee: parseFloat(newRule.fixed_fee) || 0,
      effective_from: newRule.effective_from,
      effective_to: newRule.effective_to ? newRule.effective_to : null,
      notes: 'Creada en sesión (Fase 0)',
    });
    setNewRule((prev) => ({ ...prev, name: '' }));
  };

  const renderIntegrationCard = (item: TenantIntegration) => {
    const isConnecting = connectingId === item.id;
    const webhookUrl = `https://api-enton.monniagency.com/webhooks/${item.provider.toLowerCase()}/${activeTenant.slug}`;

    return (
      <div
        key={item.id}
        className={`rounded-xl bg-slate-900/85 border p-4 flex flex-col justify-between gap-3 ${
          item.status === 'attention'
            ? 'border-amber-500/40'
            : item.status === 'connected'
              ? 'border-emerald-500/25'
              : 'border-slate-800/80'
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-slate-100">{item.name}</h3>
              <p className="text-[11px] text-slate-400">{item.description}</p>
            </div>
            <StatusBadge
              label={
                item.status === 'connected'
                  ? 'Conectado'
                  : item.status === 'attention'
                    ? 'Revisar'
                    : 'Sin conectar'
              }
              variant={
                item.status === 'connected'
                  ? 'emerald'
                  : item.status === 'attention'
                    ? 'amber'
                    : 'slate'
              }
            />
          </div>

          {item.external_account_label && (
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-3 py-2 text-[11px] flex items-center justify-between gap-2">
              <span className="text-slate-300 font-medium truncate">
                {item.external_account_label}
              </span>
              <span className="text-slate-500 shrink-0">{item.last_sync_at}</span>
            </div>
          )}

          {item.status_message && (
            <p className="text-[11px] text-amber-400 bg-amber-500/15 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
              {item.status_message}
            </p>
          )}

          {/* URL Webhook única del negocio (Multi-Tenant) */}
          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 bg-slate-950/50 border border-slate-800/80 rounded-md px-2.5 py-1.5">
            <span className="font-mono truncate" title={webhookUrl}>
              Webhook: {webhookUrl}
            </span>
            <button
              type="button"
              onClick={() => handleCopyWebhook(item)}
              className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 shrink-0"
            >
              <Copy className="h-3 w-3" />
              {copiedId === item.id ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>

        {isConnecting ? (
          <form
            onSubmit={(e) => handleConfirmConnect(e, item.id)}
            className="space-y-2 pt-2 border-t border-slate-800/80"
          >
            <label className="block text-[11px] text-slate-400">
              {item.auth_mode === 'OAUTH'
                ? 'Simular cuenta autorizada por OAuth (Fase 0):'
                : 'Clave API o tienda a conectar (Fase 0):'}
            </label>
            <input
              type="text"
              value={accountInput}
              onChange={(e) => setAccountInput(e.target.value)}
              className="w-full bg-slate-950 border border-indigo-500/50 rounded-md px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none"
              required
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConnectingId(null)}
                className="px-2.5 py-1 rounded-md text-xs text-slate-400 hover:text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Confirmar conexión
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              {item.auth_mode === 'OAUTH' ? (
                <>
                  <Link2 className="h-3 w-3" /> Conexión en 1 clic (OAuth)
                </>
              ) : (
                <>
                  <KeyRound className="h-3 w-3" /> Clave API cifrada
                </>
              )}
            </span>

            <div className="flex items-center gap-2">
              {item.status !== 'disconnected' && (
                <>
                  <button
                    type="button"
                    onClick={() => onTestIntegration(item.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs"
                  >
                    <RefreshCw className="h-3 w-3" /> Probar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDisconnectIntegration(item.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-rose-400 hover:bg-rose-500/15 text-xs"
                  >
                    <Unplug className="h-3 w-3" /> Desconectar
                  </button>
                </>
              )}
              {(item.status === 'disconnected' || item.status === 'attention') && (
                <button
                  type="button"
                  onClick={() => handleOpenConnect(item)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
                >
                  <Plug className="h-3.5 w-3.5" />
                  {item.status === 'attention' ? 'Reconectar' : 'Conectar'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
            Configuración de {activeTenant.name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Conecta las plataformas de este negocio, administra comisiones con fecha de inicio y ajusta tus metas mensuales.
          </p>
        </div>

        {/* Submódulos (3 pestañas limpias con scroll horizontal en móvil) */}
        <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('integrations')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'integrations'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Plug className="h-3.5 w-3.5 shrink-0" />
            Integraciones ({connectedCount}/{integrations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('commissions')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'commissions'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Percent className="h-3.5 w-3.5 shrink-0" />
            Comisiones y Costos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('goals')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'goals'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Target className="h-3.5 w-3.5 shrink-0" />
            Metas y Alertas
          </button>
        </div>
      </div>

      {/* SUBMÓDULO 6.1: INTEGRACIONES MULTI-TENANT */}
      {activeTab === 'integrations' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Lock className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
              <p className="text-xs text-indigo-200 leading-relaxed">
                <strong>Conexiones aisladas por negocio (Multi-Tenant):</strong> cada cliente conecta sus propias cuentas de anuncios, tienda y pasarela. Las credenciales se cifran por negocio y nunca se comparten entre cuentas.
              </p>
            </div>
            {attentionCount > 0 && (
              <StatusBadge
                label={`${attentionCount} conexión requiere atención`}
                variant="amber"
              />
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Publicidad y Medición de Visitas
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {adsIntegrations.map(renderIntegrationCard)}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Tienda Online y Pasarelas de Cobro
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {storeIntegrations.map(renderIntegrationCard)}
            </div>
          </div>
        </div>
      )}

      {/* SUBMÓDULO 6.2: COMISIONES Y COSTOS */}
      {activeTab === 'commissions' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/30 p-4 flex items-start gap-3">
            <Lock className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
            <p className="text-xs text-indigo-200 leading-relaxed">
              <strong>Tus números pasados están protegidos:</strong> cuando agregas o cierras una comisión, el cambio aplica solo a pedidos nuevos desde la fecha elegida. Las ganancias de ventas anteriores nunca se alteran.
            </p>
          </div>

          <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-5 space-y-5">
            <h2 className="text-sm font-semibold text-slate-100">
              1. Comisiones de Pago y Plataforma
            </h2>

            <form
              onSubmit={handleCreateRule}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 bg-slate-950/70 border border-slate-800 rounded-lg p-3.5"
            >
              <input
                type="text"
                placeholder="Nombre (ej. Comisión Stripe)"
                value={newRule.name}
                onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                className="lg:col-span-2 bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                required
              />
              <select
                value={newRule.scope_type}
                onChange={(e) =>
                  setNewRule({
                    ...newRule,
                    scope_type: e.target.value as CommissionScopeType,
                  })
                }
                className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-200"
              >
                <option value="GLOBAL">Todas las ventas</option>
                <option value="CHANNEL">Por canal</option>
                <option value="PAYMENT_GATEWAY">Pasarela de pago</option>
                <option value="PRODUCT">Por producto</option>
              </select>
              <input
                type="text"
                placeholder="Aplica a (Stripe, TikTok...)"
                value={newRule.scope_value}
                onChange={(e) =>
                  setNewRule({ ...newRule, scope_value: e.target.value })
                }
                className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
              />
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  placeholder="%"
                  value={newRule.rate_pct}
                  onChange={(e) => setNewRule({ ...newRule, rate_pct: e.target.value })}
                  className="w-1/2 bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-100"
                  title="Porcentaje %"
                />
                <input
                  type="number"
                  step="0.05"
                  placeholder="$ fijo"
                  value={newRule.fixed_fee}
                  onChange={(e) =>
                    setNewRule({ ...newRule, fixed_fee: e.target.value })
                  }
                  className="w-1/2 bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-100"
                  title="Cargo fijo USD"
                />
              </div>
              <input
                type="date"
                value={newRule.effective_from}
                onChange={(e) =>
                  setNewRule({ ...newRule, effective_from: e.target.value })
                }
                className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-200"
                title="Vigente desde"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md px-3 py-2 sm:py-1.5 text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5" /> Agregar
              </button>
            </form>

            {/* Vista móvil de reglas de comisión (< md) */}
            <div className="space-y-2.5 md:hidden">
              {commissionRules.map((rule) => {
                const isActive = rule.effective_to === null;
                return (
                  <div
                    key={rule.id}
                    className="rounded-lg bg-slate-950/75 border border-slate-800 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100">{rule.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {SCOPE_LABELS[rule.scope_type]} ({rule.scope_value})
                        </p>
                      </div>
                      <StatusBadge
                        label={isActive ? 'Activa' : 'Anterior'}
                        variant={isActive ? 'emerald' : 'slate'}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                      <span>
                        Tarifa: <strong>{rule.rate_pct.toFixed(2)}%</strong> +{' '}
                        <strong>{formatCurrency(rule.fixed_fee, 2)}</strong>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {rule.effective_from} → {rule.effective_to ?? 'Actual'}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                      {isActive && (
                        <button
                          onClick={() => onCloseCommissionRule(rule.id)}
                          className="px-2.5 py-1 rounded-md text-amber-400 bg-amber-500/10 border border-amber-500/25 text-[11px]"
                        >
                          Finalizar hoy
                        </button>
                      )}
                      <button
                        onClick={() => onDeleteCommissionRule(rule.id)}
                        title="Eliminar"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-rose-400 bg-rose-500/10 border border-rose-500/25 text-[11px]"
                      >
                        <Trash2 className="h-3 w-3" /> Eliminar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Nombre</th>
                    <th className="py-2 px-2">Dónde aplica</th>
                    <th className="py-2 px-2 text-right">Porcentaje</th>
                    <th className="py-2 px-2 text-right">Cargo Fijo</th>
                    <th className="py-2 px-2">Vigencia</th>
                    <th className="py-2 px-2">Estado</th>
                    <th className="py-2 pl-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {commissionRules.map((rule) => {
                    const isActive = rule.effective_to === null;
                    return (
                      <tr key={rule.id} className="hover:bg-slate-800/30">
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-slate-100">{rule.name}</p>
                          {rule.notes && (
                            <p className="text-[11px] text-slate-500">{rule.notes}</p>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-slate-300">
                          {SCOPE_LABELS[rule.scope_type]} ({rule.scope_value})
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-200">
                          {rule.rate_pct.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-200">
                          {formatCurrency(rule.fixed_fee, 2)}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-400">
                          {rule.effective_from} → {rule.effective_to ?? 'Actual'}
                        </td>
                        <td className="py-2.5 px-2">
                          <StatusBadge
                            label={isActive ? 'Activa' : 'Anterior'}
                            variant={isActive ? 'emerald' : 'slate'}
                          />
                        </td>
                        <td className="py-2.5 pl-2 text-right space-x-2">
                          {isActive && (
                            <button
                              onClick={() => onCloseCommissionRule(rule.id)}
                              className="text-amber-400 hover:text-amber-300 text-[11px]"
                            >
                              Finalizar hoy
                            </button>
                          )}
                          <button
                            onClick={() => onDeleteCommissionRule(rule.id)}
                            title="Eliminar"
                            className="text-slate-500 hover:text-rose-400 inline-flex align-middle"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              2. Precios y Costos Base por Producto
            </h2>

            {/* Vista móvil de productos editables (< md) */}
            <div className="space-y-3 md:hidden">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg bg-slate-950/75 border border-slate-800 p-3.5 space-y-2.5"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-100">{p.name}</p>
                    <p className="text-[11px] font-mono text-slate-500">{p.sku}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">Precio Venta</span>
                      <input
                        type="number"
                        step="0.5"
                        value={p.sale_price}
                        onChange={(e) =>
                          onUpdateProductCosts(p.id, {
                            sale_price: parseFloat(e.target.value) || 0,
                            base_unit_cost: p.base_unit_cost,
                            base_shipping_cost: p.base_shipping_cost,
                          })
                        }
                        className="w-full text-right bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">Costo Prod.</span>
                      <input
                        type="number"
                        step="0.1"
                        value={p.base_unit_cost}
                        onChange={(e) =>
                          onUpdateProductCosts(p.id, {
                            sale_price: p.sale_price,
                            base_unit_cost: parseFloat(e.target.value) || 0,
                            base_shipping_cost: p.base_shipping_cost,
                          })
                        }
                        className="w-full text-right bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">Envío</span>
                      <input
                        type="number"
                        step="0.1"
                        value={p.base_shipping_cost}
                        onChange={(e) =>
                          onUpdateProductCosts(p.id, {
                            sale_price: p.sale_price,
                            base_unit_cost: p.base_unit_cost,
                            base_shipping_cost: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full text-right bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Producto</th>
                    <th className="py-2 px-2 text-right">Precio Venta</th>
                    <th className="py-2 px-2 text-right">Costo Producto</th>
                    <th className="py-2 pl-2 text-right">Costo Envío</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-200">{p.name}</p>
                        <p className="text-[11px] font-mono text-slate-500">{p.sku}</p>
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={p.sale_price}
                          onChange={(e) =>
                            onUpdateProductCosts(p.id, {
                              sale_price: parseFloat(e.target.value) || 0,
                              base_unit_cost: p.base_unit_cost,
                              base_shipping_cost: p.base_shipping_cost,
                            })
                          }
                          className="w-24 text-right bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          type="number"
                          step="0.1"
                          value={p.base_unit_cost}
                          onChange={(e) =>
                            onUpdateProductCosts(p.id, {
                              sale_price: p.sale_price,
                              base_unit_cost: parseFloat(e.target.value) || 0,
                              base_shipping_cost: p.base_shipping_cost,
                            })
                          }
                          className="w-24 text-right bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <input
                          type="number"
                          step="0.1"
                          value={p.base_shipping_cost}
                          onChange={(e) =>
                            onUpdateProductCosts(p.id, {
                              sale_price: p.sale_price,
                              base_unit_cost: p.base_unit_cost,
                              base_shipping_cost: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-24 text-right bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBMÓDULO 6.3: METAS Y ALERTAS */}
      {activeTab === 'goals' && (
        <div className="space-y-4 sm:space-y-6">
          <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              1. Metas Mensuales por Canal
            </h2>

            {/* Vista móvil de metas por canal (< md) */}
            <div className="space-y-3 md:hidden">
              {goals.map((g) => (
                <div
                  key={g.id}
                  className="rounded-lg bg-slate-950/75 border border-slate-800 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {formatChannelLabel(g.channel)}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {g.period_label}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">Meta Ventas ($)</span>
                      <input
                        type="number"
                        step="1000"
                        value={g.revenue_target}
                        onChange={(e) =>
                          onUpdateGoal(g.id, {
                            revenue_target: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full text-right bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">Meta Ganancia ($)</span>
                      <input
                        type="number"
                        step="500"
                        value={g.net_profit_target}
                        onChange={(e) =>
                          onUpdateGoal(g.id, {
                            net_profit_target: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full text-right bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">Retorno Obj. (x)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={g.roas_target}
                        onChange={(e) =>
                          onUpdateGoal(g.id, {
                            roas_target: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full text-right bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400 block">Costo Máx. / Venta ($)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={g.max_cpa_target}
                        onChange={(e) =>
                          onUpdateGoal(g.id, {
                            max_cpa_target: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full text-right bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Canal</th>
                    <th className="py-2 px-2">Mes</th>
                    <th className="py-2 px-2 text-right">Meta de Ventas ($)</th>
                    <th className="py-2 px-2 text-right">Meta de Ganancia ($)</th>
                    <th className="py-2 px-2 text-right">Retorno Objetivo (x)</th>
                    <th className="py-2 pl-2 text-right">Costo Máx. / Venta ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {goals.map((g) => (
                    <tr key={g.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-200">
                        {formatChannelLabel(g.channel)}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-400">
                        {g.period_label}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          type="number"
                          step="1000"
                          value={g.revenue_target}
                          onChange={(e) =>
                            onUpdateGoal(g.id, {
                              revenue_target: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-28 text-right bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          type="number"
                          step="500"
                          value={g.net_profit_target}
                          onChange={(e) =>
                            onUpdateGoal(g.id, {
                              net_profit_target: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-28 text-right bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <input
                          type="number"
                          step="0.1"
                          value={g.roas_target}
                          onChange={(e) =>
                            onUpdateGoal(g.id, {
                              roas_target: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-20 text-right bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={g.max_cpa_target}
                          onChange={(e) =>
                            onUpdateGoal(g.id, {
                              max_cpa_target: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-20 text-right bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900/85 border border-slate-800/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-400 shrink-0" />
                <h2 className="text-sm font-semibold text-slate-100">
                  2. Límites para Alertas Automáticas
                </h2>
              </div>
              <button
                onClick={() => onUpdateThresholds(draftThresholds)}
                className="inline-flex items-center gap-1 px-3 py-2 sm:py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
              >
                <Save className="h-3.5 w-3.5" /> Guardar cambios
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">Calidad medición mín. (0–10)</span>
                <input
                  type="number"
                  step="0.1"
                  value={draftThresholds.min_emq_score}
                  onChange={(e) =>
                    setDraftThresholds({
                      ...draftThresholds,
                      min_emq_score: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Salidas rápidas celular máx. (%)</span>
                <input
                  type="number"
                  step="1"
                  value={draftThresholds.max_mobile_bounce_pct}
                  onChange={(e) =>
                    setDraftThresholds({
                      ...draftThresholds,
                      max_mobile_bounce_pct: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Atención inicial video mín. (%)</span>
                <input
                  type="number"
                  step="1"
                  value={draftThresholds.min_hook_rate_pct}
                  onChange={(e) =>
                    setDraftThresholds({
                      ...draftThresholds,
                      min_hook_rate_pct: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Espera entre alertas (horas)</span>
                <input
                  type="number"
                  step="6"
                  value={draftThresholds.default_cooldown_hours}
                  onChange={(e) =>
                    setDraftThresholds({
                      ...draftThresholds,
                      default_cooldown_hours: parseInt(e.target.value, 10) || 24,
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
