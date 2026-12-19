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
      className={`rounded-xl bg-slate-900/85 border ${ACCENT_RING[accent]} p-4 flex flex-col justify-between gap-2`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        {icon && <span className="text-slate-500">{icon}</span>}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-2xl font-semibold tracking-tight text-slate-100">
          {value}
        </p>
        {deltaLabel && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded ${
              deltaPositive
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-rose-500/15 text-rose-300'
            }`}
          >
            {deltaPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {deltaLabel}
          </span>
        )}
      </div>
      {sublabel && <p className="text-[11px] text-slate-500">{sublabel}</p>}
    </div>
  );
};
