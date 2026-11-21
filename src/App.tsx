import { Suspense, lazy, type ReactNode } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { PendingReviewGate } from './components/ratings/PendingReviewGate';
import { useAuth } from './hooks/useAuth';
import {
  ADMIN_SETTINGS_PATH,
  ADMIN_REPORTS_PATH,
  ADMIN_BUGS_PATH,
  CHAT_PATH,
  CLIENT_PAYMENTS_PATH,
  CLIENT_WORK_HISTORY_PATH,
  IDENTITY_VERIFICATION_PATH,
  NOTIFICATIONS_PATH,
  METRICS_PATH,
  PLANS_PATH,
  DASHBOARD_PATH,
  DISPONIBILIDAD_PATH,
  FAVORITES_PATH,
  LEGACY_DISPONIBILIDAD_PATH,
  LEGACY_PROFESSIONAL_BANK_ACCOUNT_PATH,
  NEW_URGENT_SOLICITUD_PATH,
  PROFESSIONAL_BANK_ACCOUNT_PATH,
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  ADMIN_DISPUTES_PATH,
  ADMIN_IDENTITY_PATH,
  PROFESSIONAL_QUOTATIONS_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
  PROFESSIONAL_WORK_HISTORY_PATH,
  TERMS_AND_CONDITIONS_PATH,
} from './constants/routes';
import { PageContainer } from './components/ui/PageContainer';

