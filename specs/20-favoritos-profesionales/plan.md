# Implementation Plan: Guardado de profesionales en Favoritos (Frontend)

**Branch**: `20-favoritos-profesionales` | **Date**: 2026-10-30 | **Spec**: [specs/20-favoritos-profesionales/spec.md](spec.md)

**Input**: Feature specification from `specs/20-favoritos-profesionales/spec.md` (US-20 Favoritos)

## Summary

Implementación integral en el frontend de la funcionalidad de Favoritos para Clientes (US-20). Permite a los usuarios con rol `CLIENT` guardar y quitar profesionales de favoritos directamente desde su perfil público con actualización optimista inmediata (<100ms) y rollback ante fallos de red. Asimismo, provee una vista dedicada y paginada (`/mis-favoritos`) accesible desde el menú del cliente y el panel principal, con soporte completo de estados (carga, vacío con llamada a la acción y error con reintento).

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto)  
**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React  
**Storage**: `localStorage` (sesión JWT existente a través de `AuthContext`)  
**Testing**: Vitest + jsdom + React Testing Library (`npm run test`)  
**Target Platform**: Navegadores Web modernos (Desktop y Mobile responsivo)  
**Project Type**: Single Page Application (SPA) con Vite 8  
**Performance Goals**: Feedback visual de toggle < 100 ms (optimistic update), carga de listado < 1s  
**Constraints**: 
- Solo visible y ejecutable para usuarios autenticados con rol `CLIENT`.
- Prohibido realizar llamadas HTTP directas desde componentes (Principio I de Constitución).
- Deshabilitación de botones durante mutación para evitar doble clic y carreras concurrentes.
- Tipado estricto sin `any` (Principio II de Constitución).
- Fidelidad visual a tokens y estilos del proyecto (Principio VI).  
**Scale/Scope**: 1 servicio API, 2 hooks personalizados, 2 componentes UI, 1 página nueva, 1 integración en navegación y perfil existente.

## Constitution Check

*GATE: All checks passed.*

- [x] **Principio I (Component & Service Separation)**: Todas las llamadas a los 4 endpoints residen exclusivamente en `src/services/favoritesService.ts`. Los componentes consumen el servicio únicamente mediante hooks (`useFavorite`, `useFavoritesList`).
- [x] **Principio II (Strict Type Safety & DTO Parity)**: Interfaces explícitas en `src/types/favorites.ts` para requests, responses y paginación. Ningún uso de `any`.
- [x] **Principio III (Client-Side State Validation & Rollback)**: Validación de rol CLIENT antes del despacho, deshabilitación de interacciones concurrentes y rollback automático al fallar la mutación.
- [x] **Principio IV (Environment-Driven Config)**: Consumo de `VITE_API_BASE_URL` centralizado en `src/services/apiClient.ts`.
- [x] **Principio VI (Visual Fidelity)**: Uso estricto de clases Tailwind y tokens del sistema (`brand-blue`, `brand-green`, `brand-red`, `rounded-card`, `rounded-full`).

## Project Structure

### Documentation (this feature)

```text
specs/20-favoritos-profesionales/
├── spec.md              # Especificación funcional de la feature
├── checklists/
│   └── requirements.md  # Validación de calidad de la especificación
├── research.md          # Decisiones de arquitectura y alternativas evaluadas
├── data-model.md        # Definición de DTOs, entidades y modelos de estado UI
├── contracts/
│   └── api-contracts.md # Contratos de endpoints backend y propiedades de componentes
├── quickstart.md        # Guía de validación manual y automatizada
├── plan.md              # Este plan de implementación
└── tasks.md             # Tareas ordenadas (generadas por /speckit-tasks)
```

### Source Code Layout

```text
src/
├── types/
│   └── favorites.ts                     # Interfaces y tipos de favoritos
├── services/
│   ├── favoritesService.ts              # Cliente API para los 4 endpoints
│   └── favoritesService.test.ts         # Tests unitarios del servicio
├── hooks/
│   ├── useFavorite.ts                   # Hook de toggle, optimistic update y rollback
│   ├── useFavorite.test.ts              # Tests de comportamiento optimista y rollback
│   ├── useFavoritesList.ts              # Hook para la lista paginada y remoción local
│   └── useFavoritesList.test.ts         # Tests de paginación y estados
├── components/
│   ├── profile/
│   │   ├── FavoriteButton.tsx           # Botón toggle en perfil profesional
│   │   ├── FavoriteButton.test.tsx      # Tests de interacción y accesibilidad
│   │   └── ProfileHeader.tsx            # Integración de FavoriteButton en el perfil
│   ├── favorites/
│   │   ├── FavoriteCard.tsx             # Tarjeta de profesional en la lista de favoritos
│   │   └── FavoriteCard.test.tsx        # Tests de renderizado y acción de remoción
│   └── layout/
│       └── Header.tsx                   # Enlace a "Mis Favoritos" en menú de usuario (rol CLIENT)
├── pages/
│   ├── MyFavoritesPage.tsx              # Vista de listado paginado con loading, empty y error
│   ├── MyFavoritesPage.test.tsx         # Tests de integración de la vista
│   ├── ProfessionalProfilePage.tsx      # Paso de props / integración con FavoriteButton
│   └── DashboardPage.tsx                # Integración de acceso a favoritos en panel de cliente
├── constants/
│   └── routes.ts                        # Definición de FAVORITES_PATH ('/mis-favoritos')
└── App.tsx                              # Registro de ruta protegida /mis-favoritos
```

---

## Plan de Implementación por Fases

