import React from 'react';
import { LoginMotionStyle } from '../../types/domain';

export interface ActiveLoginBrand {
  isDefaultEnton: boolean;
  name: string;
  initials: string;
  industry: string;
  logo_url: string | null;
  brand_primary: string;
  brand_secondary: string;
  login_motion: LoginMotionStyle;
  tagline: string;
}

export const DEFAULT_ENTON_BRAND: ActiveLoginBrand = {
  isDefaultEnton: true,
  name: 'EntonGrowth',
  initials: 'EG',
  industry: 'Plataforma Multi-Empresa',
  logo_url: null,
  brand_primary: '#6366f1',
  brand_secondary: '#8b5cf6',
  login_motion: 'diagonal-beams',
  tagline: 'Analítica de ventas digitales, atribución y crecimiento',
};

export const LOGIN_MOTION_LABELS: Record<
  LoginMotionStyle,
  { name: string; desc: string }
> = {
  aurora: {
    name: 'Aurora Luminosa',
    desc: 'Ondas fluidas y partículas luminosas con los colores del logo',
  },
  'pulse-grid': {
    name: 'Pulso Energético',
    desc: 'Malla en movimiento, haces de datos y ondas expansivas centradas',
  },
  'floating-orbs': {
    name: 'Esferas Flotantes',
    desc: 'Esferas luminosas en gravedad cero y partículas ascendentes',
  },
  'diagonal-beams': {
    name: 'Haces Diagonales',
    desc: 'Haces de luz diagonales cinemáticos con reflejo corporativo',
  },
};

const AMBIENT_PARTICLES = [
  { left: '14%', top: '72%', size: 5, delay: '0s', dur: '4.2s' },
  { left: '26%', top: '82%', size: 4, delay: '0.9s', dur: '3.8s' },
  { left: '38%', top: '68%', size: 6, delay: '1.7s', dur: '4.6s' },
  { left: '54%', top: '85%', size: 4, delay: '0.4s', dur: '3.9s' },
  { left: '66%', top: '74%', size: 5, delay: '1.3s', dur: '4.4s' },
  { left: '78%', top: '80%', size: 6, delay: '2.1s', dur: '4.1s' },
  { left: '88%', top: '70%', size: 4, delay: '0.7s', dur: '3.7s' },
];

interface DynamicBrandBackdropProps {
  brand: ActiveLoginBrand;
}

/**
 * Fondo cinético animado distinto para cada empresa según `login_motion` y su paleta.
 */
