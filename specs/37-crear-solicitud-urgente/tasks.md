---

description: "Task list for US 37 - Creación de Solicitud de Servicio Urgente"
---

# Tasks: Creación de Solicitud de Servicio Urgente (US 37)

**Input**: Design documents from `specs/37-crear-solicitud-urgente/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/service-requests-urgent.md`, `quickstart.md`

**Tests**: Incluidos por convención del repositorio (Vitest + React Testing Library, tests colocados). Escribir primero y verificar que fallen antes de implementar.

**Organization**: Tareas agrupadas por historia de usuario para permitir implementación y validación independiente.

**Contrato**: `contracts/service-requests-urgent.md` es la única fuente de verdad de las reglas de elegibilidad, notificación y comportamiento con `notifiedProfessionalsCount === 0`. Las tareas de backend de este archivo solo referencian ese contrato; no repiten sus reglas.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: Historia de usuario a la que pertenece (US1, US2, US3, US4)
- Se incluye la ruta exacta de archivo en cada tarea

## Path Conventions

- Repositorio frontend: `src/` en la raíz de `altoque_frontend`
- Repositorio backend (solo dependencia de contrato): `altoque_backend/src/main/java/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar el entorno local y crear las constantes compartidas del flujo urgente.

- [X] T001 Verificar scripts y variables de entorno en `package.json` y `.env.example` (Node 18+, `npm run dev`, `npm run test`, `VITE_API_BASE_URL`)
- [X] T002 [P] Agregar `NEW_URGENT_SOLICITUD_PATH = '/solicitudes/urgente'` en `src/constants/routes.ts`
- [X] T003 [P] Agregar `IMMEDIATE_AVAILABILITY_LABEL = 'Lo antes posible'` y exportarlo en `src/types/solicitud.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tipos, contrato de servicio, mock y badge compartido que necesitan todas las historias.

**⚠️ CRITICAL**: Ninguna historia puede implementarse sin completar esta fase.

- [X] T004 [P] Agregar `readonly isUrgent?: boolean` a `CreateServiceRequestRequest` y a `ServiceRequest`, y crear `CreateServiceRequestResponse extends ServiceRequest` con `readonly notifiedProfessionalsCount: number` en `src/types/solicitud.ts` (paridad con `contracts/service-requests-urgent.md`; sin `any`)
- [X] T005 [P] Crear `UrgentBadge` con texto `Urgente`, `data-testid="solicitud-urgent-badge"` y estilos `border-brand-red/30 bg-brand-red-tint text-brand-red` en `src/components/solicitudes/UrgentBadge.tsx`
- [X] T006 [P] Escribir tests de renderizado y accesibilidad de `UrgentBadge` en `src/components/solicitudes/UrgentBadge.test.tsx`
- [X] T007 Anexar `is_urgent=true` al `FormData` de `solicitudService.create` solo cuando `input.isUrgent === true`, sin alterar el payload convencional, cambiar su retorno a `Promise<CreateServiceRequestResponse>` y actualizar `created` en `useCreateSolicitud` a `CreateServiceRequestResponse | null` para exponer `notifiedProfessionalsCount`, en `src/services/solicitudService.ts` y `src/hooks/useCreateSolicitud.ts`
- [X] T008 [P] Extender los tests de `solicitudService` para verificar `is_urgent` presente en urgente, ausente en convencional y `notifiedProfessionalsCount` tipado en `src/services/solicitudService.test.ts`
- [X] T009 [P] Actualizar `src/services/solicitudService.mock.ts` (bloque `create`, líneas ~77-86): propagar `isUrgent: input.isUrgent === true`, devolver `notifiedProfessionalsCount` (0 o mayor según el mock) y agregar al menos una solicitud urgente (`isUrgent: true`) en los datos mock iniciales

**Checkpoint**: Tipos, servicio, mock y badge listos. Las historias pueden comenzar.

---

## Phase 3: User Story 1 - Publicar una solicitud urgente desde un acceso dedicado (Priority: P1) 🎯 MVP

**Goal**: El Cliente accede desde el dashboard a un botón urgente diferenciado y publica una solicitud con disponibilidad inmediata, sin controles extra para activar la urgencia. La pantalla de confirmación base muestra la insignia "Urgente" y la disponibilidad "Lo antes posible".

**Independent Test**: Con sesión de Cliente, el dashboard muestra "Crear solicitud urgente" separado de "Publicar una solicitud"; al hacer clic se abre `/solicitudes/urgente` con disponibilidad fija "Lo antes posible", sin días ni fechas; al completar y publicar se crea una solicitud `OPEN` con `isUrgent: true` y la confirmación muestra la insignia "Urgente".