// Code-splitting por módulo: solo la portada y el login viajan en el paquete inicial;
// el resto de las pantallas se descargan al visitarlas.
const PlansPage = lazy(() =>
  import('./pages/PlansPage').then((module) => ({ default: module.PlansPage }))
);
const ProfessionalMetricsPage = lazy(() =>
  import('./pages/ProfessionalMetricsPage').then((module) => ({
    default: module.ProfessionalMetricsPage,
  }))
);
const ChatPage = lazy(() =>
  import('./pages/ChatPage').then((module) => ({ default: module.ChatPage }))
);
const NewSolicitudPage = lazy(() =>
  import('./pages/NewSolicitudPage').then((module) => ({
    default: module.NewSolicitudPage,
  }))
);
const NewUrgentSolicitudPage = lazy(() =>
  import('./pages/NewUrgentSolicitudPage').then((module) => ({
    default: module.NewUrgentSolicitudPage,
  })),
);
const EditSolicitudPage = lazy(() =>
  import('./pages/EditSolicitudPage').then((module) => ({
    default: module.EditSolicitudPage,
  }))
);
const SolicitudesIndexPage = lazy(() =>
  import('./pages/SolicitudesIndexPage').then((module) => ({
    default: module.SolicitudesIndexPage,
  }))
);
const SolicitudDetailRouterPage = lazy(() =>
  import('./pages/SolicitudDetailRouterPage').then((module) => ({
    default: module.SolicitudDetailRouterPage,
  }))
);
const ClientQuotationsPage = lazy(() =>
  import('./pages/ClientQuotationsPage').then((module) => ({
    default: module.ClientQuotationsPage,
  }))
);
const ClientCheckoutPage = lazy(() =>
  import('./pages/ClientCheckoutPage').then((module) => ({
    default: module.ClientCheckoutPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((module) => ({
    default: module.AdminReportsPage,
  }))
);
const SubscriptionCheckoutPage = lazy(() =>
  import('./pages/SubscriptionCheckoutPage').then((module) => ({
    default: module.SubscriptionCheckoutPage,
  })),
);
const AdminIdentityVerificationsPage = lazy(() =>
  import('./pages/admin/AdminIdentityVerificationsPage').then((module) => ({
    default: module.AdminIdentityVerificationsPage,
  })),
);
const AdminIdentityVerificationDetailPage = lazy(() =>
  import('./pages/admin/AdminIdentityVerificationDetailPage').then((module) => ({
    default: module.AdminIdentityVerificationDetailPage,
  })),
);
const AdminDisputesPage = lazy(() =>
  import('./pages/admin/AdminDisputesPage').then((module) => ({
    default: module.AdminDisputesPage,
  })),
);
const AdminDisputeDetailPage = lazy(() =>
  import('./pages/admin/AdminDisputeDetailPage').then((module) => ({
    default: module.AdminDisputeDetailPage,
  })),
);
const AdminBugReportsPage = lazy(() =>
  import('./pages/admin/AdminBugReportsPage').then((module) => ({
    default: module.AdminBugReportsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((module) => ({
    default: module.AdminSettingsPage,
  }))
);
const ClientInitiateClaimPage = lazy(() =>
  import('./pages/ClientInitiateClaimPage').then((module) => ({
    default: module.ClientInitiateClaimPage,
  }))
);
const ClientDisputeDetailPage = lazy(() =>
  import('./pages/ClientDisputeDetailPage').then((module) => ({
    default: module.ClientDisputeDetailPage,
  }))
);
const ProfessionalDisputeNotificationPage = lazy(() =>
  import('./pages/disputes/ProfessionalDisputeNotificationPage').then((module) => ({
    default: module.ProfessionalDisputeNotificationPage,
  }))
);
const ProfessionalSubmitEvidencePage = lazy(() =>
  import('./pages/disputes/ProfessionalSubmitEvidencePage').then((module) => ({
    default: module.ProfessionalSubmitEvidencePage,
  }))
);
const ProfessionalDisputeSubmittedPage = lazy(() =>
  import('./pages/disputes/ProfessionalDisputeSubmittedPage').then((module) => ({
    default: module.ProfessionalDisputeSubmittedPage,
  }))
);
const AdminReportDetailPage = lazy(() =>
  import('./pages/admin/AdminReportDetailPage').then((module) => ({
    default: module.AdminReportDetailPage,
  }))
);
const AdminUserReportsPage = lazy(() =>
  import('./pages/admin/AdminUserReportsPage').then((module) => ({
    default: module.AdminUserReportsPage,
  }))
);

const MyProfilePage = lazy(() =>
  import('./pages/MyProfilePage').then((module) => ({ default: module.MyProfilePage })),
);
const EditProfilePage = lazy(() =>
  import('./pages/EditProfilePage').then((module) => ({ default: module.EditProfilePage })),
);
const ClientProfilePage = lazy(() =>
  import('./pages/ClientProfilePage').then((module) => ({ default: module.ClientProfilePage })),
);
const ProfessionalProfilePage = lazy(() =>
  import('./pages/ProfessionalProfilePage').then((module) => ({ default: module.ProfessionalProfilePage })),
);
const ClientPaymentsPage = lazy(() =>
  import('./pages/ClientPaymentsPage').then((module) => ({ default: module.ClientPaymentsPage })),
);
const ClientPaymentDetailPage = lazy(() =>
  import('./pages/ClientPaymentDetailPage').then((module) => ({ default: module.ClientPaymentDetailPage })),
);
const ProfessionalSettlementsPage = lazy(() =>
  import('./pages/ProfessionalSettlementsPage').then((module) => ({ default: module.ProfessionalSettlementsPage })),
);
const ProfessionalWorkHistoryPage = lazy(() =>
  import('./pages/ProfessionalWorkHistoryPage').then((module) => ({ default: module.ProfessionalWorkHistoryPage })),
);
const ClientWorkHistoryPage = lazy(() =>
  import('./pages/ClientWorkHistoryPage').then((module) => ({ default: module.ClientWorkHistoryPage })),
);
const WorkSettlementDetailPage = lazy(() =>
  import('./pages/WorkSettlementDetailPage').then((module) => ({ default: module.WorkSettlementDetailPage })),
);
const IdentityVerificationPage = lazy(() =>
  import('./pages/IdentityVerificationPage').then((module) => ({
    default: module.IdentityVerificationPage,
  })),
);
const MyPortfolioPage = lazy(() =>
  import('./pages/MyPortfolioPage').then((module) => ({ default: module.MyPortfolioPage })),
);

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);
const SearchPage = lazy(() =>
  import('./pages/SearchPage').then((module) => ({ default: module.SearchPage })),
);
const ProfessionalQuotationsPage = lazy(() =>
  import('./pages/ProfessionalQuotationsPage').then((module) => ({ default: module.ProfessionalQuotationsPage })),
);
const ProfessionalActiveJobsPage = lazy(() =>
  import('./pages/ProfessionalActiveJobsPage').then((module) => ({ default: module.ProfessionalActiveJobsPage })),
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((module) => ({ default: module.NotificationsPage })),
);
const ClientRegisterPage = lazy(() =>
  import('./pages/ClientRegisterPage').then((module) => ({ default: module.ClientRegisterPage })),
);
const ProfessionalRegisterPage = lazy(() =>
  import('./pages/ProfessionalRegisterPage').then((module) => ({ default: module.ProfessionalRegisterPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })),
);
const VerifyAccountPage = lazy(() =>
  import('./pages/VerifyAccountPage').then((module) => ({ default: module.VerifyAccountPage })),
);
const MyFavoritesPage = lazy(() =>
  import('./pages/MyFavoritesPage').then((module) => ({ default: module.MyFavoritesPage })),
);
const TermsAndConditionsPage = lazy(() =>
  import('./pages/TermsAndConditionsPage').then((module) => ({ default: module.TermsAndConditionsPage })),
);

function RouteFallback() {
  return (
    <div
      role="status"
      aria-label="Cargando"
      className="flex min-h-[40vh] items-center justify-center"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-blue border-t-transparent" />
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
      <h1 className="font-heading text-2xl font-bold text-brand-ink">
        Página no encontrada
      </h1>
      <p className="mt-2 text-sm text-brand-muted">
        La ruta que buscás no existe o fue movida.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-blue-dark"
      >
        Volver al inicio
      </Link>
    </div>
  );
}

function RootRoute() {
  const { user, isAuthenticated, isInitializing } = useAuth();

  // Mientras se hidrata la sesión no mostramos la portada pública, para evitar
  // que un usuario autenticado vea el Home antes de ser redirigido.
  if (isInitializing) {
    return (
      <div
        role="status"
        aria-label="Cargando"
        className="flex min-h-[50vh] items-center justify-center text-sm text-brand-muted"
      >
        Cargando...
      </div>
    );
  }

  if (isAuthenticated) {
    if (user?.role === 'ADMIN') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to={DASHBOARD_PATH} replace />;
  }

  return (
    <>
      <HomePage />
      <Outlet />
    </>
  );
}

/**
 * Mientras el onboarding está pendiente (`profileCompleted === false`) el único destino posible
 * es el dashboard, donde corre el asistente: cualquier otra ruta, escrita a mano o no, vuelve ahí.
 */
export function OnboardingGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isOnboarding =
    user?.profileCompleted === false && (user.role === 'CLIENT' || user.role === 'PROFESSIONAL');
  const isDashboard = pathname === DASHBOARD_PATH || pathname.startsWith(`${DASHBOARD_PATH}/`);

  if (isOnboarding && !isDashboard) {
    return <Navigate to={DASHBOARD_PATH} replace />;
  }
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <OnboardingGate>
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<RootRoute />}>
          <Route path="login" element={<LoginPage />} />
        </Route>
        <Route
          path={DASHBOARD_PATH}
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/registro/cliente" element={<ClientRegisterPage />} />
        <Route
          path="/registro/profesional"
          element={<ProfessionalRegisterPage />}
        />
        <Route
          path={TERMS_AND_CONDITIONS_PATH}
          element={<TermsAndConditionsPage />}
        />
        <Route path="/verificar-cuenta" element={<VerifyAccountPage />} />
        <Route path="/olvide-contrasena" element={<ForgotPasswordPage />} />
        <Route path="/restablecer-contrasena" element={<ResetPasswordPage />} />
        <Route path="/clients/:clientId" element={<ClientProfilePage />} />
        <Route path="/clientes/:clientId" element={<ClientProfilePage />} />
        <Route
          path="/profesionales/:id"
          element={<ProfessionalProfilePage />}
        />
        <Route
          path="/mi-perfil"
          element={
            <ProtectedRoute>
              <MyProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path={FAVORITES_PATH}
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <MyFavoritesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={NOTIFICATIONS_PATH}
          element={
            <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/nueva"
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <NewSolicitudPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={NEW_URGENT_SOLICITUD_PATH}
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <NewUrgentSolicitudPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/:id/editar"
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <EditSolicitudPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes"
          element={
            <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
              <SolicitudesIndexPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/:id/presupuestos"
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <ClientQuotationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/:id/presupuestos/:quotationId/pago"
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <ClientCheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={CLIENT_PAYMENTS_PATH}
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <ClientPaymentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={PROFESSIONAL_SETTLEMENTS_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <ProfessionalSettlementsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={LEGACY_PROFESSIONAL_BANK_ACCOUNT_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <Navigate to={PROFESSIONAL_BANK_ACCOUNT_PATH} replace />
            </ProtectedRoute>
          }
        />
        <Route
          path={`${CLIENT_PAYMENTS_PATH}/:id`}
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <ClientPaymentDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/:id/reclamo"
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <ClientInitiateClaimPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/:id/reclamos/:disputeId"
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <ClientDisputeDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesional/disputas/:disputeId"
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <ProfessionalDisputeNotificationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesional/disputas/:disputeId/responder"
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <ProfessionalSubmitEvidencePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profesional/disputas/:disputeId/confirmacion"
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <ProfessionalDisputeSubmittedPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/solicitudes/:id"
          element={
            <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
              <SolicitudDetailRouterPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={PROFESSIONAL_ACTIVE_JOBS_PATH}
          element={
            <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
              <ProfessionalActiveJobsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={PLANS_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <PlansPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={`${PLANS_PATH}/pagar/:planCode`}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <SubscriptionCheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={METRICS_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <ProfessionalMetricsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={PROFESSIONAL_QUOTATIONS_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <ProfessionalQuotationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={PROFESSIONAL_WORK_HISTORY_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <ProfessionalWorkHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={`${PROFESSIONAL_WORK_HISTORY_PATH}/:id/liquidacion`}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <WorkSettlementDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={CLIENT_WORK_HISTORY_PATH}
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <ClientWorkHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mi-perfil/editar"
          element={
            <ProtectedRoute>
              <EditProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buscar"
          element={
            <ProtectedRoute allowedRoles={['CLIENT']}>
              <SearchPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={LEGACY_DISPONIBILIDAD_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <Navigate to={DISPONIBILIDAD_PATH} replace />
            </ProtectedRoute>
          }
        />
        <Route path="/mi-portfolio" element={<MyPortfolioPage />} />
        <Route
          path={IDENTITY_VERIFICATION_PATH}
          element={
            <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
              <IdentityVerificationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={CHAT_PATH}
          element={
            <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ADMIN_REPORTS_PATH}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ADMIN_IDENTITY_PATH}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminIdentityVerificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={`${ADMIN_IDENTITY_PATH}/:id`}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminIdentityVerificationDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ADMIN_DISPUTES_PATH}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDisputesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={`${ADMIN_DISPUTES_PATH}/:id`}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDisputeDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ADMIN_BUGS_PATH}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminBugReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ADMIN_SETTINGS_PATH}
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reportes/usuario/:userId"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminUserReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reportes/:id"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminReportDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
    </OnboardingGate>
  );
}

function AppLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const isHome = location.pathname === '/' || location.pathname === '/login';
  const isAdmin =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const isDashboard =
    location.pathname === DASHBOARD_PATH ||
    location.pathname.startsWith(`${DASHBOARD_PATH}/`) ||
    // El módulo de solicitudes (US 5 y siguientes) vive en la experiencia
    // del dashboard con su layout, sin Header/Footer públicos.
    location.pathname.startsWith('/solicitudes') ||
    location.pathname === '/buscar' ||
    location.pathname === FAVORITES_PATH ||
    location.pathname === NOTIFICATIONS_PATH ||
    location.pathname.startsWith(PROFESSIONAL_QUOTATIONS_PATH) ||
    location.pathname.startsWith(PROFESSIONAL_ACTIVE_JOBS_PATH) ||
    location.pathname.startsWith(CHAT_PATH) ||
    location.pathname.startsWith(NOTIFICATIONS_PATH) ||
    // US 13: pagos del cliente y liquidaciones y cuenta bancaria del profesional.
    location.pathname.startsWith(CLIENT_PAYMENTS_PATH) ||
    location.pathname.startsWith(PROFESSIONAL_SETTLEMENTS_PATH) ||
    // US 22: historial de trabajos y liquidaciones por servicio del profesional.
    location.pathname.startsWith(PROFESSIONAL_WORK_HISTORY_PATH) ||
    // US 22 (enmienda 2026-11-15): historial de trabajos terminados del cliente.
    location.pathname.startsWith(CLIENT_WORK_HISTORY_PATH) ||
    // US 34: verificación de identidad del profesional.
    location.pathname === IDENTITY_VERIFICATION_PATH ||
    // US 15: respuesta del profesional a un reclamo (con su propio DashboardLayout).
    location.pathname.startsWith('/profesional/disputas/') ||
    // US 30: planes premium y métricas del profesional (con su propio DashboardLayout).
    location.pathname.startsWith(PLANS_PATH) ||
    location.pathname === METRICS_PATH;
  const isPortfolio = location.pathname === '/mi-portfolio';
  const isAuthenticatedProfileScreen =
    Boolean(user) &&
    (location.pathname === '/mi-perfil' ||
      location.pathname === '/mi-perfil/editar' ||
      location.pathname.startsWith('/profesionales/') ||
      location.pathname.startsWith('/clients/') ||
      location.pathname.startsWith('/clientes/'));
  // Las vistas de perfil propio conservan el Header público, pero el cliente
  // mantiene su identidad verde también acá (el profesional usa el azul).
  const isProfileRoute =
    location.pathname === '/mi-perfil' ||
    location.pathname === '/mi-perfil/editar';
  const headerVariant =
    isProfileRoute && user?.role === 'CLIENT' ? 'client' : 'public';

  const content =
    isDashboard || isPortfolio || isAdmin ? (
      <AppRoutes />
    ) : isHome ? (
      // La portada trae su propia navbar y su propio footer (ver HomePage).
      <main className="w-full overflow-x-hidden bg-white">
        <AppRoutes />
      </main>
    ) : isAuthenticatedProfileScreen ? (
      <DashboardLayout>
        <AppRoutes />
      </DashboardLayout>
    ) : (
      <div className="flex min-h-screen flex-col bg-white">
        <Header variant={headerVariant} />
        <PageContainer as="main" padded className="flex-1 py-8">
          <AppRoutes />
        </PageContainer>
        <Footer />
      </div>
    );

  return (
    <>
      {content}
      {/* Global: Cliente y Profesional pueden calificar desde cualquier pantalla. */}
      <PendingReviewGate />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  );
}
