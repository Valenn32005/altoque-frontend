import { useCallback } from 'react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { AuthProvider } from './context/AuthContext';
import { useNavigation } from './hooks/useNavigation';

/** Rutas soportadas por la SPA. */
const ROUTES = {
  home: '/',
  login: '/login',
} as const;

function AppRoutes() {
  const { currentPath, navigate, replace } = useNavigation();

  const isLoginRoute = currentPath === ROUTES.login;

  const goHome = useCallback(() => replace(ROUTES.home), [replace]);
  const goLogin = useCallback(() => navigate(ROUTES.login), [navigate]);

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header onNavigateLogin={goLogin} onNavigateHome={goHome} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        {isLoginRoute ? <LoginPage onNavigateHome={goHome} /> : <HomePage />}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
