import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Clock,
  FileText,
  Heart,
  Bell,
  ClipboardList,
  House,
  Landmark,
  MessageCircle,
  Bell,
  Plus,
  Receipt,
  Search,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  CHAT_PATH,
  CLIENT_PAYMENTS_PATH,
  DASHBOARD_PATH,
  DISPONIBILIDAD_PATH,
  FAVORITES_PATH,
  PROFESSIONAL_BANK_ACCOUNT_PATH,
  PROFESSIONAL_QUOTATIONS_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
  PROFESSIONAL_SOLICITUDES_PATH,
  NOTIFICATIONS_PATH,
} from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { useChatStreamStatus } from '../../hooks/useChatStreamStatus';
import { useProfessionalLocationSync } from '../../hooks/useProfessionalLocationSync';
import {
  connectChatStream,
  disconnectChatStream,
} from '../../services/chatStream';
import { RealtimeToasts } from '../ui/RealtimeToasts';
import { Footer } from './Footer';
import { NotificationBell } from './NotificationBell';
import { toMediaSrc } from '../../utils/mediaUrl';

interface DashboardLayoutProps {
  children: ReactNode;
  /**
   * Texto del buscador de la topbar. Si se omite se conserva el comportamiento
   * del Dashboard (visible solo para clientes). `null` lo oculta siempre.
   */
  searchPlaceholder?: string | null;
  /**
   * Fuerza la identidad visual de la barra lateral. Por defecto se deduce del
   * rol de la sesión.
   */
  variant?: 'auto' | 'professional' | 'client';
  /**
   * Oculta el padding del área principal y el footer para vistas que ocupan
   * todo el alto disponible (por ejemplo el chat).
   */
  fullBleed?: boolean;
}

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const initials = parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('');
  return initials || 'A';
}

/**
 * US 19B: componente invisible que mantiene sincronizada la última ubicación
 * conocida del profesional mientras navega la aplicación.
 */
function ProfessionalLocationSync() {
  useProfessionalLocationSync();
  return null;
}

/**
 * US 16: abre el canal SSE del chat mientras hay sesión activa. La conexión
 * reemplaza al heartbeat de presencia y alimenta mensajes, notificaciones y
 * presencia en tiempo real.
 */
function RealtimeChatBridge() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    connectChatStream();
    return () => {
      disconnectChatStream();
    };
  }, [isAuthenticated]);

  return null;
}

/**
 * US 16: aviso discreto cuando el canal en tiempo real se cayó y se está
 * reconectando (no hay polling de respaldo).
 */
function RealtimeStatusBanner() {
  const status = useChatStreamStatus();

  if (status !== 'disconnected') {
    return null;
  }

  return (
    <div
      role="status"
      data-testid="chat-stream-status"
      className="flex-shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-800"
    >
      Reconectando el chat en tiempo real…
    </div>
  );
}

/**
 * Layout privado del Dashboard. El tema cambia según el rol: verde para
 * clientes y azul para profesionales. El buscador de oficios y el ítem
 * "Buscar" solo se muestran en la experiencia de cliente; el profesional
 * accede a "Solicitudes" y "Mi disponibilidad".
 */
