# Implementation Plan: US 35 - Reporte de Usuarios y Moderación Administrativa (Frontend)

**Branch**: `35-reporte-usuarios` | **Date**: 2026-11-03 | **Spec**: [specs/35-reporte-usuarios/spec.md](spec.md)  
**Backend Contracts**: [specs/35-reporte-usuarios/contracts/backend-api-contracts.md](contracts/backend-api-contracts.md)

---

## Summary

Implementación en el repositorio de Frontend de AlToque del sistema integral de **reportes de usuarios y moderación administrativa**, compuesto por:
1. **Flujo de reporte comunitario**: Botón accesible en fichas públicas ajenas (Cliente y Profesional), modal interactivo con selección múltiple de causas (`COMPORTAMIENTO_INADECUADO`, `INCUMPLIMIENTO`, `FRAUDE`, `OTRO`), descripción obligatoria con "Otro", selector de hasta 5 imágenes con validación local (JPG/PNG, máx. 5 MB c/u), previsualización con revocación de Object URLs y feedback de éxito integrado con autocierre.
2. **Panel de administración (Rol ADMIN)**: Rutas dedicadas `/admin` y `/admin/reportes/:id` bajo `ProtectedRoute allowedRoles={['ADMIN']}`, layout propio con identidad visual slate oscura (sin componentes públicos ni perfiles de cliente/profesional), tarjetas métricas (`GET /api/v1/admin/dashboard/summary`), listado de reportes con filtros de estado y paginación numerada, visor seguro de evidencias fotográficas cargadas como Blobs autenticados y acciones de moderación (cambiar estado a Revisado/Desestimado, sancionar con baneo permanente o restricción temporal y revocar sanciones).
3. **Manejo de cuentas sancionadas**: Detección de error HTTP 403 con `ACCOUNT_BANNED` o `ACCOUNT_RESTRICTED` en login y peticiones activas, mostrando mensajes en español claros con la fecha límite legible y sin ofrecer reenvío de correo; desalojo automático e idempotente de sesiones activas sancionadas vía interceptor de API con evento desacoplado.
4. **Blindaje del nuevo valor `ADMIN` en `UserRole`**: Eliminación de asunciones binarias en toda la plataforma (`Header`, `DashboardLayout`, `MyProfilePage`, `EditProfilePage`, `AuthContext`, `ProtectedRoute` y `RootRoute`).

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022  
**Primary Dependencies**:
- React 19.x (`react`, `react-dom`)
- Tailwind CSS 3.4 (`tailwindcss`)
- React Router DOM 7 (`react-router-dom`)
- Axios (`axios` versión 1.x) en `src/services/apiClient.ts`
- Lucide React (`lucide-react`) para iconografía de interfaz
- Sin dependencias externas nuevas

**Build Tool / Bundler**: Vite 8 (`vite`)  
**Package Manager**: npm  
**Testing**: Vitest 5 (`vitest`), React Testing Library (`@testing-library/react`), jsdom, `src/test/setup.ts`  
**Target Platform**: Navegadores Web Modernos (Desktop y Mobile)  
**Project Type**: Single Page Application (SPA / React)  

**Performance & UX Goals**:
- Validación de archivos de imagen en cliente (< 50 ms) antes de enviar peticiones.
- Cero fugas de memoria en Object URLs mediante `URL.revokeObjectURL` sistemático.
- Redirección post-login y control de acceso en guards sin bucles ni parpadeos (FOUC).
- Cierre de sesión y notificación de sanción en sesión activa en un único ciclo de render.

**Constraints**:
- Alcance exclusivo en el repositorio de frontend; el backend ya está implementado en la rama `feature/us-35-reporte-usuarios` del repo hermano `Backend_AlToque`.
- Paleta slate neutra/oscura para administración (`slate-900`, `slate-800`, `slate-100`), preservando el verde para cliente y el azul para profesional.

---

## Constitution Check