export const DynamicBrandBackdrop: React.FC<DynamicBrandBackdropProps> = ({
  brand,
}) => {
  const { brand_primary: p, brand_secondary: s, login_motion: motion } = brand;

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 transition-opacity duration-700"
      aria-hidden="true"
    >
      {/* 1. AURORA LUMINOSA */}
      {motion === 'aurora' && (
        <>
          <div
            className="animate-eg-aurora-a absolute -top-28 -left-24 h-[540px] w-[540px] rounded-full blur-[120px] opacity-35"
            style={{
              background: `radial-gradient(circle, ${p} 0%, ${s} 55%, transparent 75%)`,
            }}
          />
          <div
            className="animate-eg-aurora-b absolute -bottom-32 -right-24 h-[580px] w-[580px] rounded-full blur-[130px] opacity-30"
            style={{
              background: `radial-gradient(circle, ${s} 0%, ${p} 55%, transparent 75%)`,
            }}
          />
          <div
            className="animate-eg-aurora-a absolute top-1/3 left-1/2 -translate-x-1/2 h-[320px] w-[680px] rounded-full blur-[110px] opacity-20"
            style={{ background: `linear-gradient(90deg, ${p}, ${s})` }}
          />
        </>
      )}

      {/* 2. PULSO ENERGÉTICO (Malla en desplazamiento + haces de luz + ondas centradas) */}
      {motion === 'pulse-grid' && (
        <>
          <div
            className="animate-eg-grid-scroll absolute inset-0 opacity-[0.22]"
            style={{
              backgroundImage: `linear-gradient(to right, ${p}66 1px, transparent 1px), linear-gradient(to bottom, ${p}66 1px, transparent 1px)`,
              backgroundSize: '48px 48px',
              maskImage:
                'radial-gradient(ellipse 75% 70% at 50% 50%, black 25%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 75% 70% at 50% 50%, black 25%, transparent 100%)',
            }}
          />

          {/* Haces de energía desplazándose horizontalmente */}
          {[
            { top: '22%', delay: '0s', color: p },
            { top: '50%', delay: '1.3s', color: s },
            { top: '76%', delay: '2.4s', color: p },
          ].map((line, i) => (
            <div
              key={i}
              className="animate-eg-streak-x absolute left-0 h-[2px] w-56 rounded-full blur-[0.5px]"
              style={{
                top: line.top,
                animationDelay: line.delay,
                background: `linear-gradient(90deg, transparent, ${line.color}, transparent)`,
                boxShadow: `0 0 12px ${line.color}`,
              }}
            />
          ))}

          {/* Ondas expansivas perfectamente centradas (flex wrapper) */}
          <div className="absolute inset-0 flex items-center justify-center">
            {[0, 1.05, 2.1].map((delay) => (
              <div
                key={delay}
                className="animate-eg-shockwave absolute h-72 w-72 rounded-full border"
                style={{
                  borderColor: delay === 1.05 ? `${s}99` : `${p}99`,
                  boxShadow: `0 0 24px ${delay === 1.05 ? s : p}33`,
                  animationDelay: `${delay}s`,
                }}
              />
            ))}
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="h-[420px] w-[420px] rounded-full blur-[130px] opacity-25"
              style={{
                background: `radial-gradient(circle, ${p}, ${s}, transparent 72%)`,
              }}
            />
          </div>
        </>
      )}

      {/* 3. ESFERAS FLOTANTES */}
      {motion === 'floating-orbs' && (
        <>
          <div
            className="animate-eg-orb-a absolute top-[10%] left-[10%] h-72 w-72 rounded-full blur-[70px] opacity-35"
            style={{ background: `radial-gradient(circle, ${p}, transparent 70%)` }}
          />
          <div
            className="animate-eg-orb-b absolute bottom-[10%] right-[12%] h-80 w-80 rounded-full blur-[80px] opacity-35"
            style={{ background: `radial-gradient(circle, ${s}, transparent 70%)` }}
          />
          <div
            className="animate-eg-orb-b absolute top-[20%] right-[18%] h-44 w-44 rounded-full blur-[45px] opacity-30"
            style={{
              background: `linear-gradient(135deg, ${p}, ${s})`,
              animationDelay: '-3s',
            }}
          />
          <div
            className="animate-eg-orb-a absolute bottom-[20%] left-[18%] h-36 w-36 rounded-full blur-[40px] opacity-30"
            style={{
              background: `linear-gradient(135deg, ${s}, ${p})`,
              animationDelay: '-5s',
            }}
          />
        </>
      )}

      {/* 4. HACES DIAGONALES */}
      {motion === 'diagonal-beams' && (
        <>
          <div
            className="animate-eg-beam absolute -top-1/2 -left-1/4 h-[180%] w-72 blur-[75px]"
            style={{
              background: `linear-gradient(180deg, transparent, ${p}, transparent)`,
            }}
          />
          <div
            className="animate-eg-beam absolute -top-1/3 left-1/3 h-[180%] w-60 blur-[85px]"
            style={{
              background: `linear-gradient(180deg, transparent, ${s}, transparent)`,
              animationDelay: '-4s',
            }}
          />
          <div
            className="animate-eg-aurora-b absolute bottom-0 right-0 h-96 w-96 rounded-full blur-[120px] opacity-25"
            style={{ background: `radial-gradient(circle, ${p}, transparent 70%)` }}
          />
        </>
      )}

      {/* Partículas ambientales sutiles presentes en todos los modos */}
      {AMBIENT_PARTICLES.map((pt, idx) => (
        <span
          key={idx}
          className="animate-eg-particle absolute rounded-full"
          style={{
            left: pt.left,
            top: pt.top,
            width: `${pt.size}px`,
            height: `${pt.size}px`,
            backgroundColor: idx % 2 === 0 ? p : s,
            boxShadow: `0 0 12px ${idx % 2 === 0 ? p : s}`,
            animationDelay: pt.delay,
            animationDuration: pt.dur,
          }}
        />
      ))}
    </div>
  );
};

