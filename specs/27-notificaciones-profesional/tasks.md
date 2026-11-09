# Tasks: Notificaciones dentro de la app para Profesional (US-27)

**Input**: Design documents from `specs/27-notificaciones-profesional/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/notifications-api.md, quickstart.md

## Organization: Tasks grouped by user story to enable independent implementation and testing.

### Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to ([US1], [US2], [US3], [US4])

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparación de tipos compartidos y fixtures base para notificaciones de profesional.

- [X] T001 Actualizar tipos de notificación agregando `'URGENT_REQUEST_ALERT'` a `NotificationType` y campos `isUrgent?: boolean`, `urgencyDistanceKm?: number | null`, `clientName?: string | null`, `targetUrl?: string | null` a `AppNotification` y su type guard `isAppNotification` en `src/types/notification.ts`
- [X] T002 [P] Definir fixtures mock de profesional fieles a la referencia `docs/ui-reference/Us27.png` (`INITIAL_PROFESSIONAL_MOCK_NOTIFICATIONS`) en `src/services/notificationService.mock.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Lógica base de categorización, conteo y resolución de notificaciones según rol.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 Adaptar las funciones utilitarias en `src/utils/notificationUtils.ts` para soportar las categorías de profesional (`ALL`, `QUOTES`, `REQUEST_STATUS`, `PAYMENTS`), asociar `'URGENT_REQUEST_ALERT'` a `'REQUEST_STATUS'`, y calcular conteos no leídos por categoría sin fallos
- [X] T004 Adaptar `src/hooks/useNotifications.ts` para detectar el rol del usuario autenticado (o permitir switch de fixtures mock de profesional) asegurando que cargue y administre las notificaciones de profesional sin afectar a clientes

**Checkpoint**: Foundation ready - La infraestructura de datos y utilitarios para profesionales está lista.

---

## Phase 3: User Story 1 - Indicador y visualización del panel flotante para Profesional (Priority: P1) 🎯 MVP

**Goal**: Mostrar la campana con badge rojo en Header y Sidebar para rol Profesional y desplegar el panel flotante tipo popover con diseño fiel a US-27.

**Independent Test**: Iniciar sesión como profesional con notificaciones activas, verificar el badge numérico en la campana del Header y Sidebar, pulsar la campana y verificar que abra el popover con encabezado "Notificaciones", opción "Marcar todas como leídas" y listado de notificaciones.

### Tests for User Story 1
- [X] T005 [P] [US1] Crear pruebas unitarias para el renderizado del badge y apertura del popover en `src/components/layout/NotificationBell.test.tsx`

### Implementation for User Story 1
- [X] T006 [US1] Asegurar que el componente `NotificationBell` en `src/components/layout/NotificationBell.tsx` se renderice tanto en el Header de `src/components/layout/DashboardLayout.tsx` como en la barra lateral cuando aplique, mostrando el badge rojo con el número de no leídas
- [X] T007 [US1] Ajustar el contenedor `NotificationPopover` en `src/components/layout/NotificationPopover.tsx` para soportar el contenedor con ancho y bordes redondeados (`rounded-2xl`, sombra y borde `brand-line`) idéntico a `docs/ui-reference/Us27.png`

**Checkpoint**: User Story 1 (MVP) completamente funcional e independientemente verificable.

---

## Phase 4: User Story 2 - Notificaciones prioritarias de avisos urgentes y estado visual diferenciado (Priority: P2)

**Goal**: Renderizar tarjetas de notificación con estilos visuales diferenciados según criticidad (urgencias con fondo suave y punto rojo, cotizaciones aceptadas en azul con punto azul, pagos en blanco).

**Independent Test**: Abrir el panel flotante y verificar que una notificación urgente se muestre con fondo rosado/rojo claro, badge `URGENTE`, icono de advertencia rojo, datos de distancia y solicitud ("Apertura de puerta") y punto rojo; mientras que la cotización aceptada se muestre con fondo azul claro y check azul.

### Tests for User Story 2
- [X] T008 [P] [US2] Crear pruebas unitarias para `NotificationCard` verificando variantes visuales (urgente, cotización aceptada, pago liberado) en `src/components/layout/NotificationCard.test.tsx`

### Implementation for User Story 2
- [X] T009 [US2] Actualizar `src/components/layout/NotificationCard.tsx` para incorporar el renderizado de la variante urgente:
  - Fondo `bg-rose-50` o `bg-red-50/70`
  - Icono de alerta (`AlertTriangle`) con fondo circular rojo
  - Etiqueta `URGENTE` en píldora con color suave
  - Punto indicador rojo en el margen derecho cuando no está leída
