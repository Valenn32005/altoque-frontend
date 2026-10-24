# Component & UI Contracts: Rediseño de Login v2

**Feature Branch**: `specs/03-rediseno-login`  
**Date**: 2026-10-23  
**Status**: Completed  

---

## 1. Contratos de Componentes

### 1.1 `LoginPage`
- **Ubicación**: `src/pages/LoginPage.tsx`
- **Propósito**: Actuar como diálogo modal flotante sobre la portada (`HomePage`). Se monta cuando la URL es `/login`.
- **Props**: No recibe props directas (es una vista conectada a rutas).
- **Estructura DOM y Accesibilidad**:
  ```tsx
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    {/* Overlay / Backdrop */}
    <div
      className="fixed inset-0 bg-black/55 backdrop-blur-[2px] transition-opacity animate-fade-in"
      aria-hidden="true"
      onClick={handleClose}
    />
    
    {/* Contenedor Modal */}
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-dialog-title"
      className="relative z-10 w-full max-w-[400px] max-h-[calc(100vh-32px)] overflow-y-auto rounded-[20px] bg-white p-8 shadow-[0_24px_60px_rgba(0,0,0,0.3)] animate-scale-in"
    >
      {/* Botón de Cierre */}
      <button
        type="button"
        onClick={handleClose}
        aria-label="Cerrar ventana de inicio de sesión"
        className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-2xl text-brand-muted transition hover:bg-brand-soft hover:text-brand-ink"
      >
        ×
      </button>

      <h2 id="login-dialog-title" className="font-heading text-2xl font-bold text-brand-ink pr-8 mb-5">
        Iniciar sesión
      </h2>

      {/* Formulario */}
      <LoginForm onSuccess={handleSuccess} />

      {/* Separador y Google OAuth */}
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-brand-line" />
        <span className="text-xs uppercase tracking-wide text-brand-muted">O continúa con</span>
        <span className="h-px flex-1 bg-brand-line" />
      </div>

      <GoogleLoginButton onSuccess={handleSuccess} onError={setGoogleError} />

      {/* Pie con enlace a Registro */}
      <p className="mt-6 text-center text-sm text-brand-muted">
        ¿No tenés una cuenta?{' '}
        <Link
          to="/registro"
          className="font-bold text-brand-blue underline hover:opacity-80"
          onClick={handleClose}
        >
          Registrate
        </Link>
      </p>
    </div>
  </div>
  ```

---

### 1.2 `LoginForm`
- **Ubicación**: `src/components/auth/LoginForm.tsx`
- **Contrato de Props**:
  ```typescript
  export interface LoginFormProps {
    /** Callback ejecutado tras un inicio de sesión exitoso. */
    onSuccess?: () => void;
    /** Permite inyectar una dirección de correo prellenada (opcional). */
    initialEmail?: string;
  }
  ```
- **Nuevos Elementos de Interfaz**:
  1. **Checkbox de visibilidad**:
     ```tsx
     <label className="flex items-center gap-2 text-sm font-semibold text-brand-muted cursor-pointer select-none">
       <input
         type="checkbox"
         checked={showPassword}
         onChange={(e) => setShowPassword(e.target.checked)}
         className="h-4 w-4 rounded border-brand-line text-brand-green focus:ring-brand-green"
       />
       Mostrar contraseña
     </label>
     ```
  2. **Botón Principal**:
     ```tsx
     <button
       type="submit"
       disabled={isSubmitting}
       className="w-full h-[52px] rounded-xl bg-brand-green font-bold text-base text-white shadow-md transition hover:brightness-90 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
     >
       {isSubmitting ? 'Ingresando...' : 'Ingresar'}
     </button>
     ```

---

### 1.3 `AppRoutes` y `RootRoute`
- **Ubicación**: `src/App.tsx`
- **Contrato de Enrutamiento**:
  ```tsx
  export function RootRoute() {
    const { isAuthenticated, isInitializing } = useAuth();

    if (isInitializing) {
      return <LoadingSpinner />;
    }

    if (isAuthenticated) {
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
        ...
      </Routes>
    );
  }
  ```
- **Contrato de Contenedor en `AppLayout`**:
  ```tsx
  const isHome = location.pathname === '/' || location.pathname === '/login';
  ```