### Tests for User Story 1 ⚠️

> Escribir primero y verificar que fallen.

- [X] T010 [P] [US1] Test de `UrgentRequestCta`: rótulo exacto "Crear solicitud urgente", diferenciación visual y enlace a la ruta urgente en `src/components/dashboard/UrgentRequestCta.test.tsx`
- [X] T011 [P] [US1] Test de la variante urgente de `SolicitudForm`: oculta días/franjas/horas, muestra "Lo antes posible", omite esas validaciones y conserva las de título, descripción, ubicación y fotos en `src/components/solicitudes/SolicitudForm.test.tsx`
- [X] T012 [P] [US1] Test de `NewUrgentSolicitudPage`: renderiza el formulario urgente y publica con `isUrgent: true` y `availability: 'Lo antes posible'` en `src/pages/NewUrgentSolicitudPage.test.tsx`
- [X] T013 [P] [US1] Test del dashboard Cliente: coexisten el CTA urgente y el acceso convencional "Publicar una solicitud" en `src/pages/DashboardPage.test.tsx`
- [X] T014 [P] [US1] Test de guard de rol (FR-014): un usuario autenticado como `PROFESSIONAL` y un visitante no autenticado no pueden acceder a `/solicitudes/urgente`; se redirige a login o al panel correspondiente y el formulario urgente no se renderiza, en `src/App.test.tsx`

### Implementation for User Story 1

- [X] T015 [US1] Crear `UrgentRequestCta` como tarjeta/acción destacada con acento rojo/ámbar, icono de alerta y enlace a `NEW_URGENT_SOLICITUD_PATH` en `src/components/dashboard/UrgentRequestCta.tsx`
- [X] T016 [US1] Extender `SolicitudForm` con `urgent?: boolean` (default `false`): en urgente oculta los bloques de días, franjas y horas, muestra la disponibilidad fija "Lo antes posible" y omite `preferredDays`/`preferredTimeSlots` de la validación y del `onSubmit` en `src/components/solicitudes/SolicitudForm.tsx`
- [X] T017 [US1] Crear `NewUrgentSolicitudPage` con `DashboardLayout`, `PageContainer`, título "Solicitud urgente", `useTradesCatalog` y `useCreateSolicitud`, enviando `isUrgent: true` y `availability: IMMEDIATE_AVAILABILITY_LABEL`. Manejar el estado de error del envío (FR-013): conservar todos los datos ingresados, mostrar un mensaje de error claro y un botón "Reintentar" que reenvía el mismo formulario, en `src/pages/NewUrgentSolicitudPage.tsx`
- [X] T018 [US1] Implementar la estructura base del panel de éxito "Solicitud urgente publicada" con `UrgentBadge`, disponibilidad "Lo antes posible" y accesos a "Ver mis solicitudes" e "Ir al inicio". En esta tarea el panel no incluye el copy dinámico de alertas, que corresponde a US4, en `src/pages/NewUrgentSolicitudPage.tsx`
- [X] T019 [US1] Registrar la ruta protegida `/solicitudes/urgente` con `allowedRoles={['CLIENT']}` en `src/App.tsx`
- [X] T020 [US1] Renderizar `UrgentRequestCta` y `DashboardQuickActions` para el rol Cliente en el dashboard, manteniendo "Publicar una solicitud" como acceso convencional en `src/pages/DashboardPage.tsx`
- [X] T021 [US1] Ajustar `DashboardPage.test.tsx` y los tests de layout afectados por los nuevos accesos del Cliente en `src/pages/DashboardPage.test.tsx`

**Checkpoint**: US1 funcional y demostrable de punta a punta como MVP técnico.

---

## Phase 4: User Story 2 - Conocer costos y condiciones antes de publicar (Priority: P1)

**Goal**: El Cliente ve el aviso de tarifas diferenciadas y pago previo de la visita técnica, y solo publica tras confirmar un diálogo final que reitera las condiciones.

**Independent Test**: Con el formulario urgente completo, el aviso de costos es visible antes de enviar; al publicar se abre el diálogo de condiciones; "Cancelar" no publica y conserva los datos, "Confirmar y publicar" crea la solicitud. Ante un fallo del backend, los datos se conservan y "Reintentar" publica una sola solicitud.

### Tests for User Story 2 ⚠️

