import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Crown,
  FileText,
  Hammer,
  Heart,
  House,
  MessageCircle,
  Moon,
  Plus,
  Receipt,
  Search,
  Sun,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  CHAT_PATH,
  CLIENT_PAYMENTS_PATH,
  CLIENT_WORK_HISTORY_PATH,
  DASHBOARD_PATH,
  FAVORITES_PATH,
  NEW_URGENT_SOLICITUD_PATH,
  NOTIFICATIONS_PATH,
  METRICS_PATH,
  PLANS_PATH,
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  PROFESSIONAL_QUOTATIONS_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
  PROFESSIONAL_SOLICITUDES_PATH,
  PROFESSIONAL_WORK_HISTORY_PATH,
} from '../../constants/routes';
import { useTheme } from '../../hooks/useTheme';
import { LogoAnimado } from '../brand/LogoAnimado';
import { toMediaSrc } from '../../utils/mediaUrl';
import { useIsMobile } from '../../hooks/useIsMobile';

const EXPANDED_STORAGE_KEY = 'al_toque_sidebar_expanded';

interface NavItem {
  key: string;
  to: string;
  label: string;
  icon: ComponentType<{
    size?: number;
    'aria-hidden'?: boolean | 'true' | 'false';
  }>;
  isActive: boolean;
  badge?: number;
  /** Resalta el ítem en rojo (acción urgente). */
  urgent?: boolean;
}

export interface FloatingSidebarProps {
  isProfessional: boolean;
  fullName: string;
  initials: string;
  email?: string | null;
  avatarUrl?: string | null;
  unreadCount: number;
  /** Conversaciones con mensajes sin leer (badge del botón Chats). */
  chatUnreadCount?: number;
  canSwitchRole: boolean;
  isSwitchingRole: boolean;
  /** Rol activo, para rotular el cambio de rol. */
  currentRole?: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
  onSwitchRole: () => void | Promise<void>;
  onLogout: () => void;
  /** Abre el recorrido guiado de las secciones (se ofrece también desde el menú de usuario). */
  onStartTour?: () => void;
  /** Profesional con plan Max: muestra el acceso a Métricas. */
  hasMetricsAccess?: boolean;
  /** Solo celular: la barra es un menú deslizable que se abre desde el encabezado. */
  isMobileOpen?: boolean;
  /** Solo celular: cierra el menú (al navegar o al tocar fuera). */
  onMobileClose?: () => void;
}

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Sin almacenamiento disponible: la preferencia solo dura la sesión de la pestaña.
  }
}

/**
 * Barra lateral flotante con dos estados: colapsada (solo íconos) y expandida
 * (íconos y rótulos). Tiene tema claro y oscuro propios, ambos persistidos.
 * Conserva la identidad por rol: verde para clientes y azul para profesionales.
 */
