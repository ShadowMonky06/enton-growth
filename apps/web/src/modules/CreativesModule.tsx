import React, { useState } from 'react';
import { Edit3, Film, Save, Tag } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  formatChannelLabel,
  formatCurrency,
  formatPercent,
  formatRoas,
} from '../lib/formatters';
import { AdCampaignAd, CreativeTag, Product } from '../types/domain';

interface CreativesModuleProps {
  ads: AdCampaignAd[];
  products: Product[];
  onUpdateAdTag: (adId: string, tag: CreativeTag) => void;
  onUpdateAdNotes: (adId: string, notes: string) => void;
}

const TAG_META: Record<
  CreativeTag,
  { label: string; variant: 'emerald' | 'amber' | 'rose' | 'indigo' | 'sky' }
> = {
  winner: { label: 'Ganador', variant: 'emerald' },
  scale: { label: 'Subir presupuesto', variant: 'indigo' },
  testing: { label: 'En prueba', variant: 'sky' },
  fatigue: { label: 'Desgastado', variant: 'amber' },
  pause: { label: 'Pausar', variant: 'rose' },
};

const FORMAT_LABELS: Record<AdCampaignAd['creative_format'], string> = {
  'UGC Video': 'Video de Cliente',
  'Static Carousel': 'Carrusel de Fotos',
  'Founder Story': 'Historia del Fundador',
  'Before/After': 'Antes y Después',
  'Demo 15s': 'Demo Rápida (15s)',
};

const ALL_TAGS: CreativeTag[] = ['winner', 'scale', 'testing', 'fatigue', 'pause'];

export const CreativesModule: React.FC<CreativesModuleProps> = ({
  ads,
  products,
  onUpdateAdTag,
  onUpdateAdNotes,
}) => {
  const [selectedTagFilter, setSelectedTagFilter] = useState<CreativeTag | 'ALL'>('ALL');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const filteredAds =
    selectedTagFilter === 'ALL'
      ? ads
      : ads.filter((a) => a.tag === selectedTagFilter);

  const startEditNote = (ad: AdCampaignAd) => {
    setEditingNoteId(ad.id);
    setDraftNote(ad.notes);
  };

  const saveNote = (adId: string) => {
    onUpdateAdNotes(adId, draftNote);
    setEditingNoteId(null);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
            Anuncios, Videos y Notas del Equipo
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Compara qué anuncios atraen más atención, generan más ventas y clasifícalos con etiquetas y comentarios para tu equipo.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0 lg:flex-wrap max-w-full">
          <button
            onClick={() => setSelectedTagFilter('ALL')}
            className={`px-3 py-1.5 sm:py-1 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
              selectedTagFilter === 'ALL'
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            Todos ({ads.length})
          </button>
          {ALL_TAGS.map((tag) => {
            const count = ads.filter((a) => a.tag === tag).length;
            return (
              <button
                key={tag}
                onClick={() => setSelectedTagFilter(tag)}
                className={`px-3 py-1.5 sm:py-1 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                  selectedTagFilter === tag
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {TAG_META[tag].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filteredAds.length === 0 ? (
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-8 sm:p-10 text-center text-sm text-slate-400">
          No hay anuncios que coincidan con los filtros actuales.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredAds.map((ad) => {
            const product = products.find((p) => p.id === ad.product_id);
            const ctr = ad.impressions > 0 ? (ad.clicks / ad.impressions) * 100 : 0;
            const hookRate =
              ad.impressions > 0 && ad.video_3s_views > 0
                ? (ad.video_3s_views / ad.impressions) * 100
                : null;
            const holdRate =
              ad.video_3s_views > 0 && ad.thruplays > 0
                ? (ad.thruplays / ad.video_3s_views) * 100
                : null;
            const cpa = ad.purchases > 0 ? ad.spend / ad.purchases : 0;
            const roas = ad.spend > 0 ? ad.attributed_revenue / ad.spend : 0;

            return (
              <div
                key={ad.id}
                className="rounded-xl bg-slate-900/85 border border-slate-800/80 overflow-hidden flex flex-col justify-between"
              >
                {/* Header visual del creativo */}
                <div
                  className={`p-4 ${ad.thumbnail_accent} border-b border-slate-800/80`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
                      <Film className="h-3.5 w-3.5" />
                      <span>{FORMAT_LABELS[ad.creative_format]}</span>
                      <span className="text-slate-400">· {formatChannelLabel(ad.channel)}</span>
                    </div>
                    <StatusBadge
                      label={TAG_META[ad.tag].label}
                      variant={TAG_META[ad.tag].variant}
                    />
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-slate-100 truncate">
                    {ad.ad_name}
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Enfoque comercial: {ad.angle}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">
                    {ad.campaign_name} · {product?.name ?? ad.product_id}
                  </p>
                </div>

                {/* Métricas */}
                <div className="p-3.5 sm:p-4 space-y-3.5 sm:space-y-4 flex-1 flex flex-col justify-between">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2">
                      <p className="text-[10px] text-slate-400">Atención (3s)</p>
                      <p className="text-xs font-semibold text-slate-100 mt-0.5">
                        {hookRate !== null ? formatPercent(hookRate) : 'N/A'}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2">
                      <p className="text-[10px] text-slate-400">Retención Video</p>
                      <p className="text-xs font-semibold text-slate-100 mt-0.5">
                        {holdRate !== null ? formatPercent(holdRate) : 'N/A'}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2">
                      <p className="text-[10px] text-slate-400">Tasa de Clics</p>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          ctr < ad.prev_7d_ctr * 0.85
                            ? 'text-amber-400'
                            : 'text-slate-100'
                        }`}
                      >
                        {formatPercent(ctr, 2)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2">
                      <p className="text-[10px] text-slate-400">Costo / Venta</p>
                      <p className="text-xs font-semibold text-slate-100 mt-0.5">
                        {formatCurrency(cpa, 2)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2">
                      <p className="text-[10px] text-slate-400">Ventas</p>
                      <p className="text-xs font-semibold text-emerald-300 mt-0.5">
                        {formatCurrency(ad.attributed_revenue)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2">
                      <p className="text-[10px] text-slate-400">Retorno</p>
                      <p className="text-xs font-semibold text-indigo-300 mt-0.5">
                        {formatRoas(roas)}
                      </p>
                    </div>
                  </div>

                  {/* Selector de etiqueta */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Tag className="h-3 w-3" /> Estado del anuncio:
                    </span>
                    <select
                      aria-label={`Etiqueta para ${ad.ad_name}`}
                      value={ad.tag}
                      onChange={(e) =>
                        onUpdateAdTag(ad.id, e.target.value as CreativeTag)
                      }
                      className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      {ALL_TAGS.map((t) => (
                        <option key={t} value={t}>
                          {TAG_META[t].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Notas editables */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-400">
                        Notas y aprendizajes
                      </span>
                      {editingNoteId !== ad.id ? (
                        <button
                          onClick={() => startEditNote(ad)}
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                        >
                          <Edit3 className="h-3 w-3" /> Editar
                        </button>
                      ) : (
                        <button
                          onClick={() => saveNote(ad.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300"
                        >
                          <Save className="h-3 w-3" /> Guardar
                        </button>
                      )}
                    </div>
                    {editingNoteId === ad.id ? (
                      <textarea
                        rows={2}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        className="w-full rounded-lg bg-slate-950 border border-indigo-500/50 p-2 text-xs text-slate-200 focus:outline-none"
                      />
                    ) : (
                      <p className="text-xs text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5 leading-relaxed">
                        {ad.notes}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
