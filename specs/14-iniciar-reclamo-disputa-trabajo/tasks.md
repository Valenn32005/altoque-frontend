# Tasks: US 14 — Iniciar Reclamo o Disputa sobre un Trabajo

**Input**: Design documents from `specs/14-iniciar-reclamo-disputa-trabajo/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`)  
**Prerequisites**: React 19, TypeScript strict mode, Tailwind CSS tokens (`brand-*`), Vitest + React Testing Library  
**Organization**: Tareas agrupadas por fases y por historias de usuario para habilitar implementación y testeo independientes.

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Ejecutable en paralelo (archivos independientes, sin dependencias de tareas no finalizadas)
- **[Story]**: Historia de usuario correspondiente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Rutas de archivos explícitas en cada descripción

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Definición de contratos TypeScript, constantes de rutas y estructuras base para el módulo de reclamos/disputas.

- [X] T001 [P] Crear tipos e interfaces de disputas en `src/types/dispute.ts` incluyendo `DisputeEligibility`, `DisputeReasonCode` ('JOB_INCOMPLETE' | 'POOR_QUALITY' | 'PROPERTY_DAMAGE' | 'OTHER'), `DisputeReasonOption`, `DisputeEvidencePhoto`, `LocalDisputeEvidenceFile`, `JobDisputeDetail`, y `CreateJobDisputePayload`.
- [X] T002 [P] Declarar constantes de rutas de reclamos en `src/constants/routes.ts`: `clientInitiateClaimPath(id: number)` (`/solicitudes/${id}/reclamo`), `clientDisputeDetailPath(id: number, disputeId: number)` (`/solicitudes/${id}/reclamos/${disputeId}`), y helper de navegación.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implementación de la capa de servicios HTTP y Mocks desacoplados de acuerdo con la Constitución (`Principle I` y `V`).

- [X] T003 Implementar tests unitarios para el servicio de disputas en `src/services/disputeService.test.ts` cubriendo `checkEligibility`, `createDispute` (multipart) y `getDisputeDetail`.
- [X] T004 Implementar el servicio real `src/services/disputeService.real.ts` invocando `apiClient` para `GET /api/v1/client/service-requests/{requestId}/dispute-eligibility`, `POST /api/v1/client/service-requests/{requestId}/disputes` (con `FormData` y headers `multipart/form-data`), y `GET /api/v1/disputes/{disputeId}`.
- [X] T005 [P] Implementar el servicio mock `src/services/disputeService.mock.ts` simulando respuestas exitosas y de error para validación local y testing desacoplado.
- [X] T006 [P] Crear el entrypoint singleton `src/services/disputeService.ts` alternando entre `disputeServiceReal` y `disputeServiceMock` según `VITE_ENABLE_MOCK_API`.

**Checkpoint**: Capa de servicio y modelos completamente verificados con tests. Comienza la implementación por Historias de Usuario.

---

## Phase 3: User Story 1 - Acceso al Reclamo desde Detalle del Servicio (Priority: P1) 🎯 MVP

**Goal**: Permitir que el cliente visualice en `ClientSolicitudDetailPage` la elegibilidad para reclamar (con contador de 48h o estado pendiente), el aviso "Tu pago está protegido" y acceda a la pantalla de reclamo (`US14_01.png` y `US14_07.png`).

**Independent Test**: Acceder al detalle de un servicio realizado con plazo vigente (< 48h) o en estado pendiente. Verificar presencia de tarjetas de plazo y pago protegido, y que al pulsar "Iniciar reclamo" se navegue a la vista `/solicitudes/:id/reclamo`.

### Implementation for User Story 1

- [X] T007 [P] [US1] Implementar el hook `src/hooks/useDisputeEligibility.ts` para consultar elegibilidad mediante `disputeService.checkEligibility(requestId)` y calcular horas/minutos restantes de la ventana de 48h.
- [X] T008 [P] [US1] Crear el componente visual `src/components/disputes/DisputeProtectedPaymentCard.tsx` reflejando el bloque "Tu pago está protegido: Si iniciás un reclamo, el pago queda Pendiente de Liberación..." según `US14_01.png`.
- [X] T009 [US1] Modificar `src/components/solicitudes/SolicitudConfirmationPanel.tsx` para integrar el bloque "Todavía podés iniciar un reclamo" (con tiempo restante calculado), incorporar `DisputeProtectedPaymentCard` e interactuar con el callback de navegación a reclamo.
- [X] T010 [US1] Actualizar `src/pages/ClientSolicitudDetailPage.tsx` para integrar `useDisputeEligibility` y redirigir a `/solicitudes/:id/reclamo` al presionar "Iniciar reclamo" en estados "Realizado" o "Pendiente".
- [X] T011 [US1] Actualizar los tests de integración en `src/pages/ClientSolicitudDetailPage.test.tsx` verificando la visualización de la ventana de reclamo y la protección de fondos.

