import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { useChatStreamStatus } from '../../hooks/useChatStreamStatus';
import { useProfessionalLocationSync } from '../../hooks/useProfessionalLocationSync';
import {
  connectChatStream,
  disconnectChatStream,
} from '../../services/chatStream';
import { RealtimeToasts } from '../ui/RealtimeToasts';
import { FloatingSidebar } from './FloatingSidebar';
import { Footer } from './Footer';
import { NotificationBell } from './NotificationBell';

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
      className="fixed left-1/2 top-2 z-50 -translate-x-1/2 rounded-full border border-amber-200 bg-amber-50 px-4 py-1 text-center text-xs font-medium text-amber-800 shadow-md"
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
  const { unreadCount } = useNotifications(true);
  const navigate = useNavigate();
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const isProfessional =
    variant === 'professional' ||
    (variant === 'auto' && user?.role === 'PROFESSIONAL');
  const shouldShowSearch =
    searchPlaceholder === undefined ? !isProfessional : searchPlaceholder !== null;
  const resolvedSearchPlaceholder =
    searchPlaceholder ?? 'Buscar profesionales por oficio';
  if (user?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  const handleLogout = () => {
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
      <FloatingSidebar
        isProfessional={isProfessional}
        fullName={fullName}
        initials={initials}
        email={user?.email}
        avatarUrl={avatarUrl}
        unreadCount={unreadCount}
        canSwitchRole={Boolean(user?.roles && user.roles.length === 2)}
        isSwitchingRole={isSwitchingRole}
        currentRole={user?.role}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <RealtimeStatusBanner />
        {/* Cabecera flotante: mismo margen, radio y sombra que la barra lateral, y alineada con su borde superior. */}
        <div className="flex-shrink-0 px-4 pb-4 pt-4">
        <header className="flex h-16 items-center justify-between rounded-[20px] bg-white px-4 shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)] sm:px-6">
          <div
            className={`flex flex-1 items-center gap-3 sm:gap-4 ${
              searchPlaceholder === undefined ? 'max-w-md' : 'max-w-[36rem]'
            }`}
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Volver"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-muted transition hover:bg-brand-line"
            >
              <ArrowLeft size={17} aria-hidden="true" />
            </button>
            {shouldShowSearch && (
              <div className="relative flex-1">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
                />
                <input
                  type="search"
                  placeholder={resolvedSearchPlaceholder}
                  aria-label={resolvedSearchPlaceholder}
                  className="w-full rounded-full border border-transparent bg-brand-ice py-2.5 pl-10 pr-4 text-sm text-brand-ink outline-none transition placeholder:text-brand-muted focus:border-brand-blue focus-visible:ring-2 focus-visible:ring-brand-blue/30"
                />
              </div>
            )}
          </div>

          <NotificationBell />
        </header>
        </div>
        {fullBleed ? (
          <main className="min-h-0 flex-1 px-4 pb-4">
            <div className="h-full overflow-hidden rounded-[20px] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
              {children}
            </div>
          </main>
        ) : (
          // El pie va DENTRO del área que scrollea, después del contenido: solo se ve al
          // llegar al final (o al fondo de la ventana si el contenido es corto).
          <div
            data-testid="dashboard-scroll-area"
            className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-brand-ice"
          >
            <main className="flex-1 space-y-6 px-4 pb-4 sm:pb-6">
              {children}
            </main>
            <Footer variant="floating" />
          </div>
        )}
      </div>
    </div>
  );
}

export { getInitials };
