import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  deltaLabel?: string;
  deltaPositive?: boolean;
  accent?: 'default' | 'emerald' | 'amber' | 'rose' | 'indigo';
  icon?: React.ReactNode;
}

const ACCENT_RING: Record<NonNullable<KpiCardProps['accent']>, string> = {
  default: 'border-slate-800/80',
  emerald: 'border-emerald-500/30',
  amber: 'border-amber-500/30',
  rose: 'border-rose-500/30',
  indigo: 'border-indigo-500/30',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  sublabel,
  deltaLabel,
  deltaPositive = true,
  accent = 'default',
  icon,
}) => {
  return (
    <div
      className={`rounded-xl bg-slate-900/85 border ${ACCENT_RING[accent]} p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0`}
    >
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <span className="text-[11px] sm:text-xs font-medium text-slate-400 truncate">
          {label}
        </span>
        {icon && <span className="text-slate-500 shrink-0">{icon}</span>}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 min-w-0">
        <p className="text-lg sm:text-2xl font-semibold tracking-tight text-slate-100 truncate">
          {value}
        </p>
        {deltaLabel && (
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] sm:text-xs font-medium px-1.5 py-0.5 rounded shrink-0 ${
              deltaPositive
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-rose-500/15 text-rose-300'
            }`}
          >
            {deltaPositive ? (
              <ArrowUpRight className="h-3 w-3 shrink-0" />
            ) : (
              <ArrowDownRight className="h-3 w-3 shrink-0" />
            )}
            {deltaLabel}
          </span>
        )}
      </div>
      {sublabel && (
        <p className="text-[11px] text-slate-500 leading-snug truncate" title={sublabel}>
          {sublabel}
        </p>
      )}
    </div>
  );
};
