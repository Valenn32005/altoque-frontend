# Research & Technical Decisions: Guardado de profesionales en Favoritos (Frontend)

**Feature**: Guardado de profesionales en Favoritos (Frontend) (US-20)
**Date**: 2026-10-30

## Decision 1: Estructura del Servicio API y Cliente HTTP

- **Decision**: Crear `src/services/favoritesService.ts` consumiendo la instancia compartida de `apiClient` (`src/services/apiClient.ts`).
- **Rationale**: 
  - La Constitución del proyecto (Principio I: Component & Service Separation) prohíbe llamadas directas en componentes de UI y exige centralizar la comunicación en `src/services/`.
  - `apiClient` ya está preconfigurado con `baseURL: import.meta.env.VITE_API_BASE_URL`, interceptor de autenticación con Bearer token JWT e interceptor de 401 para limpiar sesión ante token expirado.
- **Endpoints implementados**:
  - `PUT /api/v1/clients/me/favorites/{professionalId}`: Devuelve status 204 No Content.
  - `DELETE /api/v1/clients/me/favorites/{professionalId}`: Devuelve status 204 No Content.
  - `GET /api/v1/clients/me/favorites/{professionalId}`: Devuelve `{ isFavorite: boolean }` (HTTP 200).
  - `GET /api/v1/clients/me/favorites?page={page}&size={size}`: Devuelve listado paginado `PaginatedResponse<FavoriteProfessionalItem>` (HTTP 200).
- **Alternatives considered**:
  - Usar `fetch` nativo directamente: Descartado por violar Principio I y requerir duplicación de interceptores y manejo de tokens.

## Decision 2: Arquitectura del Hook de Estado Optimista (`useFavorite`)

- **Decision**: Crear `src/hooks/useFavorite.ts` que reciba `professionalId` y maneje:
  - Estado: `isFavorite` (boolean), `isLoading` (boolean inicial), `isToggling` (boolean durante la mutación), `error` (string | null).
  - Mutación: Función `toggleFavorite()` con **Optimistic Update**.
  - Mecanismo de rollback: Si `isFavorite` pasa de `false` a `true` antes de enviar el PUT al backend y el request falla (error de red o status >= 400), se restaura inmediatamente al valor anterior (`false`), se registra el error y se notifica al usuario.
  - Prevención de doble clic: Si `isToggling` es `true`, llamadas subsecuentes a `toggleFavorite()` se ignoran inmediatamente y el botón se desactiva visualmente (`disabled`).
  - Verificación de Rol: Solo consulta el estado inicial y ejecuta mutaciones si `user?.role === 'CLIENT'`.
- **Rationale**:
  - Provee retroalimentación visual instantánea (< 100 ms) cumpliendo con el Criterio de Éxito SC-001.
  - Protege la integridad de la interfaz mediante rollback en caso de fallo (Principio III y SC-003).
- **Alternatives considered**:
  - Actualización pesimista (esperar respuesta del servidor antes de pintar el ícono): Descartada porque degrada la percepción de velocidad en redes lentas.

## Decision 3: Componente `FavoriteButton` y su Ubicación en `ProfileHeader`

- **Decision**: Crear `src/components/profile/FavoriteButton.tsx` (o `src/components/ui/FavoriteButton.tsx`) y ubicarlo en `ProfileHeader.tsx` junto al título / cabecera del perfil profesional.
- **Rationale**:
  - Es el punto de mayor visibilidad en el perfil público del profesional.
  - Si el usuario no está autenticado o no es rol CLIENT:
    - Si no está autenticado: se renderiza con feedback accesible (al hacer click redirige a `/login` o muestra tooltip informativo).
    - Si es rol `PROFESSIONAL`: no se renderiza o se mantiene deshabilitado sin opción de guardado.
  - Estilos con Tailwind usando tokens oficiales: `text-brand-red`, `hover:bg-brand-red-tint`, transiciones suaves, ícono `Heart` o `Star` de `lucide-react` (usaremos `Heart` con relleno `fill-brand-red` cuando esté activo y contorno cuando no).
- **Alternatives considered**:
  - Floating Action Button (FAB) en la esquina inferior: Descartado por no respetar la maqueta de referencia de `ProfileHeader`.

## Decision 4: Página y Componentes para `MyFavorites` (Vista de Listado)

- **Decision**: Crear `src/pages/MyFavoritesPage.tsx` y su ruta `/favoritos` (o `/mis-favoritos`) protegida con `<ProtectedRoute allowedRoles={['CLIENT']}>`.
  - Crear hook auxiliar `useFavoritesList.ts` para paginación y mutaciones locales (quitar favorito de la lista actual sin recargar).
  - Estados cubiertos:
    - **Loading**: Esqueletos de tarjeta reutilizando `rounded-card animate-pulse`.
    - **Empty**: Mensaje amigable con ícono, texto "Aún no guardaste profesionales en favoritos" y botón CTA "Explorar profesionales" que redirige a `/buscar` o `/`.
    - **Error**: Alerta de error con botón "Reintentar".
    - **Paginación**: Controles de página anterior/siguiente con indicador "Página X de Y".
- **Rationale**:
  - Cumple los requerimientos FR-006, FR-007, FR-008 y la Constitución sobre fidelidad visual y manejo de estados.

## Decision 5: Integración en Navegación y Panel del Cliente

- **Decision**:
  1. Integrar el acceso directo a "Mis Favoritos" en el dropdown del `Header.tsx` para usuarios con rol `CLIENT`.
  2. En `DashboardPage.tsx`, reemplazar la sección estática de ejemplo `FAVORITES` (mock) por un resumen dinámico o un CTA directo que conduzca a `/mis-favoritos`, además de un botón "Ver todos mis favoritos".
  3. Definir la constante `FAVORITES_PATH = '/mis-favoritos'` en `src/constants/routes.ts`.
- **Rationale**:
  - Cumple el criterio SC-002 de acceso en no más de 2 clics desde cualquier vista autenticada de cliente.
