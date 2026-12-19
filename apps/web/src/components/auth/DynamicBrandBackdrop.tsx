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
    desc: 'Ondas suaves orgánicas que respiran con los colores del logo',
  },
  'pulse-grid': {
    name: 'Pulso Energético',
    desc: 'Malla tecnológica con ondas radiales desde el centro de marca',
  },
  'floating-orbs': {
    name: 'Esferas Flotantes',
    desc: 'Burbuja cálida en gravedad cero que rodea el emblema',
  },
  'diagonal-beams': {
    name: 'Haces Diagonales',
    desc: 'Barrido de luz diagonal moderno con degradado corporativo',
  },
};

interface DynamicBrandBackdropProps {
  brand: ActiveLoginBrand;
}

/**
 * Fondo animado distinto para cada empresa según su `login_motion` y colores de marca.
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
            className="animate-eg-aurora-a absolute -top-28 -left-24 h-[520px] w-[520px] rounded-full blur-[120px] opacity-30 transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${p} 0%, ${s} 55%, transparent 75%)`,
            }}
          />
          <div
            className="animate-eg-aurora-b absolute -bottom-32 -right-24 h-[560px] w-[560px] rounded-full blur-[130px] opacity-25 transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${s} 0%, ${p} 55%, transparent 75%)`,
            }}
          />
          <div
            className="animate-eg-aurora-a absolute top-1/3 left-1/2 -translate-x-1/2 h-[320px] w-[620px] rounded-full blur-[110px] opacity-15"
            style={{
              background: `linear-gradient(90deg, ${p}, ${s})`,
            }}
          />
        </>
      )}

      {/* 2. PULSO ENERGÉTICO (Malla + ondas expansivas) */}
      {motion === 'pulse-grid' && (
        <>
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: `linear-gradient(to right, ${p}55 1px, transparent 1px), linear-gradient(to bottom, ${p}55 1px, transparent 1px)`,
              backgroundSize: '44px 44px',
              maskImage:
                'radial-gradient(ellipse 70% 65% at 50% 48%, black 30%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 70% 65% at 50% 48%, black 30%, transparent 100%)',
            }}
          />
          {[0, 1.5, 3].map((delay) => (
            <div
              key={delay}
              className="animate-eg-pulse-ring absolute top-1/2 left-1/2 h-80 w-80 rounded-full border-2"
              style={{
                borderColor: delay === 1.5 ? s : p,
                animationDelay: `${delay}s`,
              }}
            />
          ))}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full blur-[120px] opacity-20"
            style={{ background: `radial-gradient(circle, ${p}, ${s}, transparent)` }}
          />
        </>
      )}

      {/* 3. ESFERAS FLOTANTES */}
      {motion === 'floating-orbs' && (
        <>
          <div
            className="animate-eg-orb-a absolute top-[14%] left-[12%] h-64 w-64 rounded-full blur-[70px] opacity-30"
            style={{ background: `radial-gradient(circle, ${p}, transparent 72%)` }}
          />
          <div
            className="animate-eg-orb-b absolute bottom-[12%] right-[14%] h-72 w-72 rounded-full blur-[80px] opacity-30"
            style={{ background: `radial-gradient(circle, ${s}, transparent 72%)` }}
          />
          <div
            className="animate-eg-orb-b absolute top-[22%] right-[22%] h-40 w-40 rounded-full blur-[45px] opacity-25"
            style={{
              background: `linear-gradient(135deg, ${p}, ${s})`,
              animationDelay: '-3s',
            }}
          />
          <div
            className="animate-eg-orb-a absolute bottom-[22%] left-[22%] h-32 w-32 rounded-full blur-[40px] opacity-25"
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
            className="animate-eg-beam absolute -top-1/2 -left-1/4 h-[170%] w-64 blur-[75px]"
            style={{
              background: `linear-gradient(180deg, transparent, ${p}, transparent)`,
            }}
          />
          <div
            className="animate-eg-beam absolute -top-1/3 left-1/3 h-[170%] w-52 blur-[85px]"
            style={{
              background: `linear-gradient(180deg, transparent, ${s}, transparent)`,
              animationDelay: '-4.5s',
            }}
          />
          <div
            className="absolute bottom-0 right-0 h-80 w-80 rounded-full blur-[120px] opacity-20"
            style={{ background: `radial-gradient(circle, ${p}, transparent 70%)` }}
          />
        </>
      )}
    </div>
  );
};

interface CompanyBrandEmblemProps {
  brand: ActiveLoginBrand;
  size?: 'sm' | 'lg' | 'xl';
  shimmer?: boolean;
}

/**
 * Emblema animado de la empresa:
 * - Si hay `logo_url` (PNG/SVG/JPG), usa marco glass + drop-shadow alrededor de la silueta del logo.
 * - Si es EntonGrowth por defecto, renderiza el isotipo vectorial oficial.
 * - Si no hay imagen, renderiza iniciales sobre degradado de marca.
 */
export const CompanyBrandEmblem: React.FC<CompanyBrandEmblemProps> = ({
  brand,
  size = 'lg',
  shimmer = false,
}) => {
  const dim =
    size === 'xl'
      ? 'h-24 w-24 rounded-3xl'
      : size === 'lg'
        ? 'h-16 w-16 rounded-2xl'
        : 'h-10 w-10 rounded-xl';

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Halo dinámico sincronizado con la marca */}
      <div
        className="absolute -inset-2.5 rounded-3xl blur-xl opacity-45 transition-all duration-700"
        style={{
          background: `linear-gradient(135deg, ${brand.brand_primary}, ${brand.brand_secondary})`,
        }}
      />

      <div
        className={`animate-eg-logo relative ${dim} overflow-hidden flex items-center justify-center shadow-lg border transition-all duration-500 backdrop-blur-md`}
        style={{
          borderColor: `${brand.brand_primary}66`,
          background: brand.logo_url
            ? `linear-gradient(145deg, ${brand.brand_primary}18, ${brand.brand_secondary}18)`
            : `linear-gradient(135deg, ${brand.brand_primary}, ${brand.brand_secondary})`,
        }}
      >
        {brand.logo_url ? (
          <img
            src={brand.logo_url}
            alt={`Logo de ${brand.name}`}
            className="h-full w-full object-contain p-2"
            style={{
              filter: `drop-shadow(0 0 12px ${brand.brand_primary}85)`,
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

        {/* Destello diagonal metálico opcional (usado en Splash diagonal-beams) */}
        {shimmer && (
          <div
            className="animate-eg-shimmer pointer-events-none absolute inset-y-0 w-1/2"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
            }}
          />
        )}
      </div>
    </div>
  );
};
