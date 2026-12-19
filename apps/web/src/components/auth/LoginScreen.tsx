import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Building2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { AppUser, Tenant } from '../../types/domain';
import { StatusBadge } from '../common/StatusBadge';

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
  const [email, setEmail] = useState(users[0]?.email ?? '');
  const [password, setPassword] = useState('••••••••');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: CONECTAR_REAL — Autenticar contra POST /auth/login (JWT / Supabase Auth) en Fase 2
    const found = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!found) {
      setError('No encontramos un usuario con ese correo. Usa uno de los accesos rápidos.');
      return;
    }
    if (!found.active) {
      setError('Este usuario está desactivado por la agencia.');
      return;
    }
    setError(null);
    onLogin(found);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Barra superior minimalista con botón de tema */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100">Enton Growth</p>
            <p className="text-[11px] text-slate-400">Plataforma Multi-Empresa</p>
          </div>
        </div>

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
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Formulario de acceso */}
          <div className="lg:col-span-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-xl font-semibold text-slate-100">
                Iniciar Sesión
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed">
                Cada usuario accede automáticamente a su empresa y ve solo los módulos e integraciones autorizados por la agencia.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Correo electrónico
                </label>
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 focus-within:border-indigo-500 rounded-lg px-3 py-2">
                  <Mail className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@empresa.com"
                    className="bg-transparent text-xs text-slate-100 w-full focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Contraseña
                </label>
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 focus-within:border-indigo-500 rounded-lg px-3 py-2">
                  <Lock className="h-4 w-4 text-slate-500 shrink-0" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-transparent text-xs text-slate-100 w-full focus:outline-none"
                    required
                  />
                </div>
              </div>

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
              Entorno de demostración (Fase 0). En Fase 2 se conectará con autenticación real JWT / Supabase Auth.
            </p>
          </div>

          {/* Accesos rápidos para probar roles y permisos */}
          <div className="lg:col-span-7 rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Accesos Rápidos por Rol (1 clic)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Prueba entrar como <strong>Agencia</strong> para ocultar o mostrar módulos e integraciones, y luego entra como un <strong>Cliente</strong> para ver el resultado al instante.
              </p>
            </div>

            <div className="space-y-2.5">
              {users.map((user) => {
                const tenant = tenants.find((t) => t.id === user.tenant_id);
                const isAgency = user.role === 'AGENCY_ADMIN';
                return (
                  <button
                    key={user.id}
                    type="button"
                    disabled={!user.active}
                    onClick={() => onLogin(user)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors flex items-center justify-between gap-3 ${
                      !user.active
                        ? 'opacity-50 cursor-not-allowed bg-slate-950/40 border-slate-800'
                        : isAgency
                          ? 'bg-indigo-500/10 border-indigo-500/30 hover:bg-indigo-500/15'
                          : 'bg-slate-950/70 border-slate-800 hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                          isAgency
                            ? 'bg-indigo-600'
                            : tenant?.accentColor ?? 'bg-slate-700'
                        }`}
                      >
                        {isAgency ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : (
                          tenant?.initials ?? 'CL'
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-100">
                            {user.name}
                          </span>
                          <StatusBadge
                            label={isAgency ? 'Vista de Agencia' : tenant?.name ?? 'Cliente'}
                            variant={isAgency ? 'indigo' : 'emerald'}
                          />
                          {!user.active && (
                            <StatusBadge label="Desactivado" variant="rose" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {user.email} · {user.role_label}
                        </p>
                        {!isAgency && (
                          <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <Building2 className="h-3 w-3" />
                            {user.allowed_modules.length} módulos visibles ·{' '}
                            {user.allowed_integrations.length} integraciones permitidas
                          </p>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