export function FloatingSidebar({
  isProfessional,
  fullName,
  initials,
  email,
  avatarUrl,
  unreadCount,
  chatUnreadCount = 0,
  canSwitchRole,
  isSwitchingRole,
  currentRole,
  onSwitchRole,
  onLogout,
  onStartTour,
  hasMetricsAccess = false,
  isMobileOpen = false,
  onMobileClose,
}: FloatingSidebarProps) {
  const location = useLocation();
  const path = location.pathname;
  const [storedExpanded, setIsExpanded] = useState(
    () => readStored(EXPANDED_STORAGE_KEY) === 'true'
  );
  const isMobile = useIsMobile();
  // En celular el menú siempre se muestra completo (íconos y rótulos).
  const isExpanded = storedExpanded || isMobile;
  const { isDarkMode, toggleTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Al cambiar de pantalla el menú de celular se cierra solo.
  useEffect(() => {
    onMobileClose?.();
  }, [path]);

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

  const toggleExpanded = () => {
    setIsExpanded((current) => {
      writeStored(EXPANDED_STORAGE_KEY, String(!current));
      return !current;
    });
  };

  const isNewSolicitud = path === '/solicitudes/nueva';
  const isNewUrgentSolicitud = path === NEW_URGENT_SOLICITUD_PATH;
  const common: NavItem[] = [
    {
      key: 'dashboard',
      to: DASHBOARD_PATH,
      label: 'Dashboard',
      icon: House,
      isActive: path === DASHBOARD_PATH,
    },
    {
      key: 'chat',
      to: CHAT_PATH,
      label: 'Chats',
      icon: MessageCircle,
      isActive: path.startsWith(CHAT_PATH),
      badge: chatUnreadCount,
    },
  ];
  const notifications: NavItem = {
    key: 'notifications',
    to: NOTIFICATIONS_PATH,
    label: 'Notificaciones',
    icon: Bell,
    isActive: path.startsWith(NOTIFICATIONS_PATH),
    badge: unreadCount,
  };
  const solicitudesActive =
    path.startsWith(PROFESSIONAL_SOLICITUDES_PATH) && !isNewSolicitud && !isNewUrgentSolicitud;

  const workHistory = (key: string, to: string): NavItem => ({
    key,
    to,
    label: 'Historial de trabajos',
    icon: Clock,
    isActive: path.startsWith(to),
  });
  const activeJobs: NavItem = {
    key: 'active-jobs',
    to: PROFESSIONAL_ACTIVE_JOBS_PATH,
    label: 'Trabajos activos',
    icon: Hammer,
    isActive: path.startsWith(PROFESSIONAL_ACTIVE_JOBS_PATH),
  };
  const chats: NavItem = common[1];
  const dashboard: NavItem = common[0];

  // Orden profesional: dashboard, notificaciones, solicitudes, cotizaciones, chats,
  // trabajos activos, historial, liquidaciones y, al final, planes y métricas (solo Max).
  const items: NavItem[] = isProfessional
    ? [
        dashboard,
        notifications,
        {
          key: 'solicitudes',
          to: PROFESSIONAL_SOLICITUDES_PATH,
          label: 'Solicitudes',
          icon: Search,
          isActive: solicitudesActive,
        },
        {
          key: 'quotations',
          to: PROFESSIONAL_QUOTATIONS_PATH,
          label: 'Mis cotizaciones',
          icon: FileText,
          isActive: path.startsWith(PROFESSIONAL_QUOTATIONS_PATH),
        },
        chats,
        activeJobs,
        workHistory('work-history', PROFESSIONAL_WORK_HISTORY_PATH),
        {
          key: 'settlements',
          to: PROFESSIONAL_SETTLEMENTS_PATH,
          label: 'Mis liquidaciones',
          icon: Wallet,
          isActive: path.startsWith(PROFESSIONAL_SETTLEMENTS_PATH),
        },
        {
          key: 'plans',
          to: PLANS_PATH,
          label: 'Planes Premium',
          icon: Crown,
          isActive: path.startsWith(PLANS_PATH),
        },
        ...(hasMetricsAccess
          ? [
              {
                key: 'metrics',
                to: METRICS_PATH,
                label: 'Métricas',
                icon: TrendingUp,
                isActive: path.startsWith(METRICS_PATH),
              },
            ]
          : []),
      ]
    : [
        // Orden cliente: dashboard, notificaciones, buscar, nueva, urgente, ver solicitudes,
        // chats, trabajos activos, historial, mis pagos y favoritos.
        dashboard,
        notifications,
        {
          key: 'search',
          to: '/buscar',
          label: 'Buscar profesionales',
          icon: Search,
          isActive: path.startsWith('/buscar'),
        },
        {
          key: 'new',
          to: '/solicitudes/nueva',
          label: 'Nueva solicitud',
          icon: Plus,
          isActive: isNewSolicitud,
        },
        {
          key: 'urgent',
          to: NEW_URGENT_SOLICITUD_PATH,
          label: 'Solicitud urgente',
          icon: AlertTriangle,
          isActive: isNewUrgentSolicitud,
          urgent: true,
        },
        {
          key: 'list',
          to: PROFESSIONAL_SOLICITUDES_PATH,
          label: 'Ver solicitudes',
          icon: ClipboardList,
          isActive: solicitudesActive,
        },
        chats,
        activeJobs,
        workHistory('client-work-history', CLIENT_WORK_HISTORY_PATH),
        {
          key: 'payments',
          to: CLIENT_PAYMENTS_PATH,
          label: 'Mis pagos',
          icon: Receipt,
          isActive: path.startsWith(CLIENT_PAYMENTS_PATH),
        },
        {
          key: 'favorites',
          to: FAVORITES_PATH,
          label: 'Favoritos',
          icon: Heart,
          isActive: path.startsWith(FAVORITES_PATH),
        },
      ];

  // Los colores de marca siguen el tema global (ver index.css), así que la barra
  // se adapta sola al claro y al oscuro. El acento (verde o azul) marca la opción activa.
  const accentText = isProfessional ? 'text-brand-blue' : 'text-brand-green';
  const accentTint = isProfessional
    ? 'bg-brand-blue-tint'
    : 'bg-brand-green-tint';
  const shell =
    'bg-white text-brand-ink shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)]';
  const divider = 'border-brand-line';
  const activeItem = `${accentTint} ${accentText} shadow-[0_4px_12px_rgba(0,0,0,0.1)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.4)]`;
  const idleItem = 'text-brand-muted hover:bg-brand-ice hover:text-brand-ink';
  const urgentActiveItem =
    'bg-brand-red text-white shadow-[0_4px_12px_rgba(0,0,0,0.1)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.4)]';
  const urgentIdleItem = 'bg-brand-red-tint text-brand-red hover:bg-brand-red hover:text-white';
  const focusRing = 'focus-visible:ring-brand-blue';
  const itemBase = `relative flex h-11 w-full items-center gap-3 rounded-card px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 ${focusRing}`;
  const labelClass = 'overflow-hidden whitespace-nowrap';

  return (
    <>
      {isMobileOpen && (
        <div
          aria-hidden="true"
          data-testid="sidebar-backdrop"
          onClick={onMobileClose}
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
        />
      )}
    <div
      className={`flex-shrink-0 py-4 pl-4 max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:py-3 max-md:pl-3 ${
        isMobileOpen ? 'max-md:animate-drawer-in' : 'max-md:hidden'
      }`}
    >
      <aside
        data-testid="floating-sidebar"
        data-expanded={isExpanded}
        data-theme={isDarkMode ? 'dark' : 'light'}
        className={`relative z-10 flex h-full flex-col justify-between rounded-[20px] p-3 transition-[width] duration-300 ease-in-out ${shell} ${
          isExpanded ? 'w-[232px]' : 'w-[68px]'
        }`}
      >
        <div className="flex min-h-0 flex-col gap-2">
          {/* Cabecera: logo y botón de colapsar/expandir */}
          <div
            className={`flex items-center ${isExpanded ? 'justify-between' : 'flex-col gap-2'}`}
          >
            {/* Sin overflow-hidden: el rayo del logo cae desde afuera de la barra. */}
            <div className="relative z-20 flex items-center gap-2.5">
              <LogoAnimado
                role={isProfessional ? 'professional' : 'client'}
                surface="light"
                scale={0.69}
                showWord={isExpanded}
                wordPx={20}
                className="!gap-2.5"
              />
            </div>
            <button
              type="button"
              onClick={toggleExpanded}
              aria-label={
                isExpanded ? 'Colapsar barra lateral' : 'Expandir barra lateral'
              }
              aria-expanded={isExpanded}
              className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg transition focus:outline-none focus-visible:ring-2 ${focusRing} ${idleItem}`}
            >
              {isExpanded ? (
                <ChevronLeft size={18} aria-hidden="true" />
              ) : (
                <ChevronRight size={18} aria-hidden="true" />
              )}
            </button>
          </div>

          <nav
            aria-label="Navegación principal"
            className={`mt-1 flex min-h-0 flex-col gap-1.5 overflow-y-auto border-t pt-3 ${divider}`}
          >
            {items.map(({ key, to, label, icon: Icon, isActive, badge, urgent }) => (
              <Link
                key={key}
                to={to}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                title={isExpanded ? undefined : label}
                className={`${itemBase} ${
                  urgent
                    ? isActive
                      ? urgentActiveItem
                      : urgentIdleItem
                    : isActive
                      ? activeItem
                      : idleItem
                }`}
              >
                <span className="relative flex h-5 w-5 flex-none items-center justify-center">
                  <Icon size={20} aria-hidden="true" />
                  {badge !== undefined && badge > 0 && (
                    <span
                      data-testid={key === 'chat' ? 'sidebar-chat-unread-badge' : 'sidebar-notification-unread-badge'}
                      className="absolute -right-2.5 -top-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-red px-1 text-xs font-bold leading-none text-white shadow-sm"
                    >
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </span>
                {isExpanded && (
                  <span className={labelClass} aria-hidden="true">
                    {label}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>

        {/* Pie: tema y perfil */}
        <div className={`mt-3 flex flex-col gap-2 border-t pt-3 ${divider}`}>
          <button
            type="button"
            role="switch"
            aria-checked={isDarkMode}
            aria-label="Tema oscuro"
            title={
              isExpanded ? undefined : isDarkMode ? 'Tema oscuro' : 'Tema claro'
            }
            onClick={toggleTheme}
            className={`${itemBase} ${idleItem}`}
          >
            <span className="flex h-5 w-5 flex-none items-center justify-center">
              {isDarkMode ? (
                <Moon size={20} aria-hidden="true" />
              ) : (
                <Sun size={20} aria-hidden="true" />
              )}
            </span>
            {isExpanded && (
              <span
                className={`${labelClass} flex-1 text-left`}
                aria-hidden="true"
              >
                {isDarkMode ? 'Tema oscuro' : 'Tema claro'}
              </span>
            )}
            {isExpanded && (
              <span
                aria-hidden="true"
                className={`relative h-5 w-9 flex-none rounded-full transition-colors ${
                  isDarkMode
                    ? isProfessional
                      ? 'bg-brand-blue'
                      : 'bg-brand-green'
                    : 'bg-brand-line'
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    isDarkMode ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            )}
          </button>

          <div className="relative">
            <button
              ref={buttonRef}
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              aria-label={`Menú de ${fullName}`}
              className={`flex w-full items-center gap-3 rounded-card p-1 text-left transition focus:outline-none focus-visible:ring-2 ${focusRing} ${idleItem}`}
            >
              <span
                className={`flex h-9 w-9 flex-none items-center justify-center overflow-hidden rounded-full text-sm font-bold ${accentTint} ${accentText}`}
              >
                {avatarUrl ? (
                  <img
                    src={toMediaSrc(avatarUrl)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </span>
              {isExpanded && (
                <span
                  className={`${labelClass} min-w-0 flex-1`}
                  aria-hidden="true"
                >
                  <span className="block truncate text-sm font-semibold">
                    {fullName}
                  </span>
                  {email && (
                    <span className="block truncate text-xs font-normal opacity-70">
                      {email}
                    </span>
                  )}
                </span>
              )}
            </button>

            {isMenuOpen && (
              <div
                ref={menuRef}
                role="menu"
                aria-label="Menú de usuario"
                className="absolute bottom-full left-0 z-50 mb-2 w-56 md:bottom-0 md:left-full md:mb-0 md:ml-4 rounded-card border border-brand-line bg-white p-1.5 text-brand-ink shadow-lg"
              >
                <div className="border-b border-brand-line px-3 py-2">
                  <p className="truncate text-sm font-semibold">{fullName}</p>
                  {email && (
                    <p className="truncate text-xs text-brand-muted">{email}</p>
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
                {canSwitchRole && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      await onSwitchRole();
                      setIsMenuOpen(false);
                    }}
                    disabled={isSwitchingRole}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSwitchingRole
                      ? 'Cambiando rol...'
                      : currentRole === 'CLIENT'
                        ? 'Cambiar a Profesional'
                        : 'Cambiar a Cliente'}
                  </button>
                )}
                {onStartTour && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onStartTour();
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-brand-soft"
                  >
                    Ver tutorial
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onLogout();
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-red transition hover:bg-brand-red-tint"
                >
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
    </>
  );
}
