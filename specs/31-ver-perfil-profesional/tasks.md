# Tasks: Visualización del Perfil del Profesional (US 31)

**Feature Branch**: `feature/us-31-ver-perfil-profesional`  
**Input**: Feature specification from `specs/31-ver-perfil-profesional/spec.md` and architecture plan from `specs/31-ver-perfil-profesional/plan.md`  
**Target Output**: Public professional profile page (`/profesionales/:id`) in AlToque frontend

---

## Phase 1: Setup (Shared Infrastructure & Dependencies)

**Purpose**: Instalar dependencias de routing e iconografía requeridas por el plan de diseño y configurar la base tipográfica y cromática.

- [x] T001 Instalar dependencias de enrutamiento e iconografía (`react-router-dom`, `lucide-react`) en `package.json`
- [x] T002 [P] Verificar configuración de tokens de diseño y fuentes Poppins/Figtree en `tailwind.config.js` y `src/index.css` conforme a `docs/ui-reference/base.html`
- [x] T003 [P] Configurar utilitario de validación de formato UUID v4 (`/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i`) en `src/utils/uuid.ts` y sus pruebas unitarias en `src/utils/uuid.test.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Crear las definiciones de tipos DTOs, la capa de servicios HTTP y el custom hook reactivo que bloquean la implementación de todas las historias de usuario.

**⚠️ CRITICAL**: El trabajo en las historias de usuario de UI comenzará una vez completada esta fase.

- [x] T004 [P] Crear modelos de tipos y DTOs inmutables (`ProfessionalProfile`, `Trade`, `Specialty`, `Credential`, `RatingSummary`, `Review`, `PortfolioItem`, `ProfileFetchError`, `UseProfessionalProfileResult`) con estricta paridad de DTOs en `src/types/professional.ts`
- [x] T005 [P] Implementar servicio `professionalService.getProfessionalProfile(id: string)` consumiendo `apiClient.get<ProfessionalProfile>('/api/professionals/' + id)` en `src/services/professionalService.ts`
- [x] T006 [P] Crear pruebas unitarias para `professionalService` validando deserialización de 200 OK y propagación de errores HTTP 404/500 en `src/services/professionalService.test.ts`
- [x] T007 Implementar custom hook `useProfessionalProfile(id)` con manejo de estados reactivos (`profile`, `isLoading`, `error`, `refetch`) y validación previa de UUID en `src/hooks/useProfessionalProfile.ts`
- [x] T008 Crear pruebas unitarias para `useProfessionalProfile` cubriendo éxito, UUID inválido, error 404 y función `refetch` en `src/hooks/useProfessionalProfile.test.ts`

**Checkpoint**: Base de datos, tipos y comunicación de red lista para el desarrollo concurrente de componentes visuales.

---

## Phase 3: User Story 1 - Consulta integral del perfil público de un Profesional (Priority: P1) 🎯 MVP

**Goal**: Permitir al cliente consultar la ficha pública consolidada del profesional: identidad (foto, nombre), oficios y especialidades, credenciales validadas, puntuación acumulada, lista de reseñas y galería de portfolio.

**Independent Test**: Navegar con un UUID válido a `/profesionales/:id` y verificar en pantalla la cabecera completa con avatar e insignias, listado de especialidades agrupadas, tarjeta de credenciales declaradas, promedio de calificación con estrellas, reseñas recientes y fotos del portfolio.

### Tests for User Story 1 ⚠️

- [x] T009 [P] [US1] Crear pruebas unitarias para el componente `ProfileHeader` en `src/components/profile/ProfileHeader.test.tsx`
- [x] T010 [P] [US1] Crear pruebas unitarias para el componente `CredentialsCard` en `src/components/profile/CredentialsCard.test.tsx`
- [x] T011 [P] [US1] Crear pruebas unitarias para `ReviewsList` y `ReviewCard` en `src/components/profile/ReviewsList.test.tsx`
- [x] T012 [P] [US1] Crear pruebas unitarias para `PortfolioGallery` en `src/components/profile/PortfolioGallery.test.tsx`
- [x] T013 [P] [US1] Crear pruebas de integración para la página `ProfessionalProfilePage` renderizando datos completos en `src/pages/ProfessionalProfilePage.test.tsx`

### Implementation for User Story 1

- [x] T014 [P] [US1] Implementar componente `ProfileHeader` en `src/components/profile/ProfileHeader.tsx` renderizando avatar redondo en `bg-brand-blue` o foto, nombre en `font-heading`, badges de oficios y botón CTA de contacto
- [x] T015 [P] [US1] Implementar componente `SpecialtiesList` en `src/components/profile/SpecialtiesList.tsx` desplegando las especialidades asociadas a los oficios del profesional
- [x] T016 [P] [US1] Implementar componente `CredentialsCard` en `src/components/profile/CredentialsCard.tsx` exhibiendo credenciales declaradas (matrícula con emisor y número; declaración jurada), sin insignias ni textos que afirmen verificación por AlToque
- [x] T017 [P] [US1] Implementar componente `RatingSummaryCard` en `src/components/profile/RatingSummaryCard.tsx` mostrando promedio de 1 a 5 con estrellas en color `text-brand-green-dark` y conteo total de calificaciones
- [x] T018 [P] [US1] Implementar componentes `ReviewCard` y `ReviewsList` en `src/components/profile/ReviewCard.tsx` y `src/components/profile/ReviewsList.tsx` con fecha, cliente, comentario y servicio realizado
- [x] T019 [P] [US1] Implementar componente `PortfolioGallery` en `src/components/profile/PortfolioGallery.tsx` con cuadrícula de fotografías de proyectos previos, títulos y visualización modal ampliada
- [x] T020 [US1] Implementar página principal `ProfessionalProfilePage` en `src/pages/ProfessionalProfilePage.tsx` integrando todos los subcomponentes con el hook `useProfessionalProfile`

**Checkpoint**: User Story 1 (MVP) completamente funcional y verificable de manera aislada con datos completos.

---

## Phase 4: User Story 2 - Navegación fluida y puntos de acceso al Perfil (Priority: P2)

**Goal**: Conectar el perfil a la arquitectura de enrutamiento SPA mediante la ruta `/profesionales/:id`, permitiendo navegación desde cotizaciones/búsqueda y retorno fluido con el botón de regreso.

**Independent Test**: Acceder a una ruta `/profesionales/:id` desde la barra de direcciones o clic en un enlace de profesional, verificar que se extraiga el parámetro `:id` correctamente y validar que el botón de volver atrás retorne a la vista previa.

### Tests for User Story 2 ⚠️

- [x] T021 [P] [US2] Crear pruebas de navegación y routing para la ruta `/profesionales/:id` en `src/App.test.tsx`

### Implementation for User Story 2

- [x] T022 [US2] Configurar `BrowserRouter` y las rutas (`/` para `HomePage`, `/profesionales/:id` para `ProfessionalProfilePage`, y `*` para 404) en `src/App.tsx`
- [x] T023 [US2] Integrar botón de regreso accesible con ícono `ArrowLeft` de `lucide-react` en `src/components/profile/ProfileHeader.tsx` invocando `useNavigate(-1)` con fallback a `/`
- [x] T024 [P] [US2] Incorporar enlace o tarjeta navegable hacia `/profesionales/:id` en `src/pages/HomePage.tsx` como punto de entrada de muestra

**Checkpoint**: Historias 1 y 2 integradas; navegación y deep-linking operativos.

---

## Phase 5: User Story 3 - Manejo de estados sin contenido (Empty States) y Casos Borde (Priority: P2)

**Goal**: Garantizar una presentación visual elegante y comprensible cuando el profesional no posea reseñas acumuladas, fotos en su portfolio ni credenciales registradas.

**Independent Test**: Consultar un perfil nuevo sin calificaciones ni portfolio y verificar que se muestre "Profesional sin calificaciones registradas", el portfolio se colapse o exponga un mensaje amigable, y no se muestren reclamos de verificación por parte de la plataforma.

### Tests for User Story 3 ⚠️

- [x] T025 [P] [US3] Crear pruebas unitarias para estados vacíos de reseñas ("Profesional sin calificaciones registradas") en `src/components/profile/ReviewsList.test.tsx`
- [x] T026 [P] [US3] Crear pruebas unitarias para estados vacíos de portfolio en `src/components/profile/PortfolioGallery.test.tsx`
- [x] T027 [P] [US3] Crear pruebas unitarias para profesional sin credenciales registradas en `src/components/profile/CredentialsCard.test.tsx`

### Implementation for User Story 3

- [x] T028 [US3] Implementar estado vacío en `src/components/profile/ReviewsList.tsx` cuando `ratingSummary.hasReviews === false` o `reviews.length === 0` con texto claro "Profesional sin calificaciones registradas"
- [x] T029 [US3] Implementar estado vacío elegante en `src/components/profile/PortfolioGallery.tsx` cuando `portfolio.length === 0` sin romper la grilla
- [x] T030 [US3] Asegurar que `src/components/profile/CredentialsCard.tsx` omita el distintivo de matrícula oficial si no existen credenciales con `type === 'OFFICIAL_LICENSE'` y `isVerified === true`
- [x] T031 [US3] Incorporar soporte para truncado y botón "ver más / ver menos" en opiniones extensas (> 240 caracteres) en `src/components/profile/ReviewCard.tsx`

**Checkpoint**: Todos los casos borde y estados vacíos renderizan sin anomalías visuales en resoluciones móviles y desktop.

---

## Phase 6: User Story 4 - Resiliencia ante fallos de red y perfiles inexistentes (Priority: P3)

**Goal**: Proporcionar retroalimentación visual inmediata con skeleton loaders durante la carga, y pantallas informativas ante 404 (no encontrado / ID inválido) o errores de conexión con botón de reintento.

**Independent Test**: Simular latencia de red para observar los skeletons animados; navegar a un UUID inexistente y validar pantalla amigable 404; apagar la red y validar pantalla con botón "Reintentar" que refresca los datos.

### Tests for User Story 4 ⚠️

- [x] T032 [P] [US4] Crear pruebas unitarias para el componente skeleton loader en `src/components/profile/ProfileSkeleton.test.tsx`
- [x] T033 [P] [US4] Crear pruebas unitarias para el componente de error y reintento en `src/components/profile/ProfileErrorView.test.tsx`
- [x] T034 [P] [US4] Crear pruebas de integración en `src/pages/ProfessionalProfilePage.test.tsx` verificando la transición entre estados: carga -> error -> reintento exitoso

### Implementation for User Story 4

- [x] T035 [P] [US4] Implementar componente `ProfileSkeleton` en `src/components/profile/ProfileSkeleton.tsx` con animación pulsante de Tailwind replicando la distribución de cabecera, credenciales, reseñas y portfolio
- [x] T036 [P] [US4] Implementar componente `ProfileErrorView` en `src/components/profile/ProfileErrorView.tsx` distinguiendo error 404 ("Profesional no encontrado" con botón al inicio) de error de conexión/500 ("Error de conexión" con botón "Reintentar")
- [x] T037 [US4] Integrar `ProfileSkeleton` y `ProfileErrorView` dentro de `src/pages/ProfessionalProfilePage.tsx` conectando el botón de reintento con la función `refetch` del hook

**Checkpoint**: Pantalla completamente resiliente a condiciones de red adversas y enlaces caídos.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificación de estándares de código, paridad visual con la maqueta de referencia y validación final de suite de pruebas.

- [x] T038 [P] Verificar paridad estética de los componentes con `docs/ui-reference/base.html` (bordes `rounded-card`, botones `rounded-full`, paleta `brand-*` e iconografía consistente)
- [x] T039 [P] Ejecutar validación de tipado estricto sin uso de `any` con `npm run typecheck`
- [x] T040 [P] Ejecutar análisis estático y reglas de formato con `npm run lint`
- [x] T041 Ejecutar la suite completa de pruebas unitarias y de integración con `npm test` asegurando 100% de tests pasando
- [ ] T042 Ejecutar validación manual de escenarios descritos en `specs/31-ver-perfil-profesional/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    Setup["Phase 1: Setup"] --> Foundational["Phase 2: Foundational (Types, Service, Hook)"]
    Foundational --> US1["Phase 3: User Story 1 (P1 - Core Profile MVP)"]
    Foundational --> US2["Phase 4: User Story 2 (P2 - Routing & Navigation)"]
    US1 --> US3["Phase 5: User Story 3 (P2 - Empty States & Edge Cases)"]
    US1 --> US4["Phase 6: User Story 4 (P3 - Skeletons & Error Resilience)"]
    US2 --> Polish["Phase 7: Polish & Verification"]
    US3 --> Polish
    US4 --> Polish