*GATE: Evaluado antes y después del diseño técnico.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :--- | :--- |
| **I. Component & Service Separation** | **PASÓ** | Toda comunicación HTTP se encapsula en `reportService.ts`, `adminService.ts` y `authService.ts`. Los componentes (`ReportUserModal`, `AdminDashboardPage`, `AdminReportDetailPage`) consumen hooks desacoplados sin llamadas `axios`/`fetch` directas. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASÓ** | Interfaces TypeScript estrictas e inmutables creadas en `src/types/reports.ts` y `src/types/admin.ts`, calcadas del contrato `specs/35-reporte-usuarios/contracts/backend-api-contracts.md`. Cero uso de `any`. |
| **III. Client-Side Form & State Validation** | **PASÓ** | Validación estricta en el cliente de causas, longitudes de texto (1000 caracteres máx.), formatos y pesos de archivos de imagen (JPG/PNG, 5 MB, máx 5) y duraciones de sanciones antes de despachar solicitudes al backend. |
| **IV. Environment-Driven Configuration** | **PASÓ** | Se utiliza `apiClient` con `baseURL` configurada mediante `import.meta.env.VITE_API_BASE_URL`. |
| **V. Developer Experience & Local Readiness** | **PASÓ** | La suite de pruebas de Vitest se amplía y mantiene 100% operativa sin requerir dependencias adicionales ni configuraciones ad-hoc. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASÓ** | Fiel a las directrices de diseño: modales accesibles con esquinas redondeadas, overlays con backdrop-blur, botones estándar y layout administrativo oscuro en tonos slate. |

---

## Phase 0: Research & Key Technical Decisions

Las decisiones técnicas fueron analizadas y documentadas en [`research.md`](research.md). A continuación se resumen las resoluciones obligatorias:

1. **Detección de perfil propio agnóstica de rol**:
   - En ficha de Cliente: El botón de reporte se oculta si `!user`, `user.role === 'ADMIN'`, `clientId === 'me'`, o `String(user.id) === String(clientId)`.
   - En ficha de Profesional: El botón de reporte se oculta si `!user`, `user.role === 'ADMIN'`, `id === 'me'`, o `Boolean(user.professionalId) && user.professionalId === id` (cubriendo a usuarios con doble rol activos en modo Cliente).
2. **Manejo del 403 de sanción en `apiClient.ts`**:
   - Interceptor en respuesta que ignora URLs con `/api/v1/login`.
   - Detecta `code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_RESTRICTED'`.
   - Semáforo `isHandlingSanction` para garantizar idempotencia frente a múltiples requests concurrentes.
   - Guarda el aviso en `sessionStorage` (`al_toque_sanction_notice`) y despacha el evento global `al_toque:account_sanctioned`.
   - `AuthProvider` escucha el evento, ejecuta `logout()` y redirige a `/login`.
   - `LoginPage` consume el aviso de `sessionStorage`, lo muestra en un banner y lo remueve inmediatamente (mensaje flash de un solo uso).
3. **Mapeo de errores en `authService` y `LoginForm`**:
   - Nuevos feedback types: `account_banned` y `account_restricted`.
   - Mapeo diferenciado para no mostrar la opción de reenviar verificación de correo.
   - Helper `formatSanctionDate` para fechas legibles en español.
4. **Redirección de Administrador en `LoginPage`**:
   - Redirige a `/admin` si `user.role === 'ADMIN'`, o a `DASHBOARD_PATH` para otros roles, tanto tras el login como si ya existe sesión activa.
5. **Rutas protegidas y blindaje de `ADMIN`**:
   - `/admin` y `/admin/reportes/:id` con `ProtectedRoute allowedRoles={['ADMIN']}`.
   - Si un admin accede a rutas generales (`/dashboard`, `/mi-perfil`), `ProtectedRoute` lo redirige a `/admin` con `replace: true`, evitando bucles.
   - `AppLayout` oculta cabecera y pie públicos en `/admin/**`.
   - `Header` muestra menú simplificado ("Panel de administración" y "Cerrar sesión") para administradores.
   - `MyProfilePage`, `EditProfilePage` y `DashboardLayout` redirigen a `/admin` si el usuario es `ADMIN`.
6. **Hidratación de sesión en `AuthContext`**:
   - Si `stored.role === 'ADMIN'`, omite consultar perfiles de cliente y profesional.
