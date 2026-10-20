# Research & Technical Decisions: Ver Perfil del Cliente (US 32)

Este documento consolida las decisiones técnicas, patrones de diseño de componentes, estrategia de routing y tipado para la visualización del perfil del Cliente consumido por profesionales en AlToque.

---

## 1. Estrategia de Enrutamiento y Navegación (Routing)

### Contexto
El profesional debe acceder al perfil del cliente mediante URL directa desde el detalle de una Solicitud o desde un chat activo. El `react-router-dom` ya está adoptado en el proyecto desde la US 31 (`/profesionales/:id`), por lo que debe reutilizarse el mismo mecanismo.

### Decisión
Reutilizar **`react-router-dom`** (ya presente en `src/App.tsx`) añadiendo:
- `/clients/:clientId`: `ClientProfilePage`
- `/clientes/:clientId`: `ClientProfilePage` (alias en español)
- El componente obtiene el parámetro mediante `useParams<{ clientId: string }>()` y admite además un prop `clientId?` opcional para pruebas directas.

### Rationale
- **Consistencia y escalabilidad**: un único router declarativo evita mecanismos de navegación paralelos y habilita deep linking compartido de perfiles de cliente.
- **Patrón probado**: replica el enfoque validado en US 31 (parámetro por `useParams`, botón volver con `useNavigate(-1)`).

### Alternativas Consideradas
- **Enrutamiento por estado en memoria**: *Rechazado* por romper el deep linking y la consistencia con las rutas existentes.

---

## 2. Conveniencia de Identificación (Long vs UUID)

### Contexto
El backend identifica a los usuarios con `BIGSERIAL` (Long numérico): el controlador declara `@PathVariable("clientId") Long clientId`. El frontend debe validar el parámetro de ruta antes de consultar y diferenciar el error 400 (formato) del 404 (inexistente).

### Decisión
- Validar client-side que el parámetro sea un **entero positivo seguro** (`/^\d+$/` + `Number.isSafeInteger` + `> 0`) en `clientProfileService.isValidClientId`.
- Ante ID inválido, el hook emite inmediatamente el estado `INVALID_ID` (400) **sin emitir la petición de red**, evitando llamadas innecesarias.
- El tipado del DTO replica el `ClientProfileResponseDTO` del backend: `clientId: number`.

> **Nota**: el contrato OpenAPI `client-profile-api.yaml` del backend documenta el identificador como `uuid`, pero la implementación real (`ClientProfileController`) usa `Long`. El frontend se alinea con la **implementación**: entero numérico. Este desvío de documentación quedó registrado para corrección en el backend.

---

## 3. Arquitectura del Hook y Capa de Servicios

### Contexto
Constitución del Frontend, Principio I (*Component & Service Separation*): los componentes nunca realizan llamadas HTTP directas.

### Decisión
1. **Servicio (`src/services/clientProfile.ts`)**:
   - `getClientProfile(clientId, token?)` con `apiClient.get<ClientProfile>(`/api/v1/clients/${id}/profile`)`.
   - Error tipado propio `ClientProfileApiError` que transporta `statusCode`, el cuerpo `ApiErrorResponse` y la marca `isNetworkError`.
2. **Hook (`src/hooks/useClientProfile.ts`)**:
   - Estado reactivo `ClientProfileUIState` (`isLoading`, `data`, `errorType`, `errorMessage`, `statusCode`).
   - Traducción de errores a mensajes en español (`ERROR_MESSAGES`) diferenciados por `INVALID_ID` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `NETWORK_ERROR` y `UNKNOWN`.
   - `retry()` para reintentar sin recargar la pestaña.

### Rationale
- Un único lugar (`apiClient`) administra `VITE_API_BASE_URL` y el token Bearer, cumpliendo los Principios I y IV.
- La separación servicio → hook → componentes permite probar cada capa aisladamente (tests del servicio, del hook y de componentes con Vitest + React Testing Library).

---

## 4. Iconografía y Elementos Visuales

### Contexto
La pantalla requiere estrellas de reputación, metricidad de actividad, estado de carga y errores con acciones.

### Decisión
- Reutilizar componentes de UI del proyecto (`Button` para acciones de reintentar y volver).
- Iconos SVG inline livianos en el esqueleto de carga (spinner con `animate-pulse`), sin dependencias nuevas varias.
- Avatar con fallback de iniciales calculadas del `fullName` (máximo 2 letras, `getInitials`), paleta de Cliente (`#178052`).
- Fechas y textos localizados con `Intl.DateTimeFormat('es-AR')` ("Miembro desde enero de 2026", fechas de reseñas "10 de octubre de 2026").

### Rationale
- Cero dependencias adicionales reducen el bundle y mantienen consistencia visual con US 31.

---

## 5. Leyenda de Visibilidad de Reseñas

### Contexto
Los comentarios sobre clientes solo los ve la comunidad de profesionales (criterio AC-5 de la spec).

### Decisión
- `ClientReviewsList` incluye la leyenda fija de visibilidad ("solo para profesionales") en el encabezado de la sección, aplicada estilísticamente como nota informativa.

---

## 6. Pruebas

### Decisión
- **Unitarias**: `clientProfileService.test.ts` (validación de ID, éxito, errores por código HTTP y red) y `useClientProfile.test.ts` (transiciones de estado, `retry`).
- **Componentes / Integración**: `ClientProfileComponents.test.tsx`, `ClientProfilePage.test.tsx` y `App.test.tsx` (render por estado, rutas y navegación).
- Ejecución con `npm test`, tipado estricto con `npm run typecheck` y lint con `npm run lint`.