### Fase 1: Capa de Tipos y Servicio API (`favoritesService.ts`)
1. Crear `src/types/favorites.ts`:
   - `FavoriteStatusResponse`: `{ isFavorite: boolean }`.
   - `FavoriteProfessionalItem`: DTO del profesional en favoritos.
   - `PaginatedFavoritesResponse`: Contrato paginado (Spring Boot).
2. Crear `src/services/favoritesService.ts`:
   - `checkIsFavorite(professionalId: string): Promise<boolean>` -> `GET /api/v1/clients/me/favorites/{professionalId}`
   - `addFavorite(professionalId: string): Promise<void>` -> `PUT /api/v1/clients/me/favorites/{professionalId}` (204)
   - `removeFavorite(professionalId: string): Promise<void>` -> `DELETE /api/v1/clients/me/favorites/{professionalId}` (204)
   - `getFavorites(page?: number, size?: number): Promise<PaginatedFavoritesResponse>` -> `GET /api/v1/clients/me/favorites?page=0&size=20`
3. Crear tests unitarios en `src/services/favoritesService.test.ts` con mock de `apiClient`.

### Fase 2: Custom Hook de Estado Optimista (`useFavorite.ts`)
1. Crear `src/hooks/useFavorite.ts`:
   - Recibe `professionalId: string` y opciones opcionales (`initialIsFavorite?: boolean`).
   - Verifica `user?.role === 'CLIENT'` desde `useAuth()`.
   - Consulta estado inicial al montar (si no se proveyó `initialIsFavorite`) mediante `favoritesService.checkIsFavorite`.
   - Función `toggleFavorite()`:
     - Guarda estado anterior (`previousState`).
     - Aplica mutación optimista inmediata: `setIsFavorite(!previousState)`.
     - Fija `isToggling = true` (bloquea clics concurrentes).
     - Ejecuta `addFavorite` o `removeFavorite`.
     - En caso de error de red o servidor: revierte a `previousState`, setea mensaje amigable en `error`, y restaura `isToggling = false`.
2. Crear tests unitarios en `src/hooks/useFavorite.test.ts` cubriendo:
   - Happy path de adición y remoción.
   - Rollback exacto tras fallo de red simulado.
   - Prevención de ejecuciones concurrentes mientras `isToggling` es verdadero.

### Fase 3: Componente `FavoriteButton` e Integración en Perfil Profesional
1. Crear `src/components/profile/FavoriteButton.tsx`:
   - Muestra ícono `Heart` (de `lucide-react`) con clases dinámicas según `isFavorite`.
   - Incluye estados: inactivo (borde gris/azul), activo (`fill-brand-red text-brand-red`), deshabilitado durante mutación (`opacity-70 cursor-not-allowed`).
   - Accesibilidad: atributos `aria-label` descriptivos ("Agregar a favoritos" / "Quitar de favoritos") y `aria-pressed`.
   - Manejo para no autenticados: al hacer clic, redirige a `/login` o muestra tooltip orientativo.
2. Integrar `FavoriteButton` en `src/components/profile/ProfileHeader.tsx`:
   - Ubicar el botón en la zona superior derecha del encabezado, junto a las acciones principales.
3. Tests en `FavoriteButton.test.tsx` y `ProfessionalProfilePage.test.tsx`.

### Fase 4: Vista `MyFavoritesPage` y Hook de Listado (`useFavoritesList`)
1. Crear `src/hooks/useFavoritesList.ts`:
   - Manejo de paginación (`page`, `pageSize`, `totalPages`, `totalElements`).
   - Función `removeFavoriteFromList(professionalId: string)`:
     - Optimistic update: remueve el elemento de la lista visible de inmediato.
     - Ejecuta `favoritesService.removeFavorite`.
     - Si falla, revierte la lista y expone alerta.
2. Crear componentes:
   - `src/components/favorites/FavoriteCard.tsx`: tarjeta con foto, nombre, oficios, reputación y botón "Quitar de favoritos".
   - `src/pages/MyFavoritesPage.tsx`:
     - Estado de carga: Esqueletos animados (`ProfileSkeleton` o tarjetas simuladas).
     - Estado vacío: Ilustración/ícono de corazón vacío, texto explicativo y botón hacia `/buscar` o `/`.
     - Estado de error: Mensaje claro con botón "Reintentar".
     - Paginación funcional con botones "Anterior" y "Siguiente".
3. Tests unitarios e integración en `MyFavoritesPage.test.tsx`.

### Fase 5: Integración en Rutas, Menú y Dashboard del Cliente
1. Registrar constante en `src/constants/routes.ts`: `export const FAVORITES_PATH = '/mis-favoritos';`.
2. Registrar ruta en `src/App.tsx`:
   - `<Route path={FAVORITES_PATH} element={<ProtectedRoute allowedRoles={['CLIENT']}><MyFavoritesPage /></ProtectedRoute>} />`.
3. Actualizar menú de usuario en `src/components/layout/Header.tsx`:
   - Agregar ítem "Mis Favoritos" exclusivo para usuarios con rol `CLIENT`.
4. Actualizar `src/pages/DashboardPage.tsx`:
   - En la sección "Favoritos", enlazar hacia `/mis-favoritos` ("Ver todos mis favoritos").

### Fase 6: Verificación y Manejo de Errores Globales
1. Validar expiración de sesión (401 interceptado por `apiClient` redirige automáticamente a `/login`).
2. Validar accesibilidad visual y responsividad (móviles y desktop).
3. Ejecutar pruebas automatizadas:
   - `npm run test`
   - `npm run typecheck`
   - `npm run lint`
