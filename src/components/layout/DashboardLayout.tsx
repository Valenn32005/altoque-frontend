import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Menu } from 'lucide-react';
import { DASHBOARD_PATH } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useHasMaxPlan } from '../../hooks/useHasMaxPlan';
import { useBackNavigation } from '../../hooks/useBackNavigation';
import { useNotifications } from '../../hooks/useNotifications';
import { useChatStreamStatus } from '../../hooks/useChatStreamStatus';
import { useProfessionalLocationSync } from '../../hooks/useProfessionalLocationSync';
import {
  connectChatStream,
  disconnectChatStream,
} from '../../services/chatStream';
import { RealtimeToasts } from '../ui/RealtimeToasts';
import { GuidedTour } from '../tour/GuidedTour';
import { START_TOUR_EVENT, isTourPending, markTourDone, requestTourStart } from '../../utils/guidedTour';
import { FloatingSidebar } from './FloatingSidebar';
import { Footer } from './Footer';
import { NotificationBell } from './NotificationBell';
import { getInitials } from '../../utils/initials';

interface DashboardLayoutProps {
  children: ReactNode;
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
  /** Con `fullBleed`: encabezado que se muestra fuera (encima) de la tarjeta de contenido. */
  fullBleedHeader?: ReactNode;
  /**
   * Destino de la flecha "Volver" cuando no hay historial al que regresar (por ejemplo,
   * un acceso directo por URL). Por defecto, el Dashboard.
   */
  backFallbackPath?: string;
  /**
   * Con `fullBleed`: en celular el contenido ocupa toda la pantalla (sin cabecera ni márgenes).
   * Se usa para la conversación abierta del chat.
   */
  mobileImmersive?: boolean;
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
      className="fixed left-1/2 top-2 z-50 -translate-x-1/2 rounded-full border border-brand-warning-line bg-brand-warning-tint px-4 py-1 text-center text-xs font-medium text-brand-warning-ink shadow-md"
    >
      Reconectando el chat en tiempo real…
    </div>
  );
}

/**
 * Recorrido guiado de primer ingreso: aparece una vez al terminar el onboarding y se puede
 * repetir desde el menú de usuario.
 */
function GuidedTourHost() {
  const { user } = useAuth();
  const role = user?.role === 'CLIENT' || user?.role === 'PROFESSIONAL' ? user.role : null;
  const [isRequested, setIsRequested] = useState(false);
  // Al cerrar (Saltar / Empezar) hay que forzar un nuevo render: la marca "pendiente" vive en
  // localStorage y borrarla no re-renderiza, así que sin esto el recorrido pendiente no se iba.
  const [isDismissed, setIsDismissed] = useState(false);
  // Pendiente: se calcula en el render (no en un efecto) para que el recorrido aparezca en el mismo
  // instante en que desaparece el onboarding, sin un cuadro intermedio sin fondo atenuado.
  const isPending =
    !isDismissed && role !== null && user?.profileCompleted === true && isTourPending(user.id, role);

  useEffect(() => {
    const open = () => {
      setIsDismissed(false);
      setIsRequested(true);
    };
    window.addEventListener(START_TOUR_EVENT, open);
    return () => window.removeEventListener(START_TOUR_EVENT, open);
  }, []);

  if (!role || !(isPending || isRequested)) {
    return null;
  }

  return (
    <GuidedTour
      role={role}
      onClose={() => {
        markTourDone(user?.id, role);
        setIsDismissed(true);
        setIsRequested(false);
      }}
    />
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
  variant = 'auto',
  fullBleed = false,
  fullBleedHeader,
  backFallbackPath = DASHBOARD_PATH,
  mobileImmersive = false,
}: DashboardLayoutProps) {
  const { user, logout, switchRole } = useAuth();
  const { unreadCount, chatUnreadCount } = useNotifications(true);
  const navigate = useNavigate();
  const { goBack } = useBackNavigation(backFallbackPath);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(false);
  const isProfessional =
    variant === 'professional' ||
    (variant === 'auto' && user?.role === 'PROFESSIONAL');
  const hasMetricsAccess = useHasMaxPlan(isProfessional && user?.role !== 'ADMIN', user?.id);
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
  const initials = getInitials(fullName, 'A');
  const avatarUrl =
    user?.role === 'PROFESSIONAL'
      ? user.professionalProfileImageUrl
      : user?.profilePhotoUrl;

  // `relative`: los elementos absolutos (p. ej. los `sr-only` de radios y checkboxes) quedan
  // contenidos y recortados por `overflow-hidden`; sin esto estiran el scroll de toda la página.
  return (
    <div
      className={`tools-pattern ${
        isProfessional ? 'tools-pattern-blue' : 'tools-pattern-green'
      } relative flex h-[100dvh] overflow-hidden bg-brand-ice md:h-screen text-brand-ink`}
    >
      {isProfessional && <ProfessionalLocationSync />}
      <RealtimeChatBridge />
      <RealtimeToasts />
      <GuidedTourHost />
      <FloatingSidebar
        isProfessional={isProfessional}
        fullName={fullName}
        initials={initials}
        email={user?.email}
        avatarUrl={avatarUrl}
        unreadCount={unreadCount}
        chatUnreadCount={chatUnreadCount}
        canSwitchRole={Boolean(user?.roles && user.roles.length === 2)}
        isSwitchingRole={isSwitchingRole}
        currentRole={user?.role}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
        onStartTour={requestTourStart}
        hasMetricsAccess={hasMetricsAccess}
        isMobileOpen={isNavOpen}
        onMobileClose={() => setIsNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <RealtimeStatusBanner />
        {/* Cabecera flotante: mismo margen, radio y sombra que la barra lateral, y alineada con su borde superior. */}
        <div
          className={`flex-shrink-0 px-4 pb-4 pt-4 ${fullBleed && mobileImmersive ? 'max-md:hidden' : ''}`}
        >
        <header className="flex h-16 items-center justify-between rounded-[20px] bg-white px-4 shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)] sm:px-6">
          <div className="flex flex-1 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setIsNavOpen(true)}
              aria-label="Abrir menú"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-muted transition hover:bg-brand-line focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue md:hidden"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goBack}
              aria-label="Volver"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-muted transition hover:bg-brand-line focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <ArrowLeft size={17} aria-hidden="true" />
            </button>
          </div>

          <NotificationBell />
        </header>
        </div>
        {fullBleed ? (
          <main
            className={`flex min-h-0 flex-1 flex-col px-4 pb-4 sm:px-8 lg:px-12 ${
              mobileImmersive ? 'max-md:p-0' : ''
            }`}
          >
            {fullBleedHeader}
            <div
              className={`min-h-0 flex-1 overflow-hidden rounded-[20px] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)] ${
                mobileImmersive ? 'max-md:rounded-none max-md:shadow-none' : ''
              }`}
            >
              {children}
            </div>
          </main>
        ) : (
          // El pie va DENTRO del área que scrollea, después del contenido: solo se ve al
          // llegar al final (o al fondo de la ventana si el contenido es corto).
          <div
            data-testid="dashboard-scroll-area"
            className="flex min-h-0 flex-1 flex-col overflow-y-auto"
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