7. **Evidencias fotográficas (`useAdminEvidence`)**:
   - Carga paralela de imágenes como Blobs mediante `adminService.getEvidenceBlob` con token Bearer.
   - Estado de carga y error individual por evidencia.
   - Visualizador ampliado (lightbox) accesible.
   - Revocación automática de Object URLs en el desmontaje del hook.
8. **Modal de reporte (`ReportUserModal`)**:
   - Construcción de `FormData` con nombres exactos del contrato (`reportedClientId` o `reportedProfessionalId`, `reasons` repetido, `description`, `files`).
   - Validación de archivos reutilizando reglas existentes.
   - Pantalla intermedia de confirmación con checkmark verde y autocierre a los 2.5 s.
9. **Modal de sanción (`ApplySanctionModal`)**:
   - Opciones `BAN` (confirmación explícita mediante checkbox y motivo obligatorio) y `RESTRICCION` (campos para años, meses y días con al menos uno > 0 y motivo obligatorio).
   - Parámetro `originReportId` asociado automáticamente al expediente.

---

## Phase 1: Design & Architecture Artifacts

- **Modelos de datos**: [`data-model.md`](data-model.md) con definiciones DTO TypeScript inmutables, ciclo de vida de reportes/sanciones y reglas de validación.
- **Contratos de Interfaces**: [`contracts/interfaces.md`](contracts/interfaces.md) con las firmas de `reportService`, `adminService`, interceptor de eventos, hooks y componentes.
- **Guía de Verificación**: [`quickstart.md`](quickstart.md) con escenarios de testing unitario y pruebas manuales paso a paso.

---

## File Structure (Archivos Nuevos y Modificados)

### Archivos Nuevos
- `src/types/reports.ts`: Tipos y DTOs del módulo de reportes.
- `src/types/admin.ts`: Tipos y DTOs del módulo de administración y sanciones.
- `src/services/reportService.ts`: Cliente HTTP para creación de reportes (`POST /api/v1/reports`).
- `src/services/adminService.ts`: Cliente HTTP para el panel de administración y sanciones.
- `src/hooks/useReportUser.ts`: Hook de estado y validación para el modal de reporte.
- `src/hooks/useAdminEvidence.ts`: Hook para carga segura de evidencias como Blobs y manejo de Object URLs.
- `src/hooks/useAdminReports.ts`: Hook para el listado paginado y filtrado de reportes.
- `src/hooks/useAdminReportDetail.ts`: Hook para el detalle de reporte, cambio de estado y sanciones.
- `src/components/reports/ReportUserButton.tsx`: Botón en encabezado de perfiles públicos.
- `src/components/reports/ReportUserModal.tsx`: Modal accesible de reporte con validaciones y confirmación.
- `src/components/admin/AdminLayout.tsx`: Layout privado con identidad visual slate oscura.
- `src/components/admin/AdminSummaryCards.tsx`: Tarjetas de métricas del panel.
- `src/components/admin/AdminReportsFilter.tsx`: Filtros de estado para el listado de reportes.
- `src/components/admin/AdminReportsTable.tsx`: Tabla de reportes con badges y datos del reportante/reportado.
- `src/components/admin/AdminPagination.tsx`: Control de paginación numerada.
- `src/components/admin/AdminEvidenceGallery.tsx`: Galería de evidencias con visor ampliado.
- `src/components/admin/ApplySanctionModal.tsx`: Modal para aplicar baneo o restricción temporal.
- `src/components/admin/ActiveSanctionCard.tsx`: Tarjeta de sanción vigente con revocación.
- `src/pages/admin/AdminDashboardPage.tsx`: Pantalla principal del administrador (`/admin`).
- `src/pages/admin/AdminReportDetailPage.tsx`: Pantalla de detalle de reporte (`/admin/reportes/:id`).

