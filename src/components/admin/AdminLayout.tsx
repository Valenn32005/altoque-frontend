import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { LogOut, ShieldAlert, LayoutDashboard, Settings, Flag, Bug, Gavel, ScanFace } from 'lucide-react';
import { ADMIN_BUGS_PATH, ADMIN_DISPUTES_PATH, ADMIN_IDENTITY_PATH, ADMIN_REPORTS_PATH, ADMIN_SETTINGS_PATH } from '../../constants/routes';

export interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isPanelActive = location.pathname === '/admin';
  const isReportsActive = location.pathname.startsWith(ADMIN_REPORTS_PATH);
  const isDisputesActive = location.pathname.startsWith(ADMIN_DISPUTES_PATH);
  const isIdentityActive = location.pathname.startsWith(ADMIN_IDENTITY_PATH);
  const isBugsActive = location.pathname === ADMIN_BUGS_PATH;
  const isSettingsActive = location.pathname === ADMIN_SETTINGS_PATH;

  return (
    <div className="min-h-screen flex flex-col bg-brand-ice text-brand-ink">
      {/* Barra superior de administración en slate oscuro */}
      <div className="bg-brand-night border-b border-brand-night text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 gap-3">
            {/* Identidad de marca y título */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-night text-brand-warning border border-brand-night">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <Link
                  to="/admin"
                  className="font-heading text-lg font-bold tracking-tight text-white hover:text-slate-200 transition-colors"
                >
                  AlToque · Administración
                </Link>
                <span className="text-xs text-brand-muted">
                  Panel de control y moderación
                </span>
              </div>
            </div>

            {/* Navegación y acciones del administrador */}
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-6">
              <nav
                aria-label="Navegación de administración"
                className="flex items-center gap-2"
              >
                <Link
                  to="/admin"
                  aria-current={isPanelActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isPanelActive
                      ? 'bg-brand-night text-white border border-brand-night shadow-sm'
                      : 'text-slate-300 hover:bg-brand-night/60 hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span>Panel</span>
                </Link>
                <Link
                  to={ADMIN_REPORTS_PATH}
                  aria-current={isReportsActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isReportsActive
                      ? 'bg-brand-night text-white border border-brand-night shadow-sm'
                      : 'text-slate-300 hover:bg-brand-night/60 hover:text-white'
                  }`}
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  <span>Reportes</span>
                </Link>
                <Link
                  to={ADMIN_DISPUTES_PATH}
                  aria-current={isDisputesActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isDisputesActive
                      ? 'bg-brand-night text-white border border-brand-night shadow-sm'
                      : 'text-slate-300 hover:bg-brand-night/60 hover:text-white'
                  }`}
                >
                  <Gavel className="h-4 w-4" aria-hidden="true" />
                  <span>Reclamos</span>
                </Link>
                <Link
                  to={ADMIN_IDENTITY_PATH}
                  aria-current={isIdentityActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isIdentityActive
                      ? 'bg-brand-night text-white border border-brand-night shadow-sm'
                      : 'text-slate-300 hover:bg-brand-night/60 hover:text-white'
                  }`}
                >
                  <ScanFace className="h-4 w-4" aria-hidden="true" />
                  <span>Verificaciones</span>
                </Link>
                <Link
                  to={ADMIN_BUGS_PATH}
                  aria-current={isBugsActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isBugsActive
                      ? 'bg-brand-night text-white border border-brand-night shadow-sm'
                      : 'text-slate-300 hover:bg-brand-night/60 hover:text-white'
                  }`}
                >
                  <Bug className="h-4 w-4" aria-hidden="true" />
                  <span>Problemas</span>
                </Link>
                <Link
                  to={ADMIN_SETTINGS_PATH}
                  aria-current={isSettingsActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isSettingsActive
                      ? 'bg-brand-night text-white border border-brand-night shadow-sm'
                      : 'text-slate-300 hover:bg-brand-night/60 hover:text-white'
                  }`}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  <span>Configuración de precios</span>
                </Link>
              </nav>

              <div className="flex items-center gap-3 border-l border-brand-night pl-3 sm:pl-6">
                <div className="flex flex-col text-right">
                  <span className="text-sm font-semibold text-white">
                    {user?.fullName || 'Administrador'}
                  </span>
                  <span className="text-xs text-brand-muted">
                    {user?.email || 'admin@altoque.com'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand-night bg-brand-night px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-brand-red/40 hover:text-brand-red hover:border-brand-red transition-colors focus:outline-none focus:ring-2 focus:ring-brand-red"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Área principal con landmark accesible */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