interface CompanyBrandEmblemProps {
  brand: ActiveLoginBrand;
  size?: 'sm' | 'lg' | 'xl';
  shimmer?: boolean;
}

/**
 * Emblema circular/limpio sin "cuadrado dentro de cuadrado":
 * - Si el logo tiene fondo transparente (recortado automáticamente o PNG), flota con
 *   aura luminosa sobre un medallón circular glass.
 * - Si el logo es cuadrado opaco, `rounded-full overflow-hidden object-cover` recorta
 *   sus esquinas suavemente al círculo sin bordes internos rectos.
 */
export const CompanyBrandEmblem: React.FC<CompanyBrandEmblemProps> = ({
  brand,
  size = 'lg',
  shimmer = false,
}) => {
  const isPngData =
    Boolean(brand.logo_url) &&
    (brand.logo_url!.startsWith('data:image/png') ||
      brand.logo_url!.startsWith('data:image/svg') ||
      brand.logo_url!.toLowerCase().endsWith('.png') ||
      brand.logo_url!.toLowerCase().endsWith('.svg'));

  const dim =
    size === 'xl'
      ? 'h-28 w-28'
      : size === 'lg'
        ? 'h-16 w-16'
        : 'h-10 w-10';

  const shapeClass = brand.isDefaultEnton ? 'rounded-[26%]' : 'rounded-full';

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Halo dinámico sincronizado con la marca */}
      <div
        className={`absolute -inset-3 ${shapeClass} blur-xl opacity-50 transition-all duration-700`}
        style={{
          background: `radial-gradient(circle, ${brand.brand_primary}, ${brand.brand_secondary}, transparent 75%)`,
        }}
      />

      <div
        className={`animate-eg-logo relative ${dim} ${shapeClass} overflow-hidden flex items-center justify-center shadow-2xl border-2 transition-all duration-500 backdrop-blur-md`}
        style={{
          borderColor: `${brand.brand_primary}88`,
          boxShadow: `0 0 28px ${brand.brand_primary}44, inset 0 0 18px ${brand.brand_secondary}22`,
          background: brand.logo_url
            ? isPngData
              ? `radial-gradient(circle at 35% 30%, ${brand.brand_primary}28, rgba(15, 23, 42, 0.82) 78%)`
              : '#0f172a'
            : `linear-gradient(135deg, ${brand.brand_primary}, ${brand.brand_secondary})`,
        }}
      >
        {brand.logo_url ? (
          <img
            src={brand.logo_url}
            alt={`Logo de ${brand.name}`}
            className={
              isPngData
                ? 'h-[82%] w-[82%] object-contain'
                : 'h-full w-full object-cover rounded-full'
            }
            style={{
              filter: `drop-shadow(0 0 14px ${brand.brand_primary}99)`,
            }}
          />
        ) : brand.isDefaultEnton ? (
          <svg
            viewBox="0 0 128 128"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full"
          >
            <rect width="128" height="128" fill="#101018" />
            <path
              d="M36 53 H52 C56 53 58 51 60 47 L63 42 C65 39 67 38 71 38 H86"
              stroke="#9A96FF"
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="88" cy="38" r="9.5" fill="#8B86FF" />
            <path
              d="M58 64 H79"
              stroke="#8B86FF"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            <circle cx="81" cy="64" r="9.5" fill="#7B74FF" />
            <path
              d="M40 75 H54 C58 75 60 77 62 81 L65 86 C67 89 69 90 73 90 H86"
              stroke="#7B74FF"
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="88" cy="90" r="9.5" fill="#6366F1" />
          </svg>
        ) : (
          <span
            className={`font-bold text-white tracking-tight ${
              size === 'xl' ? 'text-3xl' : size === 'lg' ? 'text-xl' : 'text-xs'
            }`}
          >
            {brand.initials}
          </span>
        )}

        {/* Destello diagonal metálico opcional */}
        {shimmer && (
          <div
            className="animate-eg-shimmer pointer-events-none absolute inset-y-0 w-1/2"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent)',
            }}
          />
        )}
      </div>
    </div>
  );
};