- [X] T022 [P] [US2] Test de `UrgentConditionsDialog`: contenido de urgencia, costos y pago previo; confirmar, cancelar, foco inicial y cierre con Escape en `src/components/solicitudes/UrgentConditionsDialog.test.tsx`
- [X] T023 [P] [US2] Test de integración en `NewUrgentSolicitudPage`: el envío abre el diálogo, cancelar no llama a `create`, confirmar llama a `create` una sola vez en `src/pages/NewUrgentSolicitudPage.test.tsx`
- [X] T024 [P] [US2] Test del aviso persistente de costos en la variante urgente de `SolicitudForm` en `src/components/solicitudes/SolicitudForm.test.tsx`
- [X] T025 [P] [US2] Test de fallo y reintento (FR-013) en `NewUrgentSolicitudPage.test.tsx`: `create` rechaza con error, se muestra el mensaje, se conservan todos los datos, aparece "Reintentar" y al reintentar con éxito se llama a `create` una sola vez más y se publica una única solicitud

### Implementation for User Story 2

- [X] T026 [US2] Crear `UrgentConditionsDialog` siguiendo el patrón de `CancelSolicitudDialog` (role dialog, foco inicial, Escape, restauración de foco, botones deshabilitados durante el envío) en `src/components/solicitudes/UrgentConditionsDialog.tsx`
- [X] T027 [US2] Incorporar el aviso visible de tarifas diferenciadas y pago previo de la visita técnica en la variante urgente del formulario en `src/components/solicitudes/SolicitudForm.tsx`
- [X] T028 [US2] Integrar el diálogo en `NewUrgentSolicitudPage`: interceptar el submit, abrir confirmación, publicar solo al confirmar, conservar los valores del formulario al cancelar o fallar y exponer "Reintentar" en `src/pages/NewUrgentSolicitudPage.tsx`

**Checkpoint**: US1 + US2 constituyen el MVP funcional y seguro para publicar urgencias.

---

## Phase 5: User Story 3 - Ver la solicitud publicada identificada como urgente (Priority: P2)

**Goal**: La solicitud urgente se distingue con la insignia "Urgente" y disponibilidad "Lo antes posible" en las cuatro vistas de FR-008: confirmación, "Mis solicitudes", detalle y feed del Profesional.

**Independent Test**: Tras publicar una urgencia, la confirmación, el listado "Mis solicitudes" y la vista de detalle muestran la insignia "Urgente"; el feed del Profesional también la destaca; una solicitud convencional no muestra la insignia.

- [X] T029 [US3] Exponer `isUrgent` en `altoque_backend/src/main/java/com/altoque/backend/dto/response/ServiceRequestDTO.java` y mapearlo en `ServiceRequestServiceImpl.toDto` (alrededor de la línea 749), según `contracts/service-requests-urgent.md`. Dependencia bloqueante del listado y del detalle; coordinar en la misma rama
- [X] T030 [P] [US3] Test de `MisSolicitudesPage`: muestra `Urgente` y "Lo antes posible" solo en solicitudes urgentes en `src/pages/MisSolicitudesPage.test.tsx`
- [X] T031 [US3] Renderizar `UrgentBadge` y la disponibilidad "Lo antes posible" en las tarjetas de `MisSolicitudesPage` cuando `request.isUrgent === true` en `src/pages/MisSolicitudesPage.tsx`
- [X] T032 [US3] Reemplazar el markup inline del badge de urgencia por `UrgentBadge` en `ProfessionalSolicitudCard` sin cambiar su comportamiento visual en `src/components/solicitudes/ProfessionalSolicitudCard.tsx`
- [X] T033 [P] [US3] Actualizar los tests de `ProfessionalSolicitudCard` para el badge compartido en `src/components/solicitudes/ProfessionalSolicitudCard.test.tsx`
- [X] T034 [US3] Renderizar `UrgentBadge` y la disponibilidad "Lo antes posible" en la cabecera de detalle cuando `request.isUrgent === true` en `src/components/solicitudes/SolicitudSummaryHeader.tsx`
- [X] T035 [P] [US3] Test de `SolicitudSummaryHeader`: muestra la insignia "Urgente" y la disponibilidad inmediata solo en solicitudes urgentes en `src/components/solicitudes/SolicitudSummaryHeader.test.tsx`

**Checkpoint**: La urgencia es visible y consistente en las cuatro vistas de FR-008.

---

## Phase 6: User Story 4 - Alertar a profesionales elegibles de la zona (Priority: P2)

