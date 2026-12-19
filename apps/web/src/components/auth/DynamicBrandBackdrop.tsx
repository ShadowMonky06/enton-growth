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

const STARLIGHT_POINTS = [
  { left: '10%', top: '18%', size: 4, delay: '0s' },
  { left: '22%', top: '34%', size: 6, delay: '0.6s' },
  { left: '34%', top: '14%', size: 3, delay: '1.2s' },
  { left: '48%', top: '24%', size: 5, delay: '0.3s' },
  { left: '64%', top: '16%', size: 6, delay: '1.5s' },
  { left: '78%', top: '30%', size: 4, delay: '0.8s' },
  { left: '89%', top: '20%', size: 5, delay: '1.8s' },
  { left: '16%', top: '76%', size: 5, delay: '1.1s' },
  { left: '82%', top: '74%', size: 5, delay: '0.4s' },
];

const DIAGONAL_LASERS = [
  { top: '-10%', left: '8%', width: 260, delay: '0s', dur: '2.2s', primary: true },
  { top: '5%', left: '28%', width: 320, delay: '0.45s', dur: '2.7s', primary: false },
  { top: '-5%', left: '52%', width: 220, delay: '0.95s', dur: '2.1s', primary: true },
  { top: '18%', left: '-5%', width: 340, delay: '1.35s', dur: '2.9s', primary: false },
  { top: '36%', left: '15%', width: 280, delay: '0.25s', dur: '2.4s', primary: true },
  { top: '48%', left: '-10%', width: 300, delay: '1.75s', dur: '2.6s', primary: false },
  { top: '62%', left: '5%', width: 240, delay: '0.75s', dur: '2.3s', primary: true },
  { top: '-12%', left: '72%', width: 290, delay: '1.15s', dur: '2.5s', primary: false },
];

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
      {/* 1. AURORA LUMINOSA (Ondas SVG fluidas + cortinas aurora + estrellas titilantes) */}
      {motion === 'aurora' && (
        <>
          <div
            className="animate-eg-aurora-a absolute -top-28 -left-24 h-[540px] w-[540px] rounded-full blur-[110px] opacity-40"
            style={{
              background: `radial-gradient(circle, ${p} 0%, ${s} 55%, transparent 75%)`,
            }}
          />
          <div
            className="animate-eg-aurora-b absolute -bottom-32 -right-24 h-[580px] w-[580px] rounded-full blur-[120px] opacity-35"
            style={{
              background: `radial-gradient(circle, ${s} 0%, ${p} 55%, transparent 75%)`,
            }}
          />

          {/* Cintas de ondas fluidas en movimiento continuo */}
          <div className="absolute inset-x-0 top-[24%] h-72 overflow-hidden opacity-60">
            <svg
              viewBox="0 0 1440 240"
              preserveAspectRatio="none"
              className="animate-eg-wave-fast h-full w-[200%]"
            >
              <defs>
                <linearGradient id="eg-aurora-wave-1" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={p} stopOpacity="0.1" />
                  <stop offset="30%" stopColor={p} stopOpacity="0.85" />
                  <stop offset="65%" stopColor={s} stopOpacity="0.85" />
                  <stop offset="100%" stopColor={p} stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <path
                d="M0,120 C180,30 360,210 540,120 C720,30 900,210 1080,120 C1260,30 1350,180 1440,120"
                fill="none"
                stroke="url(#eg-aurora-wave-1)"
                strokeWidth="3.5"
                style={{ filter: `drop-shadow(0 0 14px ${p})` }}
              />
              <path
                d="M0,150 C200,220 380,60 580,150 C780,230 960,60 1160,150 C1300,200 1380,110 1440,150"
                fill="none"
                stroke="url(#eg-aurora-wave-1)"
                strokeWidth="2"
                strokeOpacity="0.65"
                style={{ filter: `drop-shadow(0 0 10px ${s})` }}
              />
            </svg>
          </div>

          <div className="absolute inset-x-0 bottom-[10%] h-64 overflow-hidden opacity-45">
            <svg
              viewBox="0 0 1440 240"
              preserveAspectRatio="none"
              className="animate-eg-wave-slow h-full w-[200%]"
            >
              <path
                d="M0,110 C220,20 440,200 660,110 C880,20 1100,200 1320,110 C1380,85 1410,100 1440,110"
                fill="none"
                stroke={s}
                strokeWidth="3"
                style={{ filter: `drop-shadow(0 0 16px ${s})` }}
              />
            </svg>
          </div>

          {/* Destellos estelares titilantes */}
          {STARLIGHT_POINTS.map((st, idx) => (
            <span
              key={idx}
              className="animate-eg-twinkle absolute rounded-full"
              style={{
                left: st.left,
                top: st.top,
                width: `${st.size}px`,
                height: `${st.size}px`,
                backgroundColor: idx % 2 === 0 ? p : s,
                boxShadow: `0 0 14px 3px ${idx % 2 === 0 ? p : s}`,
                animationDelay: st.delay,
              }}
            />
          ))}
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

      {/* 3. ESFERAS FLOTANTES (Sistema orbital 3D + esferas plasma vivas) */}
      {motion === 'floating-orbs' && (
        <>
          <div
            className="animate-eg-orb-a absolute top-[8%] left-[8%] h-72 w-72 rounded-full blur-[75px] opacity-35"
            style={{ background: `radial-gradient(circle, ${p}, transparent 70%)` }}
          />
          <div
            className="animate-eg-orb-b absolute bottom-[8%] right-[10%] h-80 w-80 rounded-full blur-[85px] opacity-35"
            style={{ background: `radial-gradient(circle, ${s}, transparent 70%)` }}
          />

          {/* Triple sistema orbital 3D centrado girando alrededor del centro */}
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ perspective: '900px' }}
          >
            <div
              className="animate-eg-orbit-a absolute h-[420px] w-[420px] rounded-full border"
              style={{ borderColor: `${p}55`, boxShadow: `0 0 24px ${p}25` }}
            >
              <span
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full"
                style={{ backgroundColor: p, boxShadow: `0 0 22px 5px ${p}` }}
              />
              <span
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full"
                style={{ backgroundColor: s, boxShadow: `0 0 16px 3px ${s}` }}
              />
            </div>

            <div
              className="animate-eg-orbit-b absolute h-[520px] w-[520px] rounded-full border"
              style={{ borderColor: `${s}45` }}
            >
              <span
                className="absolute top-1/2 -right-2.5 -translate-y-1/2 h-4 w-4 rounded-full"
                style={{ backgroundColor: s, boxShadow: `0 0 22px 4px ${s}` }}
              />
              <span
                className="absolute top-1/2 -left-2 -translate-y-1/2 h-3 w-3 rounded-full"
                style={{ backgroundColor: p, boxShadow: `0 0 14px 3px ${p}` }}
              />
            </div>

            <div
              className="animate-eg-orbit-c absolute h-[310px] w-[310px] rounded-full border border-dashed"
              style={{ borderColor: `${p}40` }}
            >
              <span
                className="absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full"
                style={{ backgroundColor: '#ffffff', boxShadow: `0 0 18px 4px ${p}` }}
              />
            </div>
          </div>
        </>
      )}

      {/* 4. HACES DIAGONALES (Lluvia láser hipervelocidad + haces volumétricos) */}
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
              animationDelay: '-3.8s',
            }}
          />

          {/* 8 rayos diagonales a hipervelocidad cruzando toda la pantalla */}
          {DIAGONAL_LASERS.map((beam, idx) => {
            const col = beam.primary ? p : s;
            return (
              <div
                key={idx}
                className="animate-eg-laser absolute h-[2.5px] rounded-full"
                style={{
                  top: beam.top,
                  left: beam.left,
                  width: `${beam.width}px`,
                  animationDelay: beam.delay,
                  animationDuration: beam.dur,
                  background: `linear-gradient(90deg, transparent 0%, ${col} 65%, #ffffff 100%)`,
                  boxShadow: `0 0 16px 2px ${col}`,
                }}
              />
            );
          })}

          <div
            className="animate-eg-aurora-b absolute bottom-0 right-0 h-96 w-96 rounded-full blur-[120px] opacity-30"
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