```

### User Story Dependencies

- **User Story 1 (P1)**: Requiere únicamente la fase Foundational (T001-T008). Es el núcleo del MVP.
- **User Story 2 (P2)**: Requiere Phase 1 y 2; puede desarrollarse en paralelo con US1 o secuencialmente.
- **User Story 3 (P2)**: Extiende los componentes de presentación creados en US1 (`ReviewsList`, `PortfolioGallery`, `CredentialsCard`).
- **User Story 4 (P3)**: Requiere el montaje de la página de US1 para alternar la visualización entre `ProfileSkeleton`, `ProfileErrorView` y la vista con datos.

---

## Parallel Opportunities

### Oportunidades en Foundational (Fase 2)
```bash
# Desarrollo en paralelo de tipos y servicio:
Task T004: "src/types/professional.ts"
Task T005: "src/services/professionalService.ts"
Task T006: "src/services/professionalService.test.ts"
```

### Oportunidades en User Story 1 (Fase 3)
```bash
# Subcomponentes atómicos de UI que pueden implementarse en paralelo:
Task T014: "src/components/profile/ProfileHeader.tsx"
Task T015: "src/components/profile/SpecialtiesList.tsx"
Task T016: "src/components/profile/CredentialsCard.tsx"
Task T017: "src/components/profile/RatingSummaryCard.tsx"
Task T018: "src/components/profile/ReviewCard.tsx" & "ReviewsList.tsx"
Task T019: "src/components/profile/PortfolioGallery.tsx"
```

---

## Implementation Strategy

### 1. MVP First (User Story 1)
1. Completar **Fase 1 (Setup)** y **Fase 2 (Foundational)**.
2. Implementar los componentes y página de **Fase 3 (User Story 1)**.
3. **Punto de control**: Validar la visualización de un profesional con datos mockeados en Vitest (`ProfessionalProfilePage.test.tsx`).

### 2. Entrega Incremental
1. Añadir **Fase 4 (User Story 2)** para habilitar la navegación real a `/profesionales/:id`.
2. Añadir **Fase 5 (User Story 3)** para gestionar perfiles sin reseñas o sin fotos.
3. Añadir **Fase 6 (User Story 4)** para skeletons y recuperación de errores de red.
4. Finalizar con **Fase 7 (Polish)** para garantizar cumplimiento constitucional y de diseño.