**Goal**: La publicación urgente dispara el despacho de alertas del backend a profesionales elegibles y el Cliente recibe el mensaje correcto según `notifiedProfessionalsCount`, incluso si el conteo es 0.

**Independent Test**: Publicar una urgencia con un profesional elegible disponible genera su alerta en tiempo real; un profesional no elegible no la recibe; con `notifiedProfessionalsCount > 0` la UI informa cuántos fueron alertados; con `notifiedProfessionalsCount === 0` informa que no hubo profesionales disponibles y la solicitud queda `OPEN` y visible.

### Tests for User Story 4 ⚠️

- [X] T036 [P] [US4] Test de página que verifica el payload urgente (`isUrgent: true`, `availability: 'Lo antes posible'`) y que el frontend no emite notificaciones propias en `src/pages/NewUrgentSolicitudPage.test.tsx`
- [X] T037 [P] [US4] Test del panel de éxito con `notifiedProfessionalsCount > 0` (muestra la cantidad de profesionales alertados) y con `notifiedProfessionalsCount === 0` (informa que no hubo profesionales disponibles pero la solicitud urgente quedó publicada) en `src/pages/NewUrgentSolicitudPage.test.tsx`

### Implementation for User Story 4

- [X] T038 [US4] Exponer `notifiedProfessionalsCount` en la respuesta de creación: agregarlo a `altoque_backend/src/main/java/com/altoque/backend/dto/response/ServiceRequestDTO.java` (poblado en el alta; `null` fuera de ella) y calcularlo/poblarlo en `ServiceRequestServiceImpl.create`, respetando `contracts/service-requests-urgent.md`. Coordinar en la misma rama
- [X] T039 [US4] Completar el panel de éxito con el mensaje condicional basado en `notifiedProfessionalsCount`: si es mayor que 0, indicar cuántos profesionales elegibles fueron alertados; si es igual a 0, informar que no hubo profesionales disponibles en ese momento pero que la solicitud urgente ya está publicada, en `src/pages/NewUrgentSolicitudPage.tsx`
- [ ] T040 [US4] Validar de punta a punta los escenarios E6 (alerta a elegible / no elegible) y E7 (sin profesionales) de `quickstart.md` con backend en ejecución y documentar el resultado en `## Notas de verificación manual` de `specs/37-crear-solicitud-urgente/quickstart.md`

**Checkpoint**: La urgencia produce alertas reales y el Cliente recibe feedback veraz según el conteo.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Calidad, accesibilidad y verificación final del flujo completo.

- [X] T041 [P] Revisar accesibilidad del CTA urgente, el aviso de costos y el diálogo (foco, Escape, `aria-labelledby`, contraste) en `src/components/dashboard/UrgentRequestCta.tsx` y `src/components/solicitudes/UrgentConditionsDialog.tsx`
- [X] T042 [P] Actualizar `README.md` con el flujo de solicitud urgente y su dependencia de backend
- [X] T043 Ejecutar `npm run lint`, `npm run typecheck` y `npm run test` desde `altoque_frontend` y corregir cualquier fallo, según los scripts de `package.json`
- [ ] T044 Ejecutar los escenarios E1 a E10 de `specs/37-crear-solicitud-urgente/quickstart.md` y registrar el resultado en `## Notas de verificación manual`
- [X] T045 Verificar que el flujo convencional (`/solicitudes/nueva`, edición y cancelación) no cambió y que sus tests siguen pasando. Incluir un caso explícito de edición de una solicitud urgente existente (FR-015) que compruebe que `isUrgent` se preserva intacto tras guardar, y confirmar con logs del backend que cancelar una solicitud urgente no genera nuevas alertas, en `src/pages/NewSolicitudPage.test.tsx`, `src/pages/EditSolicitudPage.test.tsx` y `src/pages/MisSolicitudesPage.test.tsx`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Fase 1)**: sin dependencias.
- **Foundational (Fase 2)**: depende de Fase 1 y bloquea todas las historias.
- **US1 (Fase 3)**: depende de Fase 2.
- **US2 (Fase 4)**: depende de US1 (reutiliza el formulario y la página urgentes).
- **US3 (Fase 5)**: depende de Fase 2 y del DTO de backend (T029); puede avanzar en paralelo con US2.
- **US4 (Fase 6)**: depende de US1 y de Fase 2; su conteo depende de T038, y su validación E6/E7 depende de US2 y US3 para el recorrido completo.
- **Polish (Fase 7)**: depende de US1–US4.

### User Story Dependencies

