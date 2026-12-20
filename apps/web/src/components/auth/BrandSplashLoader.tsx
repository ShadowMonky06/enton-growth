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

      <div className="animate-eg-splash-pop relative z-10 flex flex-col items-center text-center px-4 sm:px-6 max-w-md w-full">
        {/* Escenario cinético centrado alrededor del logo */}
        <div className="relative h-44 w-44 sm:h-52 sm:w-52 flex items-center justify-center">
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

          {/* Capa extra específica de alto impacto visual para cada dinamismo */}
          {motion === 'aurora' && (
            <>
              <div
                className="animate-eg-spin-slow absolute inset-1 rounded-full blur-xl opacity-75"
                style={{
                  background: `conic-gradient(from 90deg, ${p}, ${s}, #ffffff66, ${p})`,
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                {[0, 0.9].map((delay) => (
                  <div
                    key={delay}
                    className="animate-eg-shockwave absolute h-32 w-32 rounded-full border"
                    style={{
                      borderColor: delay === 0 ? p : s,
                      boxShadow: `0 0 22px ${delay === 0 ? p : s}`,
                      animationDelay: `${delay}s`,
                      animationDuration: '2.4s',
                    }}
                  />
                ))}
              </div>
            </>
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
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ perspective: '600px' }}
            >
              <div
                className="animate-eg-orbit-a absolute h-48 w-48 rounded-full border-2"
                style={{ borderColor: `${p}aa`, boxShadow: `0 0 18px ${p}55` }}
              >
                <span
                  className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full"
                  style={{ backgroundColor: p, boxShadow: `0 0 18px 4px ${p}` }}
                />
              </div>
              <div
                className="animate-eg-orbit-b absolute h-48 w-48 rounded-full border-2"
                style={{ borderColor: `${s}aa`, boxShadow: `0 0 18px ${s}55` }}
              >
                <span
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full"
                  style={{ backgroundColor: s, boxShadow: `0 0 18px 4px ${s}` }}
                />
              </div>
            </div>
          )}

          {motion === 'diagonal-beams' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="animate-eg-diamond absolute h-36 w-36 rounded-3xl border-2"
                style={{
                  borderColor: `${p}cc`,
                  boxShadow: `0 0 28px ${p}66, inset 0 0 20px ${s}33`,
                }}
              />
              <div
                className="animate-eg-diamond absolute h-44 w-44 rounded-3xl border"
                style={{
                  borderColor: `${s}88`,
                  animationDelay: '-2.6s',
                }}
              />
            </div>
          )}

          <CompanyBrandEmblem
            brand={brand}
            size="xl"
            shimmer
          />
        </div>

        {/* Nombre de empresa + paso animado */}
        <h2 className="mt-1 text-lg sm:text-xl font-semibold tracking-tight text-slate-100">
          {brand.name}
        </h2>
        <p className="mt-1 text-xs text-slate-400 min-h-[18px] transition-opacity duration-300">
          {subtitle ? `${subtitle} · ${LOADING_STEPS[stepIdx]}` : LOADING_STEPS[stepIdx]}
        </p>

        {/* Barra de progreso luminosa */}
        <div className="mt-5 h-1.5 w-52 sm:w-60 rounded-full bg-slate-800/90 overflow-hidden p-[1px]">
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