### Archivos Existentes a Modificar
- `src/types/auth.ts`: Extensión de `UserRole` (`'ADMIN'`), tipos de feedback y payloads de sanción.
- `src/services/apiClient.ts`: Interceptor de respuesta para error 403 de sanciones e idempotencia.
- `src/services/authService.ts`: Reconocimiento de `ADMIN` en sesión y mapeo de errores 403 de sanciones en login.
- `src/context/AuthContext.tsx`: Blindaje de hidratación para `ADMIN`, omisión de selector de rol dual y listener del evento de sanción.
- `src/components/routing/ProtectedRoute.tsx`: Soporte de rol `ADMIN` y redirección defensiva fuera de rutas generales.
- `src/App.tsx`: Incorporación de rutas `/admin`, redirección en `RootRoute` y ajuste en `AppLayout`.
- `src/components/layout/Header.tsx`: Menú contextual de usuario para rol `ADMIN`.
- `src/components/layout/DashboardLayout.tsx`: Redirección defensiva si el usuario activo es `ADMIN`.
- `src/pages/LoginPage.tsx`: Redirección a `/admin` para usuarios administradores y lectura de aviso flash de sanción.
- `src/components/auth/LoginForm.tsx`: Renderizado de alertas de baneo/restricción con fecha formateada sin botón de reenvío.
- `src/pages/MyProfilePage.tsx`: Redirección defensiva a `/admin` si `user.role === 'ADMIN'`.
- `src/pages/EditProfilePage.tsx`: Redirección defensiva a `/admin` si `user.role === 'ADMIN'`.
- `src/pages/ClientProfilePage.tsx`: Incorporación de `ReportUserButton` en encabezado con detección agnóstica de perfil propio.
- `src/pages/ProfessionalProfilePage.tsx`: Incorporación de `ReportUserButton` en `ProfileHeader` con detección agnóstica de perfil propio.

---

## Existing Tests Affected & Required Updates

1. **`src/services/authService.test.ts`**:
   - Validar que `isUserSession` retorne `true` para sesiones con `role: 'ADMIN'`.
   - Validar que `toAuthServiceError` y `toGoogleLoginError` retornen `account_banned` y `account_restricted` ante respuestas 403 con esos códigos, sin mapear a `unverified_account`.
2. **`src/services/apiClient.test.ts`**:
   - Probar el interceptor de respuesta: emite `al_toque:account_sanctioned` ante 403 en endpoints protegidos con código de sanción.
   - Probar que ignora llamadas a `/api/v1/login`.
   - Probar idempotencia (rechaza múltiples 403 simultáneos pero emite una sola notificación).
3. **`src/context/AuthContext.test.tsx`**:
   - Validar que la hidratación de sesión con `role: 'ADMIN'` no invoque los servicios de perfil de cliente o profesional.
   - Validar que el evento `al_toque:account_sanctioned` invoque `logout()`.
4. **`src/components/routing/ProtectedRoute.test.tsx`**:
   - Validar que rutas con `allowedRoles={['ADMIN']}` permitan acceso solo a administradores.
   - Validar que un administrador intentando acceder a una ruta protegida general sea redirigido a `/admin`.
5. **`src/App.test.tsx`**:
   - Validar que `RootRoute` redirija a `/admin` cuando la sesión activa es de un `ADMIN`.
6. **`src/components/layout/Header.test.tsx`**:
   - Validar que para un usuario `ADMIN` el dropdown de perfil muestre "Panel de administración" y "Cerrar sesión", omitiendo "Mi perfil", "Editar perfil", favoritos y conmutación de roles.
7. **`src/components/auth/LoginForm.test.tsx` / `src/pages/LoginPage.test.tsx`**:
   - Validar la visualización del aviso de cuenta suspendida permanentemente sin opción de reenviar verificación.
   - Validar el aviso de cuenta restringida con fecha formateada en español.
   - Validar la redirección a `/admin` tras login exitoso de un administrador.
8. **`src/pages/MyProfilePage.test.tsx` y `src/pages/EditProfilePage.test.tsx`**:
   - Validar la redirección a `/admin` cuando el usuario autenticado tiene rol `ADMIN`.
9. **`src/components/layout/DashboardLayout.test.tsx`**:
   - Validar la redirección a `/admin` cuando un admin monta el layout de dashboard.

---

## Proposed Implementation Phases (One Commit Per Phase)

### Fase 1: Tipos, DTOs y Servicios Base (Commit 1)
- **Objetivo**: Crear los contratos y clientes HTTP para reportes y administración.
- **Archivos**:
  - `src/types/reports.ts` (nuevo)
  - `src/types/admin.ts` (nuevo)
  - `src/types/auth.ts` (modificado)
  - `src/services/reportService.ts` (nuevo)
  - `src/services/adminService.ts` (nuevo)
  - `src/services/reportService.test.ts` (nuevo)
  - `src/services/adminService.test.ts` (nuevo)

