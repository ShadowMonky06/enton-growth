import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatChannelLabel, formatNumber } from '../lib/formatters';
import { RecommendationItem, RecommendationStatus } from '../types/domain';

interface RecommendationsModuleProps {
  recommendations: RecommendationItem[];
  allRecommendations: RecommendationItem[]; // Para evaluar blockers globales activos
  onChangeStatus: (id: string, status: RecommendationStatus) => void;
}

const TIER_VARIANT: Record<1 | 2 | 3 | 4, 'rose' | 'amber' | 'indigo' | 'emerald'> = {
  1: 'rose',
  2: 'amber',
  3: 'indigo',
  4: 'emerald',
};

const TIER_FRIENDLY_LABEL: Record<1 | 2 | 3 | 4, string> = {
  1: 'Revisar Datos',
  2: 'Página y Pago',
  3: 'Ganancia y Anuncios',
  4: 'Crecimiento y Recompra',
};

export const RecommendationsModule: React.FC<RecommendationsModuleProps> = ({
  recommendations,
  allRecommendations,
  onChangeStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<RecommendationStatus | 'ALL'>('ALL');

  // Reglas actualmente pendientes (para detectar blockers activos)
  const pendingRuleCodes = new Set(
    allRecommendations
      .filter((r) => r.status === 'pending')
      .map((r) => r.rule_code)
  );

  // Orden obligatorio: priority_tier ascendente (1 -> 2 -> 3 -> 4)
  const sorted = [...recommendations]
    .filter((r) => statusFilter === 'ALL' || r.status === statusFilter)
    .sort((a, b) => a.priority_tier - b.priority_tier);

  const counts = {
    ALL: recommendations.length,
    pending: recommendations.filter((r) => r.status === 'pending').length,
    applied: recommendations.filter((r) => r.status === 'applied').length,
    dismissed: recommendations.filter((r) => r.status === 'dismissed').length,
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
            Acciones Sugeridas (Plan de Mejora Priorizado)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Orden recomendado: <strong>1° Revisar Datos</strong> → <strong>2° Página y Pago</strong> → <strong>3° Ganancia y Anuncios</strong> → <strong>4° Crecimiento y Recompra</strong>. El sistema evita recomendar cambios apresurados si faltan datos o hay fallas previas.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0 max-w-full shrink-0">
          {(['ALL', 'pending', 'applied', 'dismissed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {st === 'ALL'
                ? 'Todas'
                : st === 'pending'
                  ? 'Pendientes'
                  : st === 'applied'
                    ? 'Aplicadas'
                    : 'Descartadas'}{' '}
              ({counts[st]})
            </button>
          ))}
        </div>
      </div>

      {/* Feed priorizado */}
      <div className="space-y-3 sm:space-y-4">
        {sorted.map((rec) => {
          const activeBlockers = rec.blockers.filter((b) =>
            pendingRuleCodes.has(b as RecommendationItem['rule_code'])
          );
          const isBlocked = activeBlockers.length > 0;
          const sampleOk = rec.current_sample >= rec.min_sample_required;

          return (
            <div
              key={rec.id}
              className={`rounded-xl bg-slate-900/85 border p-4 sm:p-5 transition-colors ${
                rec.priority_tier === 1 && rec.status === 'pending'
                  ? 'border-rose-500/40'
                  : 'border-slate-800/80'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-2 max-w-3xl min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      label={`Prioridad ${rec.priority_tier} · ${TIER_FRIENDLY_LABEL[rec.priority_tier]}`}
                      variant={TIER_VARIANT[rec.priority_tier]}
                    />
                    <StatusBadge label={formatChannelLabel(rec.channel)} variant="slate" />
                    <StatusBadge
                      label={
                        rec.status === 'pending'
                          ? 'Pendiente'
                          : rec.status === 'applied'
                            ? 'Aplicada'
                            : 'Descartada'
                      }
                      variant={
                        rec.status === 'applied'
                          ? 'emerald'
                          : rec.status === 'dismissed'
                            ? 'slate'
                            : 'amber'
                      }
                    />
                    {rec.impact_delta_pct !== null && (
                      <StatusBadge
                        label={`Mejora estimada: +${rec.impact_delta_pct.toFixed(1)}%`}
                        variant="emerald"
                      />
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-slate-100">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {rec.summary}
                  </p>
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-3 py-2 text-xs text-indigo-200 flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    <span>
                      <strong>Acción sugerida:</strong> {rec.recommended_action}
                    </span>
                  </div>

                  {/* Controles de seguridad */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-400">
                    <span>
                      Datos revisados:{' '}
                      <strong className={sampleOk ? 'text-emerald-400' : 'text-amber-400'}>
                        {formatNumber(rec.current_sample)}
                      </strong>{' '}
                      (mínimo {formatNumber(rec.min_sample_required)})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-500" />
                      Espera antes de repetir: <strong>{rec.cooldown_hours}h</strong>
                      {rec.cooldown_until && (
                        <span className="text-slate-500">
                          (hasta {rec.cooldown_until})
                        </span>
                      )}
                    </span>
                    <span>
                      Aplica a: <strong className="text-slate-300">{rec.entity_ref}</strong>
                    </span>
                  </div>

                  {isBlocked && (
                    <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Pausada por seguridad: primero resuelve la alerta pendiente de{' '}
                        <strong>Prioridad 1 (Medición en TikTok)</strong> antes de tomar esta decisión.
                      </span>
                    </div>
                  )}
                </div>

                {/* Acciones rápidas: lado a lado táctil en móvil, columna en tablet/desktop */}
                <div className="grid grid-cols-2 sm:flex sm:flex-col items-stretch gap-2 shrink-0 w-full sm:w-auto sm:min-w-[152px]">
                  {rec.status === 'pending' ? (
                    <>
                      <button
                        disabled={isBlocked}
                        onClick={() => onChangeStatus(rec.id, 'applied')}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium transition-colors ${
                          isBlocked
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        Aplicar acción
                      </button>
                      <button
                        onClick={() => onChangeStatus(rec.id, 'dismissed')}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                      >
                        <XCircle className="h-3.5 w-3.5 shrink-0" />
                        Descartar
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => onChangeStatus(rec.id, 'pending')}
                      className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                      Reabrir
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {sorted.length === 0 && (
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-10 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-slate-500" />
            No hay recomendaciones en esta vista con los filtros seleccionados.
          </div>
        )}
      </div>
    </div>
  );
};
