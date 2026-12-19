import React, { useEffect, useState } from 'react';
import {
  ActiveLoginBrand,
  CompanyBrandEmblem,
  DynamicBrandBackdrop,
  LOGIN_MOTION_LABELS,
} from './DynamicBrandBackdrop';

interface BrandSplashLoaderProps {
  brand: ActiveLoginBrand;
  subtitle?: string;
  fadingOut?: boolean;
}

const LOADING_STEPS = [
  'Validando acceso seguro...',
  'Sincronizando métricas en vivo...',
  'Preparando tu panel...',
];

/**
 * Pantalla cinemática breve (~2.0s) de carga al iniciar sesión:
 * - Anillos orbitales contrarrotativos con cometas luminosos
 * - Ondas expansivas centradas perfectamente alrededor del logo
 * - Fondo cinético personalizado según la empresa
 */
export const BrandSplashLoader: React.FC<BrandSplashLoaderProps> = ({
  brand,
  subtitle,
  fadingOut = false,
}) => {
  const { brand_primary: p, brand_secondary: s, login_motion: motion } = brand;
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStepIdx(1), 650);
    const t2 = window.setTimeout(() => setStepIdx(2), 1350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-slate-950 text-slate-100 flex items-center justify-center overflow-hidden transition-all duration-350 ${
        fadingOut
          ? 'opacity-0 scale-105 pointer-events-none'
          : 'opacity-100 scale-100'
      }`}
    >
      <DynamicBrandBackdrop brand={brand} />

      <div className="animate-eg-splash-pop relative z-10 flex flex-col items-center text-center px-6 max-w-md">
        {/* Escenario cinético centrado alrededor del logo */}
        <div className="relative h-52 w-52 flex items-center justify-center">
          {/* Anillo orbital exterior con cometa luminoso (siempre en movimiento) */}
          <div className="animate-eg-spin-slow absolute inset-2 rounded-full border border-dashed opacity-55"
            style={{ borderColor: `${p}75` }}
          >
            <span
              className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full"
              style={{
                backgroundColor: p,
                boxShadow: `0 0 16px 3px ${p}`,
              }}
            />
          </div>

          {/* Segundo anillo contrarrotativo con estela secundaria */}
          <div
            className="animate-eg-spin-reverse absolute inset-6 rounded-full"
            style={{
              background: `conic-gradient(from 0deg, ${s}, transparent 42%, ${p}88 72%, transparent)`,
              maskImage: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), black calc(100% - 1.5px))',
              WebkitMaskImage:
                'radial-gradient(farthest-side, transparent calc(100% - 2.5px), black calc(100% - 1.5px))',
            }}
          />

          {/* Capa extra específica de cada estilo */}
          {motion === 'aurora' && (
            <div
              className="animate-eg-spin-slow absolute inset-4 rounded-full blur-lg opacity-55"
              style={{
                background: `conic-gradient(from 120deg, ${p}, ${s}, transparent 60%, ${p})`,
              }}
            />
          )}

          {motion === 'pulse-grid' && (
            <div className="absolute inset-0 flex items-center justify-center">
              {[0, 0.7, 1.4].map((delay) => (
                <div
                  key={delay}
                  className="animate-eg-shockwave absolute h-28 w-28 rounded-full border-2"
                  style={{
                    borderColor: delay === 0.7 ? s : p,
                    animationDelay: `${delay}s`,
                    animationDuration: '2.1s',
                  }}
                />
              ))}
            </div>
          )}

          {motion === 'floating-orbs' && (
            <div className="animate-eg-spin-reverse absolute inset-0">
              <span
                className="absolute top-3 right-6 h-3.5 w-3.5 rounded-full"
                style={{ backgroundColor: s, boxShadow: `0 0 18px 2px ${s}` }}
              />
              <span
                className="absolute bottom-4 left-6 h-3 w-3 rounded-full"
                style={{ backgroundColor: p, boxShadow: `0 0 16px 2px ${p}` }}
              />
            </div>
          )}

          <CompanyBrandEmblem
            brand={brand}
            size="xl"
            shimmer={motion === 'diagonal-beams' || motion === 'pulse-grid'}
          />
        </div>

        {/* Nombre de empresa + paso animado */}
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-100">
          {brand.name}
        </h2>
        <p className="mt-1 text-xs text-slate-400 min-h-[18px] transition-opacity duration-300">
          {subtitle ? `${subtitle} · ${LOADING_STEPS[stepIdx]}` : LOADING_STEPS[stepIdx]}
        </p>

        {/* Barra de progreso luminosa */}
        <div className="mt-5 h-1.5 w-60 rounded-full bg-slate-800/90 overflow-hidden p-[1px]">
          <div
            className="animate-eg-splash-bar h-full rounded-full relative"
            style={{
              background: `linear-gradient(90deg, ${p}, ${s})`,
              boxShadow: `0 0 16px ${p}`,
            }}
          />
        </div>

        <span
          className="mt-3 text-[10px] uppercase tracking-[0.22em] font-medium"
          style={{ color: p }}
        >
          {LOGIN_MOTION_LABELS[motion].name}
        </span>
      </div>
    </div>
  );
};
