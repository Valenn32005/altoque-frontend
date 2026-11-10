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
import { DashboardPage } from './pages/DashboardPage';
import { ClientProfilePage } from './pages/ClientProfilePage';
import { ProfessionalProfilePage } from './pages/ProfessionalProfilePage';
import { MyProfilePage } from './pages/MyProfilePage';
import { EditProfilePage } from './pages/EditProfilePage';
import { MyPortfolioPage } from './pages/MyPortfolioPage';
import { SearchPage } from './pages/SearchPage';
import { NewSolicitudPage } from './pages/NewSolicitudPage';
import { EditSolicitudPage } from './pages/EditSolicitudPage';
import { SolicitudesIndexPage } from './pages/SolicitudesIndexPage';
import { SolicitudDetailRouterPage } from './pages/SolicitudDetailRouterPage';
import { ProfessionalQuotationsPage } from './pages/ProfessionalQuotationsPage';
import { ClientCheckoutPage } from './pages/ClientCheckoutPage';
import { ClientQuotationsPage } from './pages/ClientQuotationsPage';
import { ClientPaymentsPage } from './pages/ClientPaymentsPage';
import { ClientPaymentDetailPage } from './pages/ClientPaymentDetailPage';
import { ProfessionalBankAccountPage } from './pages/ProfessionalBankAccountPage';
import { ProfessionalSettlementsPage } from './pages/ProfessionalSettlementsPage';
import { ChatPage } from './pages/ChatPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ClientRegisterPage } from './pages/ClientRegisterPage';
import { ProfessionalRegisterPage } from './pages/ProfessionalRegisterPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyAccountPage } from './pages/VerifyAccountPage';
import { LoginPage } from './pages/LoginPage';
import { MiDisponibilidadPage } from './pages/MiDisponibilidadPage';
import { MyFavoritesPage } from './pages/MyFavoritesPage';
import { TermsAndConditionsPage } from './pages/TermsAndConditionsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminReportDetailPage } from './pages/admin/AdminReportDetailPage';
import { AdminUserReportsPage } from './pages/admin/AdminUserReportsPage';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { useAuth } from './hooks/useAuth';
import {
  CHAT_PATH,
  CLIENT_PAYMENTS_PATH,
  NOTIFICATIONS_PATH,
  DASHBOARD_PATH,
  DISPONIBILIDAD_PATH,
  FAVORITES_PATH,
  PROFESSIONAL_BANK_ACCOUNT_PATH,
  PROFESSIONAL_QUOTATIONS_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
  TERMS_AND_CONDITIONS_PATH,
} from './constants/routes';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
      <h1 className="font-heading text-2xl font-bold text-brand-ink">Página no encontrada</h1>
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

export function AppRoutes() {
  return (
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
      <Route path="/registro/profesional" element={<ProfessionalRegisterPage />} />
      <Route path={TERMS_AND_CONDITIONS_PATH} element={<TermsAndConditionsPage />} />
      <Route path="/verificar-cuenta" element={<VerifyAccountPage />} />
      <Route path="/clients/:clientId" element={<ClientProfilePage />} />
      <Route path="/clientes/:clientId" element={<ClientProfilePage />} />
      <Route path="/profesionales/:id" element={<ProfessionalProfilePage />} />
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
        path={PROFESSIONAL_BANK_ACCOUNT_PATH}
        element={
          <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
            <ProfessionalBankAccountPage />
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
        path="/solicitudes/:id"
        element={
          <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
            <SolicitudDetailRouterPage />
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
        path={DISPONIBILIDAD_PATH}
        element={
          <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
            <MiDisponibilidadPage />
          </ProtectedRoute>
        }
      />
      <Route path="/mi-portfolio" element={<MyPortfolioPage />} />
      <Route
        path={CHAT_PATH}
        element={
          <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
            <ChatPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={NOTIFICATIONS_PATH}
        element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>}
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
        path="/admin/reportes/usuario/:userId"
        element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUserReportsPage /></ProtectedRoute>}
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
    location.pathname === DISPONIBILIDAD_PATH ||
    location.pathname.startsWith(PROFESSIONAL_QUOTATIONS_PATH) ||
    location.pathname.startsWith(CHAT_PATH) ||
    location.pathname.startsWith(NOTIFICATIONS_PATH) ||
    // US 13: pagos del cliente y liquidaciones y cuenta bancaria del profesional.
    location.pathname.startsWith(CLIENT_PAYMENTS_PATH) ||
    location.pathname.startsWith(PROFESSIONAL_SETTLEMENTS_PATH) ||
    location.pathname.startsWith(PROFESSIONAL_BANK_ACCOUNT_PATH);
  const isPortfolio = location.pathname === '/mi-portfolio';
  const isAuthenticatedProfileScreen = Boolean(user) && (
    location.pathname === '/mi-perfil' ||
    location.pathname === '/mi-perfil/editar' ||
    location.pathname.startsWith('/profesionales/') ||
    location.pathname.startsWith('/clients/') ||
    location.pathname.startsWith('/clientes/')
  );
  // Las vistas de perfil propio conservan el Header público, pero el cliente
  // mantiene su identidad verde también acá (el profesional usa el azul).
  const isProfileRoute =
    location.pathname === '/mi-perfil' ||
    location.pathname === '/mi-perfil/editar';
  const headerVariant =
    isProfileRoute && user?.role === 'CLIENT' ? 'client' : 'public';

  if (isDashboard || isPortfolio || isAdmin) {
    return <AppRoutes />;
  }

  if (isAuthenticatedProfileScreen) {
    return (
      <DashboardLayout searchPlaceholder={null}>
        <AppRoutes />
      </DashboardLayout>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header variant={headerVariant} />
      <main
        className={
          isHome
            ? 'flex-1 w-full overflow-x-hidden'
            : 'mx-auto w-full max-w-7xl flex-1 px-4 py-8'
        }
      >
        <AppRoutes />
      </main>
      <Footer />
    </div>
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