- [X] T010 [US2] Actualizar `src/components/layout/NotificationCard.tsx` para incorporar la variante de cotización aceptada con fondo azul suave, icono circular de confirmación (`CheckCircle2`) azul y punto indicador azul en el margen derecho
- [X] T011 [US2] Actualizar `src/components/layout/NotificationCard.tsx` para renderizar avisos de pago liberado con icono de moneda/dólar y fondo blanco neutro sin punto de no leído cuando está leída

**Checkpoint**: User Stories 1 y 2 funcionan conjuntamente con fidelidad visual exacta a `docs/ui-reference/Us27.png`.

---

## Phase 5: User Story 3 - Filtrado por categorías de notificaciones de Profesional (Priority: P3)

**Goal**: Permitir al profesional filtrar sus notificaciones mediante las pestañas: "Todas", "Cotizaciones", "Estado de solicitudes" y "Pagos", mostrando los badges de pendientes correspondientes.

**Independent Test**: Abrir el panel de notificaciones y hacer clic en cada chip ("Cotizaciones", "Estado de solicitudes", "Pagos"), comprobando que el listado filtre los registros en memoria y actualice los badges con los conteos respectivos.

### Tests for User Story 3
- [X] T012 [P] [US3] Agregar pruebas de filtrado por categoría y conteos no leídos en `src/components/layout/NotificationCategoryPills.test.tsx`

### Implementation for User Story 3
- [X] T013 [US3] Actualizar `src/components/layout/NotificationCategoryPills.tsx` para aceptar la lista de categorías a mostrar según el rol del usuario (excluyendo "Mensajes" para profesionales como se muestra en la UI de referencia US-27)
- [X] T014 [US3] Conectar el filtrado y el conteo de badges de las pestañas en `src/components/layout/NotificationPopover.tsx` para actualizar dinámicamente la lista de notificaciones visible

**Checkpoint**: User Stories 1, 2 y 3 están operativas y el filtrado responde instantáneamente.

---

## Phase 6: User Story 4 - Gestión de lectura y navegación al detalle del trabajo (Priority: P4)

**Goal**: Permitir marcar notificaciones como leídas (individualmente o todas) y navegar a la solicitud, cotización o pago asociado al hacer clic sobre una tarjeta o sobre "Ver todas las notificaciones".

**Independent Test**: Pulsar "Marcar todas como leídas" y verificar que desaparezcan los badges y puntos de color; hacer clic en una tarjeta de urgencia o cotización y verificar que redirija a la pantalla correspondiente de profesional.

### Tests for User Story 4
- [X] T015 [P] [US4] Agregar pruebas de interacción al marcar como leída y navegación al hacer clic en notificaciones en `src/components/layout/NotificationBell.test.tsx`

### Implementation for User Story 4
- [X] T016 [US4] Implementar en `src/components/layout/NotificationBell.tsx` el enrutamiento contextual al hacer clic en una notificación para profesional (`/solicitudes` para urgencias, `/mis-cotizaciones` para cotizaciones de profesional)
- [X] T017 [US4] Conectar la acción de "Marcar todas como leídas" en `src/components/layout/NotificationPopover.tsx` para actualizar el estado inmediatamente a nivel visual y en el servicio
- [X] T018 [US4] Configurar el botón "Ver todas las notificaciones" en el pie de `src/components/layout/NotificationPopover.tsx` para cerrar el desplegable y navegar a la página de historial

**Checkpoint**: Todas las historias de usuario (US1-US4) están completas e integradas.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validación integral, accesibilidad, tipado estricto y pruebas automatizadas.

- [X] T019 [P] Ejecutar la suite completa de pruebas unitarias y de componentes con `npm run test` asegurando 100% de tests pasando
- [X] T020 [P] Ejecutar chequeo estricto de tipos con `npm run typecheck` y linter con `npm run lint`
- [X] T021 Ejecutar la guía de validación `specs/27-notificaciones-profesional/quickstart.md` verificando la fidelidad visual total con `docs/ui-reference/Us27.png`

---

## Dependencies & Execution Order

### Phase Dependencies
- **Setup (Phase 1)**: Sin dependencias, arranca inmediatamente.
- **Foundational (Phase 2)**: Depende de Phase 1. Bloquea las historias de usuario.
- **User Story 1 (Phase 3)**: Depende de Phase 2. Entrega el MVP funcional.
- **User Story 2 (Phase 4)**: Depende de Phase 3. Agrega la diferenciación visual crítica de urgencias.
- **User Story 3 (Phase 5)**: Depende de Phase 4. Agrega los filtros de categoría de profesional.
- **User Story 4 (Phase 6)**: Depende de Phase 5. Completa el ciclo de lectura y navegación.
- **Polish (Phase 7)**: Depende de la finalización de todas las historias anteriores.

### Parallel Opportunities
- T001 y T002 en Phase 1 pueden correr en paralelo.
- Los tests [P] de cada historia de usuario pueden prepararse antes o en paralelo a los componentes.
- T019 y T020 pueden correr en paralelo en la fase final.
