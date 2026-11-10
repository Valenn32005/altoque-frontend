# Tasks: Notificaciones dentro de la app para Cliente (US-26)

**Input**: Design documents from `specs/26-notificaciones-cliente/` (spec.md, plan.md, research.md, data-model.md, contracts/notifications-api.md, quickstart.md) and visual design reference `docs/ui-reference/Us-26.png`.

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/notifications-api.md.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., [US1], [US2], [US3], [US4])
- Includes exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparar los tipos de datos, entidades, contratos y datos base del prototipo US-26.

- [X] T001 [P] Extender tipos de notificación y categorías (`NotificationCategory`, `AppNotification` con `requestTitle`, `professionalName`, `amount`, y nuevos `NotificationType`) en `src/types/notification.ts`
- [X] T002 [P] Implementar utilidades de clasificación y formato de categorías de notificaciones en `src/utils/notificationUtils.ts`
- [X] T003 [P] Crear el mock de datos iniciales del prototipo US-26 con las notificaciones de ejemplo (Paula B. cotización $80.000, chat cerradura rota, trabajo finalizado) en `src/services/notificationService.mock.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestructura central de servicio y estado del hook `useNotifications` requerida por todas las historias de usuario.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 Actualizar `src/services/notificationService.ts` para integrar soporte de datos extendidos y delegación mock/real según entorno
- [X] T005 Extender `src/hooks/useNotifications.ts` para exponer filtrado por categorías, cálculo reactivo de contadores por categoría (`categoryCounts`), y mutaciones de estado locales
- [X] T006 Actualizar las pruebas unitarias de `src/hooks/useNotifications.test.ts` para validar las nuevas categorías y contadores

**Checkpoint**: Foundation ready - user story implementation can now begin.

---

## Phase 3: User Story 1 - Indicador y visualización del panel flotante de notificaciones (Priority: P1) 🎯 MVP

**Goal**: Permitir al cliente ver el indicador de notificaciones con badge numérico en la Topbar y Sidebar, y desplegar el popover flotante con el diseño visual exacto de `docs/ui-reference/Us-26.png`.

**Independent Test**: Iniciar sesión como cliente, verificar que el icono de campana en la Topbar y en la barra lateral muestre el badge rojo con el número de no leídas, hacer clic en la campana y comprobar que se abra el panel flotante con su cabecera y listado sin errores visuales.

### Implementation for User Story 1

- [X] T007 [P] [US1] Crear el componente visual de tarjeta de notificación `src/components/layout/NotificationCard.tsx` siguiendo estrictamente el diseño de `docs/ui-reference/Us-26.png` (iconos por tipo, título, subtítulo `Solicitud: ...`, tiempo relativo, badge de categoría y punto verde indicador para no leídas)
- [X] T008 [P] [US1] Crear el contenedor del panel flotante `src/components/layout/NotificationPopover.tsx` con cabecera ("Notificaciones", botón "Marcar todas como leídas"), cuerpo desplazable con lista de `NotificationCard` y botón inferior de historial
- [X] T009 [US1] Refactorizar `src/components/layout/NotificationBell.tsx` para integrar `NotificationPopover` con accesibilidad ARIA, cierre al presionar `Escape` o clic exterior, y anclaje superior derecho
- [X] T010 [US1] Sincronizar el badge numérico de notificaciones no leídas en el icono de notificaciones de la barra lateral (Sidebar) dentro de `src/components/layout/DashboardLayout.tsx`
- [X] T011 [US1] Actualizar pruebas unitarias de `src/components/layout/NotificationBell.test.tsx` para validar el renderizado del botón, apertura del popover y visualización del badge

**Checkpoint**: At this point, User Story 1 is fully functional and delivers an MVP for in-app notification viewing.

---

## Phase 4: User Story 2 - Filtrado por categorías de notificaciones (Priority: P2)

**Goal**: Permitir al cliente filtrar el listado de notificaciones mediante chips/píldoras ("Todas", "Mensajes", "Cotizaciones", "Estado de solicitudes", "Pagos") mostrando sus respectivos contadores.

**Independent Test**: Abrir el panel flotante, alternar entre los diferentes chips de filtro y verificar que la lista se filtre instantáneamente mostrando solo los elementos correspondientes y que los contadores en cada chip reflejen las no leídas de dicha categoría.

### Implementation for User Story 2

- [X] T012 [P] [US2] Crear el componente de chips de filtro `src/components/layout/NotificationCategoryPills.tsx` con diseño tipo píldora (fondo verde suave y borde verde para el chip activo, contadores en badge rojo para categorías con no leídas)
- [X] T013 [US2] Integrar `NotificationCategoryPills` dentro de `src/components/layout/NotificationPopover.tsx` conectándolo al estado seleccionado del hook `useNotifications`
- [X] T014 [US2] Implementar el estado vacío amigable por categoría cuando un filtro no contenga notificaciones en `src/components/layout/NotificationPopover.tsx`
- [X] T015 [US2] Agregar pruebas en `src/components/layout/NotificationBell.test.tsx` para validar el cambio de filtros y la actualización reactiva del listado

**Checkpoint**: User Stories 1 AND 2 work together independently.

---

## Phase 5: User Story 3 - Marcar notificaciones como leídas y navegación al detalle (Priority: P3)

**Goal**: Permitir marcar notificaciones individuales o masivas como leídas con respuesta visual inmediata (< 200ms) y navegar al recurso asociado al interactuar.

**Independent Test**: Hacer clic en "Marcar todas como leídas" y comprobar que todos los badges y puntos verdes desaparezcan. Luego, interactuar con una notificación individual y verificar que se redirija a la solicitud o conversación de chat correspondiente.

### Implementation for User Story 3

- [X] T016 [US3] Conectar la acción "Marcar todas como leídas" en `src/components/layout/NotificationPopover.tsx` con el hook `useNotifications.markAllRead` actualizando la UI de inmediato
- [X] T017 [US3] Implementar la lógica de clic y navegación contextual en `src/components/layout/NotificationCard.tsx` (marcar como leída y navegar a la solicitud `/solicitudes` o al chat `/chat` según los metadatos de la notificación)
- [X] T018 [US3] Agregar pruebas en `src/components/layout/NotificationBell.test.tsx` para validar la interacción de clic individual y marcaje masivo

**Checkpoint**: User Stories 1, 2, and 3 are functional and cover the complete notification lifecycle.

---

## Phase 6: User Story 4 - Vista ampliada de historial y simulador interactivo de eventos (Priority: P4)

**Goal**: Proveer el enlace para "Ver todas las notificaciones" hacia una vista dedicada de historial y añadir la barra interactiva de demostración ("Demo (solo prototipo)") en el Dashboard para validar la llegada de eventos en tiempo real.

**Independent Test**: Hacer clic en "Ver todas las notificaciones" en el pie del panel para navegar a `/notificaciones`. En el Dashboard, hacer clic en los botones de demo ("Nueva cotización", "Trabajo finalizado", "Mensaje de chat", "Pago liberado", "Reiniciar") y observar la actualización instantánea de las tarjetas y contadores.

### Implementation for User Story 4

- [X] T019 [P] [US4] Crear el componente de simulación `src/components/dashboard/NotificationDemoBar.tsx` con la barra y botones de demostración según `docs/ui-reference/Us-26.png` ("Nueva cotización", "Trabajo finalizado", "Mensaje de chat", "Pago liberado", "Reiniciar")
- [X] T020 [US4] Integrar `NotificationDemoBar` en la parte inferior de `src/pages/DashboardPage.tsx` conectada a métodos de simulación en `useNotifications` o `notificationService.mock.ts`
- [X] T021 [P] [US4] Crear la página dedicada de historial completo `src/pages/NotificationsPage.tsx` y registrar la ruta `/notificaciones` en `src/constants/routes.ts` y `src/App.tsx`
- [X] T022 [US4] Conectar el botón "Ver todas las notificaciones" de `src/components/layout/NotificationPopover.tsx` para navegar a la ruta `/notificaciones` y cerrar el popover
- [X] T023 [US4] Crear pruebas unitarias para `src/components/dashboard/NotificationDemoBar.test.tsx` y la navegación a `/notificaciones`

**Checkpoint**: All user stories functional.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificación integral de calidad, fidelidad visual y ejecución de la suite de pruebas.

- [X] T024 [P] Validar el cumplimiento estricto del diseño visual contra `docs/ui-reference/Us-26.png` (tokens de Tailwind, colores, fuentes Figtree/Poppins, bordes y espaciados)
- [X] T025 Ejecutar validación de tipado estricto `npm run typecheck` y resolver cualquier discrepancia de tipos
- [X] T026 Ejecutar la suite completa de pruebas unitarias y de componentes con `npm run test`
- [X] T027 Validar los escenarios del archivo `specs/26-notificaciones-cliente/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sin dependencias, inicia de inmediato.
- **Foundational (Phase 2)**: Depende de Phase 1 completada. Bloquea el inicio de las historias de usuario.
- **User Story 1 (Phase 3)**: Depende de Phase 2. Entrega el MVP.
- **User Story 2 (Phase 4)**: Depende de Phase 3 (utiliza `NotificationPopover` creado en US1).
- **User Story 3 (Phase 5)**: Depende de Phase 3 y Phase 4 (conecta acciones en `NotificationCard` y `NotificationPopover`).
- **User Story 4 (Phase 6)**: Puede desarrollarse paralelamente con US3 una vez completadas US1 y US2.
- **Polish (Phase 7)**: Depende de todas las historias completadas.

### Parallel Opportunities

- En **Phase 1**: T001, T002 y T003 pueden ejecutarse en paralelo (archivos independientes).
- En **Phase 3 (US1)**: T007 (`NotificationCard.tsx`) y T008 (`NotificationPopover.tsx`) pueden desarrollarse en paralelo antes de ensamblarse en T009 (`NotificationBell.tsx`).
- En **Phase 6 (US4)**: T019 (`NotificationDemoBar.tsx`) y T021 (`NotificationsPage.tsx`) pueden crearse en paralelo.

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Completar Setup (T001 - T003).
2. Completar Foundational (T004 - T006).
3. Completar User Story 1 (T007 - T011).
4. **Validar MVP**: El cliente ya puede ver el badge de no leídas en Topbar y Sidebar y abrir el popover flotante con sus notificaciones.

### Entrega Incremental
- **Incremento 1**: US1 (MVP) -> Apertura y visualización básica del panel flotante.
- **Incremento 2**: US2 -> Filtrado por categorías ("Todas", "Mensajes", "Cotizaciones", etc.).
- **Incremento 3**: US3 -> Marcaje de lectura individual/masivo y redirección al detalle.
- **Incremento 4**: US4 -> Barra de demostración interactiva en Dashboard e historial completo.