**Checkpoint**: El usuario puede ver con claridad sus plazos de protección y pulsar "Iniciar reclamo" para ir al formulario.

---

## Phase 4: User Story 2 - Completar y Validar Formulario con Evidencia Fotográfica (Priority: P1)

**Goal**: Proveer el formulario completo de reclamo (`US14_02.png`, `US14_03.png`, `US14_04.png`) con selección excluyente de motivo, resumen lateral del trabajo, carga de 1 a 10 fotos con validación estricta en cliente (rechazo de formatos inválidos y archivos > 5 MB) y envío de la disputa.

**Independent Test**: Ingresar a `/solicitudes/:id/reclamo`. Intentar enviar sin fotos ni motivo para comprobar mensajes de error en rojo. Subir un archivo `.mp4` y comprobar su rechazo. Luego seleccionar un motivo válido, subir 2 fotos (.jpg < 5MB) y confirmar el envío exitoso.

### Implementation for User Story 2

- [X] T012 [P] [US2] Crear el componente `src/components/disputes/DisputeReasonSelector.tsx` con las 4 opciones de motivo (radio buttons: "El problema continúa", "El trabajo quedó incompleto", "Daños durante el servicio", "Otro motivo") y feedback de error accesible.
- [X] T013 [P] [US2] Crear el componente `src/components/disputes/DisputePhotoUploader.tsx` gestionando input de archivos, arrastre (drag & drop), validación individual de formato (.jpg, .jpeg, .png) y peso (máximo 5 MB), contador de fotos ("X de 10 fotos adjuntas") y bloqueo al alcanzar 10 fotos.
- [X] T014 [P] [US2] Crear el componente `src/components/disputes/DisputeServiceSummary.tsx` mostrando la tarjeta resumen del servicio (#SRV, título, categoría, profesional, dirección, fecha/hora, importe en ARS y bloque "Tu pago está protegido") según `US14_02.png`.
- [X] T015 [US2] Implementar el hook `src/hooks/useInitiateDispute.ts` gestionando el estado del formulario, validaciones previas al envío, llamada a `disputeService.createDispute` y estados de carga/error.
- [X] T016 [US2] Crear la página `src/pages/ClientInitiateClaimPage.tsx` integrando miga de pan, encabezado, `DisputeReasonSelector`, `DisputePhotoUploader`, `DisputeServiceSummary`, banner de alerta de validación general ("No pudimos iniciar el reclamo...") y botones "Continuar" / "Cancelar".
- [X] T017 [US2] Registrar la ruta `/solicitudes/:id/reclamo` en `src/App.tsx` bajo `ProtectedRoute` con `allowedRoles={['CLIENT']}`.
- [X] T018 [US2] Crear los tests unitarios y de interacción en `src/pages/ClientInitiateClaimPage.test.tsx` verificando validaciones en cliente (errores por falta de fotos, motivos y archivos pesados) y despacho del reclamo.

**Checkpoint**: El cliente puede completar y enviar un reclamo validado con evidencias fotográficas.

---

## Phase 5: User Story 3 - Confirmación de Disputa y Seguimiento (Priority: P2)

**Goal**: Mostrar la pantalla de éxito "Tu reclamo está en marcha" (`US14_05.png`) con número #REC-XXXX, estado "En disputa", tarjeta "Pendiente de Liberación", bloque "Qué sigue" (72h para descargo) y reflejar el estado en el detalle del servicio (`US14_08.png`).

**Independent Test**: Tras enviar el reclamo, verificar la navegación a la vista de confirmación con datos de la disputa, y al volver al detalle del servicio corroborar que muestre la tarjeta "En disputa" con el botón "Ver reclamo".

### Implementation for User Story 3

- [X] T019 [P] [US3] Crear el componente `src/components/disputes/DisputeNextStepsCard.tsx` reflejando la guía pedagógica "Qué sigue" (1. El profesional tiene hasta 72 h para responder; 2. El mediador revisa las evidencias; 3. Recibís una notificación con la resolución) según `US14_05.png`.
- [X] T020 [P] [US3] Crear el componente `src/components/disputes/DisputeInReviewBanner.tsx` mostrando el aviso "Tu reclamo #REC-XXXX está en revisión. Consultá su seguimiento..." y botón "Ver reclamo" para el detalle del servicio.
- [X] T021 [US3] Crear la página `src/pages/ClientDisputeDetailPage.tsx` mostrando "Tu reclamo está en marcha", el identificador del reclamo, motivo, fotos adjuntadas, el aviso de fondos retenidos "Pendiente de Liberación", `DisputeNextStepsCard` y el botón "Volver al servicio".
- [X] T022 [US3] Registrar la ruta `/solicitudes/:id/reclamo/:disputeId` (o `/solicitudes/:id/disputa`) en `src/App.tsx` para visualización protegida del reclamo.
- [X] T023 [US3] Actualizar `ClientSolicitudDetailPage.tsx` y `SolicitudConfirmationPanel.tsx` para renderizar el estado en disputa (`US14_08.png`) con enlace hacia `ClientDisputeDetailPage`.
- [X] T024 [US3] Implementar tests en `src/pages/ClientDisputeDetailPage.test.tsx` validando la correcta presentación de los datos del reclamo, estado de retención y navegación.

**Checkpoint**: Flujo de confirmación y consulta de seguimiento de reclamos completamente operativo.

---

## Phase 6: User Story 4 - Restricción por Plazo Vencido de Reclamación (Priority: P2)

**Goal**: Deshabilitar el botón de reclamo y mostrar el mensaje explicativo cuando pasaron más de 48 horas desde la finalización del trabajo (`US14_06.png`).

**Independent Test**: Consultar un servicio realizado hace más de 48 horas; verificar que se muestre el aviso "El plazo para reclamar terminó" y que el botón "Iniciar reclamo" esté inhabilitado.

### Implementation for User Story 4

- [X] T025 [US4] Actualizar `useDisputeEligibility.ts` y `SolicitudConfirmationPanel.tsx` para detectar expiración (> 48h desde `markedCompletedAt`) y renderizar el banner color arena "El plazo para reclamar terminó: Pasaron más de 48 h desde que marcaste el servicio como realizado..." (`US14_06.png`).
- [X] T026 [US4] Deshabilitar el botón "Iniciar reclamo" en `SolicitudConfirmationPanel.tsx` cuando el plazo esté expirado y proveer el botón secundario "Volver al servicio" o enlace alternativo según la referencia visual.
- [X] T027 [US4] Agregar pruebas en `src/pages/ClientSolicitudDetailPage.test.tsx` para validar el estado de plazo expirado.

**Checkpoint**: Reglas de negocio temporales de reclamo protegidas y verificadas.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificación de fidelidad visual, tipado estricto, accesibilidad y pruebas globales.

- [X] T028 [P] Verificar accesibilidad en formularios de disputa (atributos ARIA, roles de alerta, etiquetas para lectores de pantalla y foco por teclado).
- [X] T029 Ejecutar verificación completa de tipos con `npm run typecheck`.
- [X] T030 Ejecutar suite de pruebas completa con `npm run test`.
- [X] T031 Ejecutar linter con `npm run lint` y formatear según convenciones del proyecto.
- [X] T032 Ejecutar validación final según los pasos descritos en `quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)**: Sin dependencias previas.
- **Phase 2 (Foundational)**: Depende de Phase 1 (Tipos y DTOs). Bloquea la implementación de historias de usuario.
- **Phase 3 (User Story 1 - P1)**: Depende de Phase 2. Entrega el MVP de acceso a reclamos.
- **Phase 4 (User Story 2 - P1)**: Depende de Phase 2 y Phase 3. Implementa el formulario de disputa.
- **Phase 5 (User Story 3 - P2)**: Depende de Phase 4. Visualiza la confirmación y seguimiento.
- **Phase 6 (User Story 4 - P2)**: Depende de Phase 3 (evaluación de plazos en detalle del servicio).
- **Phase 7 (Polish)**: Depende de todas las fases anteriores.

### Parallel Opportunities
- T001 y T002 en Phase 1 son paralelizables.
- T005 y T006 en Phase 2 pueden desarrollarse en paralelo tras definir la interfaz del servicio.
- Componentes visuales desacoplados en Phase 4 (`DisputeReasonSelector`, `DisputePhotoUploader`, `DisputeServiceSummary`) pueden implementarse en paralelo antes de ensamblarse en `ClientInitiateClaimPage`.
- `DisputeNextStepsCard` y `DisputeInReviewBanner` en Phase 5 pueden desarrollarse en paralelo.

---

## Implementation Strategy (MVP First)

1. **Paso 1**: Completar Phase 1 y Phase 2 (Infraestructura de datos y servicios).
2. **Paso 2**: Implementar Phase 3 (User Story 1 - Verificación de elegibilidad y acceso desde el servicio).
3. **Paso 3**: Implementar Phase 4 (User Story 2 - Carga de fotos, motivo y validación estricta).
4. **Validación MVP**: En este punto el cliente ya puede visualizar sus plazos y enviar un reclamo con evidencias.
5. **Paso 4**: Implementar Phase 5 y Phase 6 (Confirmación, seguimiento y plazos vencidos).
6. **Paso 5**: Polish y verificación de suite de tests (`quickstart.md`).