- **US1 (P1)**: independiente tras la Fase 2. Es el MVP técnico e incluye la confirmación base y el manejo de error/reintento.
- **US2 (P1)**: requiere la página y el formulario de US1. Junto con US1 forma el MVP funcional.
- **US3 (P2)**: requiere tipos y badge (Fase 2) y la adecuación del DTO del backend; no requiere US2.
- **US4 (P2)**: requiere el envío de `isUrgent` de US1/Fase 2 y la exposición de `notifiedProfessionalsCount` (T038); completa el mensaje dinámico sobre la confirmación base de US1.

### Within Each User Story

- Tests antes de implementación y deben fallar primero.
- Tipos → servicio → mock → componentes → página → ruta → integración.
- Validar el checkpoint antes de avanzar a la siguiente prioridad.

### Parallel Opportunities

- T002/T003 en paralelo.
- T004/T005/T006/T008/T009 en paralelo (archivos distintos).
- Tests de US1 (T010–T014) en paralelo.
- Tests de US2 (T022–T025) en paralelo.
- Tras US1: US3 puede ejecutarse en paralelo con US2 (archivos distintos), salvo T029 que depende del repo backend.
- T041/T042 en paralelo al cierre.

---

## Parallel Example: User Story 1

```bash
# Tests de US1 en paralelo:
Task: "Test de UrgentRequestCta en src/components/dashboard/UrgentRequestCta.test.tsx"
Task: "Test de la variante urgente de SolicitudForm en src/components/solicitudes/SolicitudForm.test.tsx"
Task: "Test de NewUrgentSolicitudPage en src/pages/NewUrgentSolicitudPage.test.tsx"
Task: "Test del dashboard Cliente en src/pages/DashboardPage.test.tsx"
Task: "Test de guard de rol en src/App.test.tsx"
```

## Parallel Example: Foundational

```bash
Task: "Extender tipos isUrgent y notifiedProfessionalsCount en src/types/solicitud.ts"
Task: "Crear UrgentBadge en src/components/solicitudes/UrgentBadge.tsx"
Task: "Tests de UrgentBadge en src/components/solicitudes/UrgentBadge.test.tsx"
Task: "Tests del payload is_urgent en src/services/solicitudService.test.ts"
Task: "Actualizar el mock create en src/services/solicitudService.mock.ts"
```

---

## Implementation Strategy

### MVP First (US1 + US2)

1. Completar Fase 1 (Setup).
2. Completar Fase 2 (Foundational) — bloquea todo.
3. Implementar US1 (acceso dedicado + formulario + publicación urgente + confirmación base + error/reintento).
4. Implementar US2 (aviso de costos + confirmación) antes de exponer el flujo a usuarios reales.
5. **STOP y VALIDAR** con los escenarios E1–E4 y E8–E10 de `quickstart.md`.
6. Desplegar/demostrar.

### Incremental Delivery

1. Fase 1 + Fase 2 → base lista.
2. US1 → publicar urgencia (MVP técnico).
3. US2 → transparencia de costos (MVP funcional).
4. US3 → insignia en las cuatro vistas.
5. US4 → conteo de alertas y feedback condicional al Cliente.
6. Polish → accesibilidad, documentación y regresión.

### Parallel Team Strategy

1. El equipo completa Fase 1 y Fase 2 en conjunto.
2. Luego:
   - Developer A: US1 y después US2 (misma página/formulario).
   - Developer B: US3 (listados, detalle y DTO backend).
   - Developer C: US4 (conteo backend + mensaje condicional) y Polish.
3. Integrar al final de cada checkpoint.

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes.
- La urgencia se activa por navegación a `/solicitudes/urgente`, nunca por un checkbox.
- En urgente se envía `availability: 'Lo antes posible'` porque el backend exige disponibilidad cuando no hay días ni fecha.
- El frontend no crea notificaciones: el despacho a profesionales es responsabilidad del backend, según `contracts/service-requests-urgent.md`.
- T029 y T038 son las únicas tareas fuera del repo frontend; T029 bloquea la insignia en "Mis solicitudes" y detalle, y T038 habilita el mensaje condicional de US4.
- El panel de éxito se construye en T018 (US1) y se completa en T039 (US4) para evitar copy solapado.
- SC-005 (≤ 10 s) y SC-006 (0% a no elegibles) se validan manualmente con logs de backend en esta iteración; el riesgo aceptado se documenta en `quickstart.md`.
- Evitar tareas vagas y conflictos de archivo entre historias.