### Fase 2: Soporte del Rol `ADMIN` en Sesión y Enrutamiento (Commit 2)
- **Objetivo**: Extender `UserRole` en sesión, hidratación segura en `AuthContext`, protección de rutas y adaptaciones en cabeceras y páginas de perfil.
- **Archivos**:
  - `src/services/authService.ts` (modificado)
  - `src/context/AuthContext.tsx` (modificado)
  - `src/components/routing/ProtectedRoute.tsx` (modificado)
  - `src/App.tsx` (modificado)
  - `src/components/layout/Header.tsx` (modificado)
  - `src/components/layout/DashboardLayout.tsx` (modificado)
  - `src/pages/MyProfilePage.tsx` (modificado)
  - `src/pages/EditProfilePage.tsx` (modificado)
  - `src/pages/LoginPage.tsx` (modificado)
  - Tests asociados actualizados (`Header.test.tsx`, `ProtectedRoute.test.tsx`, `AuthContext.test.tsx`, `authService.test.ts`).

### Fase 3: Gestión de Cuentas Sancionadas en Login y Peticiones (Commit 3)
- **Objetivo**: Interceptor de sanciones en `apiClient`, mapeo de feedback en `authService` y presentación en `LoginForm` y `LoginPage`.
- **Archivos**:
  - `src/services/apiClient.ts` (modificado)
  - `src/services/authService.ts` (modificado)
  - `src/components/auth/LoginForm.tsx` (modificado)
  - `src/pages/LoginPage.tsx` (modificado)
  - `src/services/apiClient.test.ts` (modificado)
  - `src/components/auth/LoginForm.test.tsx` (modificado)

### Fase 4: Módulo de Reportar Usuario en Fichas Públicas (Commit 4)
- **Objetivo**: Modal de reporte, validación de causas y fotos, previsualización, confirmación visual con autocierre e integración del botón en fichas públicas ajenas.
- **Archivos**:
  - `src/hooks/useReportUser.ts` (nuevo)
  - `src/components/reports/ReportUserButton.tsx` (nuevo)
  - `src/components/reports/ReportUserModal.tsx` (nuevo)
  - `src/pages/ClientProfilePage.tsx` (modificado)
  - `src/pages/ProfessionalProfilePage.tsx` (modificado)
  - Tests unitarios de botón, modal y hook (`ReportUserButton.test.tsx`, `ReportUserModal.test.tsx`).

### Fase 5: Panel de Administración y Moderación (Commit 5)
- **Objetivo**: Layout en slate oscuro, dashboard con métricas, listado de reportes con filtros y paginación numerada, detalle con visor de evidencias seguro y modal de aplicación/revocación de sanciones.
- **Archivos**:
  - `src/hooks/useAdminEvidence.ts` (nuevo)
  - `src/hooks/useAdminReports.ts` (nuevo)
  - `src/hooks/useAdminReportDetail.ts` (nuevo)
  - `src/components/admin/AdminLayout.tsx` (nuevo)
  - `src/components/admin/AdminSummaryCards.tsx` (nuevo)
  - `src/components/admin/AdminReportsFilter.tsx` (nuevo)
  - `src/components/admin/AdminReportsTable.tsx` (nuevo)
  - `src/components/admin/AdminPagination.tsx` (nuevo)
  - `src/components/admin/AdminEvidenceGallery.tsx` (nuevo)
  - `src/components/admin/ApplySanctionModal.tsx` (nuevo)
  - `src/components/admin/ActiveSanctionCard.tsx` (nuevo)
  - `src/pages/admin/AdminDashboardPage.tsx` (nuevo)
  - `src/pages/admin/AdminReportDetailPage.tsx` (nuevo)
  - Tests unitarios y de integración para el panel y sus componentes.

### Fase 6: Verificación Final y Calidad del Repositorio (Commit 6)
- **Objetivo**: Ejecución de las suites completas de verificación de tipos, linter y cobertura de tests.
- **Archivos**:
  - Ajustes finales de tipado y tests de integración general (`App.test.tsx`, `DashboardPage.test.tsx`).
