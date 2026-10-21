import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { ClientProfilePage } from './pages/ClientProfilePage';
import { ProfessionalProfilePage } from './pages/ProfessionalProfilePage';
import { MyProfilePage } from './pages/MyProfilePage';
import { EditProfilePage } from './pages/EditProfilePage';
import { MyPortfolioPage } from './pages/MyPortfolioPage';
import { ClientRegisterPage } from './pages/ClientRegisterPage';
import { ProfessionalRegisterPage } from './pages/ProfessionalRegisterPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyAccountPage } from './pages/VerifyAccountPage';
import { LoginPage } from './pages/LoginPage';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/routing/ProtectedRoute';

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

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />
      <Route path="/registro/cliente" element={<ClientRegisterPage />} />
      <Route path="/registro/profesional" element={<ProfessionalRegisterPage />} />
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
        path="/mi-perfil/editar"
        element={
          <ProtectedRoute>
            <EditProfilePage />
          </ProtectedRoute>
        }
      />
      <Route path="/mi-portfolio" element={<MyPortfolioPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function AppLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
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
