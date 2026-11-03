# Quickstart & Verification Guide: US 35 - Reporte de Usuarios y Moderación

**Feature Directory**: `specs/35-reporte-usuarios`  
**Date**: 2026-11-03  
**Status**: Ready for Verification  

---

## 1. Verificación Rápida de Entorno y Tipos

```bash
# Verificar tipos TypeScript en modo estricto
npm run typecheck

# Ejecutar el linter para comprobar estándares de código
npm run lint

# Ejecutar la suite de tests unitarios
npm run test
```

---

## 2. Escenarios de Prueba Automatizada (Vitest)

### Escenario 1: Botón de Reporte en Fichas Públicas
- **Archivo**: `src/components/reports/ReportUserButton.test.tsx`
- **Casos a validar**:
  1. Renderiza el botón si el usuario autenticado es `CLIENT` en una ficha ajena de profesional o cliente.
  2. Renderiza el botón si el usuario autenticado es `PROFESSIONAL` en una ficha ajena.
  3. No renderiza el botón si el usuario no está autenticado (`user === null`).
  4. No renderiza el botón si `user.role === 'ADMIN'`.
  5. No renderiza el botón en la ficha de cliente si `user.id === clientId` (independiente de si su rol activo es Cliente o Profesional).
  6. No renderiza el botón en la ficha de profesional si `user.professionalId === id` (independiente del rol activo).

### Escenario 2: Modal de Reporte y Validación de Formulario
- **Archivo**: `src/components/reports/ReportUserModal.test.tsx`
- **Casos a validar**:
  1. Botón de envío deshabilitado inicialmente (sin causas seleccionadas).
  2. Al marcar "Otro motivo" (`OTRO`), se despliega el campo de descripción y el botón sigue deshabilitado hasta que se escribe texto.
  3. Al seleccionar un archivo no permitido (.gif o > 5 MB), se muestra mensaje de error y el archivo no se agrega.
  4. Permite agregar hasta 5 fotos válidas (.jpg/.png) con previsualización y botón de quitar.
  5. Al enviar con éxito, muestra la pantalla intermedia de confirmación con autocierre.
  6. Maneja error 409 mostrando *"Ya reportaste a este usuario"*.

### Escenario 3: Manejo de Sanciones en Login y Request Interceptor
- **Archivos**: `src/services/authService.test.ts`, `src/services/apiClient.test.ts`, `src/components/auth/LoginForm.test.tsx`
- **Casos a validar**:
  1. Login con 403 y `ACCOUNT_BANNED` mapea a `account_banned` sin botón de reenviar verificación.
  2. Login con 403 y `ACCOUNT_RESTRICTED` mapea a `account_restricted` mostrando la fecha formateada en español.
  3. Interceptor de `apiClient` ignora 403 en `/api/v1/login`.
  4. Interceptor de `apiClient` en petición autenticada normal con 403 y `ACCOUNT_BANNED` emite evento `al_toque:account_sanctioned` e impide emisiones duplicadas concurrentes.

### Escenario 4: Panel de Administración y Rutas de Admin
- **Archivos**: `src/pages/admin/AdminDashboardPage.test.tsx`, `src/pages/admin/AdminReportDetailPage.test.tsx`, `src/components/routing/ProtectedRoute.test.tsx`
- **Casos a validar**:
  1. Usuario no admin es bloqueado en `/admin` mostrando pantalla de "sin permiso".
  2. Usuario admin en `/dashboard` o `/mi-perfil` es redirigido a `/admin`.
  3. Visualización de tarjetas métricas desde `GET /api/v1/admin/dashboard/summary`.
  4. Filtrado por estado (`PENDIENTE`, `REVISADO`, `DESESTIMADO`) y paginación numerada.
  5. Detalle de reporte con galería de evidencias y modal de sanción con validación de duración y confirmación explícita para baneo.

---

## 3. Guía de Prueba Manual de Flujo Completo

1. **Flujo de Reportar**:
   - Iniciar sesión como Cliente (`juan@example.com` / `Password123!`).
   - Visitar el perfil público de un profesional (`/profesionales/a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d`).
   - Verificar la presencia del botón "Reportar usuario" en la esquina de la cabecera.
   - Abrir el modal, seleccionar "Fraude" y "Otro motivo", escribir una descripción y adjuntar una imagen válida.
   - Enviar y constatar la confirmación visual y el cierre automático a los 2.5 segundos.
2. **Flujo de Moderación**:
   - Iniciar sesión como Administrador (`admin@altoque.com` / `AdminPass123!`).
   - Constatar la llegada inmediata a `/admin` con tema visual en slate oscuro.
   - Observar los contadores del resumen y buscar el reporte recién creado en la tabla.
   - Entrar al detalle del reporte, inspeccionar la evidencia ampliada en el visor.
   - Presionar "Marcar como revisado" o aplicar una restricción temporal de 7 días.
3. **Flujo de Usuario Sancionado**:
   - Iniciar sesión con el usuario sancionado.
   - Verificar que en el login aparece la alerta roja/ámbar indicando que la cuenta está temporalmente restringida hasta la fecha programada.
   - Constatar que no aparece el botón "Reenviar correo de verificación".