export function DashboardLayout({
  children,
  searchPlaceholder,
  variant = 'auto',
  fullBleed = false,
}: DashboardLayoutProps) {
  const { user, logout, switchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const isSearchActive = location.pathname.startsWith('/buscar');
  const isFavoritesActive = location.pathname.startsWith(FAVORITES_PATH);
  const isDisponibilidadActive = location.pathname.startsWith(DISPONIBILIDAD_PATH);
  const isNewSolicitudActive = location.pathname === '/solicitudes/nueva';
  const isSolicitudesActive =
    location.pathname.startsWith(PROFESSIONAL_SOLICITUDES_PATH) && !isNewSolicitudActive;
  const isQuotationsActive = location.pathname.startsWith(PROFESSIONAL_QUOTATIONS_PATH);
  const isChatActive = location.pathname.startsWith(CHAT_PATH);
  const isPaymentsActive = location.pathname.startsWith(CLIENT_PAYMENTS_PATH);
  const isSettlementsActive = location.pathname.startsWith(PROFESSIONAL_SETTLEMENTS_PATH);
  const isBankAccountActive = location.pathname.startsWith(PROFESSIONAL_BANK_ACCOUNT_PATH);
  const isNotificationsActive = location.pathname.startsWith(NOTIFICATIONS_PATH);
  const isProfessional =
    variant === 'professional' ||
    (variant === 'auto' && user?.role === 'PROFESSIONAL');
  const shouldShowSearch =
    searchPlaceholder === undefined ? !isProfessional : searchPlaceholder !== null;
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? 'Buscar profesionales por oficio';
  const sidebarTheme = isProfessional ? 'bg-brand-blue' : 'bg-brand-green';
  const brandTheme = isProfessional ? 'text-brand-blue' : 'text-brand-green';
  const brandHoverTheme = isProfessional
    ? 'hover:bg-brand-blue-tint'
    : 'hover:bg-brand-green-tint';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsMenuOpen(false);
        buttonRef.current?.focus();
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  if (user?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  const handleLogout = () => {
    setIsMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const handleSwitchRole = async () => {
    if (!user || isSwitchingRole) {
      return;
    }
    const targetRole = user.role === 'CLIENT' ? 'PROFESSIONAL' : 'CLIENT';
    setIsSwitchingRole(true);
    try {
      await switchRole(targetRole);
      setIsMenuOpen(false);
    } finally {
      setIsSwitchingRole(false);
    }
  };

  const fullName = user?.fullName ?? 'Usuario de AlToque';
  const initials = getInitials(fullName);
  const avatarUrl =
    user?.role === 'PROFESSIONAL'
      ? user.professionalProfileImageUrl
      : user?.profilePhotoUrl;

  return (
    <div className="flex h-screen overflow-hidden bg-brand-ice text-brand-ink">
      {isProfessional && <ProfessionalLocationSync />}
      <RealtimeChatBridge />
      <RealtimeToasts />
      <aside
        className={`z-10 flex w-16 flex-shrink-0 flex-col items-center justify-between py-4 ${sidebarTheme}`}
      >
        <div className="flex w-full flex-col items-center gap-3">
          <div
            role="img"
            aria-label="AlToque"
            title="AlToque"
            className={`mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ${brandTheme}`}
          >
            <Zap size={22} fill="currentColor" aria-hidden="true" />
          </div>

          <Link
            to={DASHBOARD_PATH}
            aria-label="Dashboard"
            title="Dashboard"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white transition hover:bg-white/30"
          >
            <House size={19} aria-hidden="true" />
          </Link>
          <Link
            to={CHAT_PATH}
            aria-label="Chats"
            title="Chats"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
              isChatActive
                ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            <MessageCircle size={19} aria-hidden="true" />
          </Link>
          <Link to={NOTIFICATIONS_PATH} aria-label="Notificaciones" title="Notificaciones" className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${isNotificationsActive ? `bg-white shadow-sm ${brandTheme}` : 'bg-white/20 text-white hover:bg-white/30'}`}>
            <Bell size={19} aria-hidden="true" />
          </Link>
          {isProfessional && (
            <Link
              to={PROFESSIONAL_SOLICITUDES_PATH}
              aria-label="Solicitudes"
              title="Solicitudes"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isSolicitudesActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Briefcase size={19} aria-hidden="true" />
            </Link>
          )}
          {isProfessional && (
            <Link
              to={PROFESSIONAL_QUOTATIONS_PATH}
              aria-label="Mis cotizaciones"
              title="Mis cotizaciones"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isQuotationsActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <FileText size={19} aria-hidden="true" />
            </Link>
          )}
          {!isProfessional && (
            <Link
              to="/buscar"
              aria-label="Buscar profesionales"
              title="Buscar profesionales"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isSearchActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Search size={19} aria-hidden="true" />
            </Link>
          )}
          {!isProfessional && (
            <Link
              to={FAVORITES_PATH}
              aria-label="Favoritos"
              title="Favoritos"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isFavoritesActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Heart size={19} aria-hidden="true" />
            </Link>
          )}
          {!isProfessional && (
            <Link
              to={NOTIFICATIONS_PATH}
              aria-label="Notificaciones"
              title="Notificaciones"
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isNotificationsActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Bell size={19} aria-hidden="true" />
              {notificationsUnreadCount > 0 && (
                <span
                  data-testid="sidebar-notification-unread-badge"
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm"
                >
                  {notificationsUnreadCount > 9 ? '9+' : notificationsUnreadCount}
                </span>
              )}
            </Link>
          )}
          {!isProfessional && (
            <Link
              to="/solicitudes/nueva"
              aria-label="Nueva solicitud"
              title="Nueva solicitud"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isNewSolicitudActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Plus size={19} aria-hidden="true" />
            </Link>
          )}
          {!isProfessional && (
            <Link
              to={PROFESSIONAL_SOLICITUDES_PATH}
              aria-label="Ver solicitudes"
              title="Ver solicitudes"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isSolicitudesActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <ClipboardList size={19} aria-hidden="true" />
            </Link>
          )}
          {!isProfessional && (
            <Link
              to={CLIENT_PAYMENTS_PATH}
              aria-label="Mis pagos"
              title="Mis pagos"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isPaymentsActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Receipt size={19} aria-hidden="true" />
            </Link>
          )}
          {isProfessional && (
            <Link
              to={PROFESSIONAL_SETTLEMENTS_PATH}
              aria-label="Mis liquidaciones"
              title="Mis liquidaciones"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isSettlementsActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Wallet size={19} aria-hidden="true" />
            </Link>
          )}
          {isProfessional && (
            <Link
              to={PROFESSIONAL_BANK_ACCOUNT_PATH}
              aria-label="Mi cuenta bancaria"
              title="Mi cuenta bancaria"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isBankAccountActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Landmark size={19} aria-hidden="true" />
            </Link>
          )}
          {isProfessional && (
            <Link
              to={DISPONIBILIDAD_PATH}
              aria-label="Mi disponibilidad"
              title="Mi disponibilidad"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isDisponibilidadActive
                  ? `bg-white shadow-sm ${brandTheme} ${brandHoverTheme}`
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Clock size={19} aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="relative">
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            aria-label={`Menú de ${fullName}`}
            className={`flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white text-sm font-bold shadow-md transition ${brandTheme} ${brandHoverTheme}`}
          >
            {avatarUrl ? (
              <img
                src={toMediaSrc(avatarUrl)}
                alt=""
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              initials
            )}
          </button>

          {isMenuOpen && (
            <div
              ref={menuRef}
              role="menu"
              aria-label="Menú de usuario"
              className="absolute bottom-full left-0 z-50 mb-2 w-56 rounded-card border border-brand-line bg-white p-1.5 text-brand-ink shadow-lg"
            >
              <div className="border-b border-brand-line px-3 py-2">
                <p className="truncate text-sm font-semibold">{fullName}</p>
                {user?.email && (
                  <p className="truncate text-xs text-brand-muted">{user.email}</p>
                )}
              </div>
              <Link
                to="/mi-perfil"
                role="menuitem"
                onClick={() => setIsMenuOpen(false)}
                className="mt-1 block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
              >
                Mi perfil
              </Link>
              <Link
                to="/mi-perfil/editar"
                role="menuitem"
                onClick={() => setIsMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
              >
                Editar perfil
              </Link>
              <Link to={NOTIFICATIONS_PATH} role="menuitem" onClick={() => setIsMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft">Notificaciones</Link>
              {!isProfessional && (
                <Link
                  to={FAVORITES_PATH}
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
                >
                  Mis favoritos
                </Link>
              )}
              {isProfessional && (
                <Link
                  to={PROFESSIONAL_QUOTATIONS_PATH}
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
                >
                  Mis cotizaciones
                </Link>
              )}
              {isProfessional && (
                <Link
                  to={PROFESSIONAL_SOLICITUDES_PATH}
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
                >
                  Solicitudes
                </Link>
              )}
              {!isProfessional && (
                <Link
                  to={CLIENT_PAYMENTS_PATH}
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
                >
                  Mis pagos
                </Link>
              )}
              {isProfessional && (
                <Link
                  to={PROFESSIONAL_SETTLEMENTS_PATH}
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
                >
                  Mis liquidaciones
                </Link>
              )}
              {isProfessional && (
                <Link
                  to={PROFESSIONAL_BANK_ACCOUNT_PATH}
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
                >
                  Mi cuenta bancaria
                </Link>
              )}
              {isProfessional && (
                <Link
                  to={DISPONIBILIDAD_PATH}
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-brand-soft"
                >
                  Mi disponibilidad
                </Link>
              )}
              {user?.roles && user.roles.length === 2 && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleSwitchRole}
                  disabled={isSwitchingRole}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSwitchingRole
                    ? 'Cambiando rol...'
                    : user.role === 'CLIENT'
                      ? 'Cambiar a Profesional'
                      : 'Cambiar a Cliente'}
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-red transition hover:bg-brand-red-tint"
              >
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <RealtimeStatusBanner />
        <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-brand-line bg-white px-4 sm:px-6">
          <div
            className={`flex flex-1 items-center gap-3 sm:gap-4 ${
              searchPlaceholder === undefined ? 'max-w-md' : 'max-w-[36rem]'
            }`}
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Volver"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
            >
              <ArrowLeft size={17} aria-hidden="true" />
            </button>
            {shouldShowSearch && (
              <div className="relative flex-1">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  placeholder={resolvedSearchPlaceholder}
                  aria-label={resolvedSearchPlaceholder}
                  className="w-full rounded-full border border-transparent bg-slate-100 py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-300"
                />
              </div>
            )}
          </div>

          <NotificationBell />
        </header>
        {fullBleed ? (
          <main className="min-h-0 flex-1 overflow-hidden bg-brand-ice">
            {children}
          </main>
        ) : (
          // El pie va DENTRO del área que scrollea, después del contenido: solo se ve al
          // llegar al final (o al fondo de la ventana si el contenido es corto).
          <div
            data-testid="dashboard-scroll-area"
            className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-brand-ice"
          >
            <main className="flex-1 space-y-6 p-4 sm:p-6">
              {children}
            </main>
            <Footer />
          </div>
        )}
      </div>
    </div>
  );
}

export { getInitials };
