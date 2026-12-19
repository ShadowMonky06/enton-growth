import React, { useState } from 'react';
import {
  ArrowRight,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { AppUser, Tenant } from '../../types/domain';
import { EntonLogo } from '../common/EntonLogo';
import { StatusBadge } from '../common/StatusBadge';

const REMEMBERED_ACCOUNTS_KEY = 'enton-growth-remembered-accounts';

interface RememberedAccount {
  email: string;
  name: string;
  role_label: string;
  tenant_name: string | null;
  is_agency: boolean;
  accentColor: string;
  initials: string;
}

function loadRememberedAccounts(): RememberedAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMEMBERED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RememberedAccount[]) : [];
  } catch {
    return [];
  }
}

function saveRememberedAccounts(list: RememberedAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignorar errores de cuota de localStorage
  }
}

interface LoginScreenProps {
  users: AppUser[];
  tenants: Tenant[];
  theme: 'dark' | 'light';
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onLogin: (user: AppUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  tenants,
  theme,
  onToggleTheme,
  onLogin,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberAccount, setRememberAccount] = useState(true);
  const [rememberedAccounts, setRememberedAccounts] = useState<
    RememberedAccount[]
  >(() => loadRememberedAccounts());
  const [error, setError] = useState<string | null>(null);

  const persistAccountIfRequested = (user: AppUser) => {
    if (!rememberAccount) return;
    const tenant = tenants.find((t) => t.id === user.tenant_id);
    const isAgency = user.role === 'AGENCY_ADMIN';
    const entry: RememberedAccount = {
      email: user.email,
      name: user.name,
      role_label: user.role_label,
      tenant_name: isAgency ? 'Vista de Agencia' : tenant?.name ?? 'Empresa',
      is_agency: isAgency,
      accentColor: isAgency ? 'bg-indigo-600' : tenant?.accentColor ?? 'bg-slate-700',
      initials: tenant?.initials ?? user.name.slice(0, 2).toUpperCase(),
    };
    const next = [
      entry,
      ...rememberedAccounts.filter(
        (a) => a.email.toLowerCase() !== user.email.toLowerCase()
      ),
    ].slice(0, 5);
    setRememberedAccounts(next);
    saveRememberedAccounts(next);
  };

  const handleRemoveRemembered = (targetEmail: string) => {
    const next = rememberedAccounts.filter(
      (a) => a.email.toLowerCase() !== targetEmail.toLowerCase()
    );
    setRememberedAccounts(next);
    saveRememberedAccounts(next);
  };

  const handleSelectRemembered = (acc: RememberedAccount) => {
    const found = users.find(
      (u) => u.email.toLowerCase() === acc.email.toLowerCase()
    );
    if (!found || !found.active) {
      setEmail(acc.email);
      setPassword('');
      setError('Esta cuenta ya no está activa o requiere nueva verificación.');
      return;
    }
    setError(null);
    onLogin(found);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: CONECTAR_REAL — Validar contraseña real contra POST /api/auth/login
    const found = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!found) {
      setError('Correo o contraseña incorrectos.');
      return;
    }
    if (!found.active) {
      setError('Este usuario está desactivado. Contacta al administrador.');
      return;
    }
    setError(null);
    persistAccountIfRequested(found);
    onLogin(found);
  };

  const hasRemembered = rememberedAccounts.length > 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Barra superior minimalista con logo y botón de tema */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
        <EntonLogo subtitle="Plataforma Multi-Empresa" />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
          }
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 transition-transform active:scale-90"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-500" />
          )}
        </button>
      </div>

      {/* Contenido centrado */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div
          className={`w-full ${
            hasRemembered
              ? 'max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'
              : 'max-w-md'
          }`}
        >
          {/* Formulario limpio de inicio de sesión */}
          <div
            className={`${
              hasRemembered ? 'lg:col-span-6' : ''
            } rounded-2xl bg-slate-900/90 border border-slate-800 p-7 flex flex-col justify-between gap-6`}
          >
            <div className="space-y-2">
              <h1 className="text-xl font-semibold text-slate-100">
                Iniciar Sesión
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed">
                Ingresa con tu correo y contraseña para acceder al panel de tu empresa.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-xs font-medium text-slate-300"
                >
                  Correo electrónico
                </label>
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 focus-within:border-indigo-500 rounded-lg px-3 py-2.5">
                  <Mail className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@empresa.com"
                    autoComplete="email"
                    className="bg-transparent text-xs text-slate-100 w-full focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-medium text-slate-300"
                >
                  Contraseña
                </label>
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 focus-within:border-indigo-500 rounded-lg px-3 py-2.5">
                  <Lock className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                    autoComplete="current-password"
                    className="bg-transparent text-xs text-slate-100 w-full focus:outline-none"
                    required
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberAccount}
                  onChange={(e) => setRememberAccount(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                />
                Recordar esta cuenta en este navegador
              </label>

              {error && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg py-2.5 text-xs font-semibold transition-colors"
              >
                Ingresar <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            <p className="text-[11px] text-slate-500">
              Acceso privado · EntonGrowth by Monni Agency
            </p>
          </div>

          {/* Solo se muestra si el propio usuario guardó cuentas en ESTE navegador */}
          {hasRemembered && (
            <div className="lg:col-span-6 rounded-2xl bg-slate-900/90 border border-slate-800 p-7 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Cuentas guardadas en este navegador
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Solo aparecen las sesiones que tú abriste y elegiste recordar en este dispositivo.
                </p>
              </div>

              <div className="space-y-2.5">
                {rememberedAccounts.map((acc) => (
                  <div
                    key={acc.email}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 hover:border-indigo-500/40 transition-colors p-3 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectRemembered(acc)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0"
                    >
                      <div
                        className={`h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${acc.accentColor}`}
                      >
                        {acc.is_agency ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : (
                          acc.initials
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {acc.name}
                          </span>
                          {acc.tenant_name && (
                            <StatusBadge
                              label={acc.tenant_name}
                              variant={acc.is_agency ? 'indigo' : 'emerald'}
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {acc.email} · {acc.role_label}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveRemembered(acc.email)}
                      title="Quitar de este navegador"
                      className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
