import React from 'react';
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

/**
 * Pantalla breve de carga (~1.15s) al iniciar sesión:
 * muestra el logo de la empresa ejecutando una animación exclusiva según `brand.login_motion`
 * mientras en segundo plano se cargan sus métricas reales desde Cloudflare D1.
 */
export const BrandSplashLoader: React.FC<BrandSplashLoaderProps> = ({
  brand,
  subtitle,
  fadingOut = false,
}) => {
  const { brand_primary: p, brand_secondary: s, login_motion: motion } = brand;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-slate-950 text-slate-100 flex items-center justify-center overflow-hidden transition-all duration-300 ${
        fadingOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <DynamicBrandBackdrop brand={brand} />

      <div className="animate-eg-splash-pop relative z-10 flex flex-col items-center text-center px-6 max-w-md">
        {/* Escenario de animación alrededor del logo según el estilo de la empresa */}
        <div className="relative h-44 w-44 flex items-center justify-center">
          {/* 1. AURORA: aro cónico giratorio luminoso abrazando el logo */}
          {motion === 'aurora' && (
            <>
              <div
                className="animate-eg-spin-slow absolute inset-3 rounded-full blur-md opacity-70"
                style={{
                  background: `conic-gradient(from 0deg, ${p}, ${s}, transparent 65%, ${p})`,
                }}
              />
              <div className="absolute inset-5 rounded-full bg-slate-950/85 backdrop-blur-sm" />
            </>
          )}

          {/* 2. PULSE-GRID: anillos radar disparándose desde el logo */}
          {motion === 'pulse-grid' && (
            <>
              {[0, 0.45, 0.9].map((delay) => (
                <div
                  key={delay}
                  className="animate-eg-pulse-ring absolute top-1/2 left-1/2 h-24 w-24 rounded-full border-2"
                  style={{
                    borderColor: delay === 0.45 ? s : p,
                    animationDelay: `${delay}s`,
                    animationDuration: '2.1s',
                  }}
                />
              ))}
            </>
          )}

          {/* 3. FLOATING-ORBS: 3 esferas con los colores del logo orbitando */}
          {motion === 'floating-orbs' && (
            <div className="animate-eg-spin-slow absolute inset-1">
              <span
                className="absolute top-1 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full blur-[1px] shadow-lg"
                style={{ backgroundColor: p, boxShadow: `0 0 18px ${p}` }}
              />
              <span
                className="absolute bottom-3 left-4 h-3.5 w-3.5 rounded-full blur-[1px]"
                style={{ backgroundColor: s, boxShadow: `0 0 16px ${s}` }}
              />
              <span
                className="absolute bottom-3 right-4 h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: p, boxShadow: `0 0 12px ${p}` }}
              />
            </div>
          )}

          {/* 4. DIAGONAL-BEAMS: marco luminoso + destello diagonal metálico sobre el logo */}
          {motion === 'diagonal-beams' && (
            <div
              className="absolute inset-6 rounded-[2rem] border opacity-55"
              style={{
                borderColor: `${p}70`,
                boxShadow: `0 0 40px ${p}35, inset 0 0 24px ${s}25`,
              }}
            />
          )}

          <CompanyBrandEmblem
            brand={brand}
            size="xl"
            shimmer={motion === 'diagonal-beams'}
          />
        </div>

        {/* Nombre de empresa + mensaje de carga */}
        <h2 className="mt-2 text-lg font-semibold tracking-tight text-slate-100">
          {brand.name}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          {subtitle ||
            (brand.isDefaultEnton
              ? 'Preparando tu espacio de trabajo...'
              : `Preparando el panel de ${brand.name}...`)}
        </p>

        {/* Barra de progreso suave con colores extraídos del logo */}
        <div className="mt-5 h-1.5 w-52 rounded-full bg-slate-800/90 overflow-hidden">
          <div
            className="animate-eg-splash-bar h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${p}, ${s})`,
            }}
          />
        </div>

        <span className="mt-3 text-[10px] uppercase tracking-widest text-slate-500">
          {LOGIN_MOTION_LABELS[motion].name}
        </span>
      </div>
    </div>
  );
};
