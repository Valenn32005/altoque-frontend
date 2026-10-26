# Tasks: Configuración de Disponibilidad para Trabajos Urgentes (US 21)

**Feature**: Configuración de Disponibilidad para Trabajos Urgentes  
**Spec**: [specs/21-aceptar-trabajos-urgentes/spec.md](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/specs/21-aceptar-trabajos-urgentes/spec.md)  
**Plan**: [specs/21-aceptar-trabajos-urgentes/plan.md](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/specs/21-aceptar-trabajos-urgentes/plan.md)  

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialización de constantes de ruta y preparación de servicios mock.

- [X] T001 Definir la constante de ruta `DISPONIBILIDAD_PATH = '/mi-disponibilidad'` en `src/constants/routes.ts`
- [X] T002 [P] Asegurar que el mock service preserve y actualice el campo booleano `active` en `src/services/professionalService.mock.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tipado estricto, custom hook y registro de ruta que desbloquean la implementación de las historias de usuario.

**⚠️ CRITICAL**: Completar esta fase antes de implementar las vistas de las historias de usuario.

- [X] T003 [P] Verificar y tipar los modelos de estado y retorno de disponibilidad en `src/types/professional.ts`
- [X] T004 [P] Crear tests unitarios para el hook de disponibilidad en `src/hooks/useProfessionalAvailability.test.ts`
- [X] T005 Implementar el custom hook `useProfessionalAvailability` con soporte de fetch inicial, mutación PATCH, prevención de peticiones concurrentes y rollback ante errores en `src/hooks/useProfessionalAvailability.ts`
- [X] T006 Registrar la ruta protegida `/mi-disponibilidad` restringida al rol `PROFESSIONAL` dentro de `AppRoutes` y `AppLayout` en `src/App.tsx`

**Checkpoint**: Base de datos y hook de comunicación listos para construir las interfaces de usuario.

---

## Phase 3: User Story 1 - Activar disponibilidad para recibir trabajos urgentes (Priority: P1) 🎯 MVP

**Goal**: Permitir al profesional activar la opción de trabajos urgentes con respuesta inmediata, insignia activa y banner verde de confirmación acorde a `US-21B.png`.

**Independent Test**: Iniciar sesión como Profesional con disponibilidad inactiva, activar el interruptor y verificar que la insignia cambie a "Activo · Recibís urgentes" y se despliegue el banner verde con el texto: *"¡Listo, te activaste para trabajos urgentes! Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad."*.

### Tests for User Story 1 ⚠️

- [X] T007 [P] [US1] Escribir tests de integración para el flujo de activación y renderizado del banner de confirmación en `src/pages/MiDisponibilidadPage.test.tsx`

### Implementation for User Story 1

- [X] T008 [US1] Crear la página `MiDisponibilidadPage` integrada en `DashboardLayout` con contenedor principal, título "Mi disponibilidad", subtítulo e interruptor interactivo accesible en `src/pages/MiDisponibilidadPage.tsx`
- [X] T009 [US1] Implementar el banner verde de confirmación de activación y la insignia "Activo · Recibís urgentes" según el diseño de `docs/ui-reference/US-21B.png` en `src/pages/MiDisponibilidadPage.tsx`

**Checkpoint**: User Story 1 funcional y comprobable como MVP independiente.

---

## Phase 4: User Story 2 - Desactivar disponibilidad para trabajos urgentes (Priority: P1)

**Goal**: Permitir al profesional desactivar la recepción de urgencias, retirando el banner verde y actualizando la insignia a inactivo, con resiliencia ante errores de red.

**Independent Test**: Con disponibilidad activa, desactivar el interruptor y verificar que la insignia cambie a "Inactivo · No recibís urgentes", el banner verde desaparezca y, ante una falla de red simulada, el interruptor vuelva a su posición activa con un mensaje de error.

### Tests for User Story 2 ⚠️

- [X] T010 [P] [US2] Agregar tests de integración para la desactivación y para la reversión visual (rollback) ante fallas de red en `src/pages/MiDisponibilidadPage.test.tsx`

### Implementation for User Story 2

- [X] T011 [US2] Implementar la lógica de desactivación, insignia "Inactivo · No recibís urgentes", remoción del banner y alerta de error ante fallos de persistencia en `src/pages/MiDisponibilidadPage.tsx`

**Checkpoint**: User Stories 1 y 2 operan de forma bidireccional y robusta.

---

## Phase 5: User Story 3 - Consulta de estado actual y reglas de funcionamiento (Priority: P2)

**Goal**: Presentar los avisos informativos sobre visibilidad y no asignación obligatoria, la sección "Cómo funciona" y el enlace de navegación en el menú del usuario.

**Independent Test**: Ingresar a la pantalla y verificar la presencia del callout azul sobre visibilidad en el sistema, el callout ámbar sobre cotización voluntaria y los 3 puntos de "Cómo funciona", además de constatar el acceso desde el menú de usuario.

### Tests for User Story 3 ⚠️

- [X] T012 [P] [US3] Agregar tests que validen el renderizado y accesibilidad de los callouts informativos y de la sección "Cómo funciona" en `src/pages/MiDisponibilidadPage.test.tsx`

### Implementation for User Story 3

- [X] T013 [US3] Incorporar el callout azul (*"Visible para el sistema..."*), el callout ámbar (*"El sistema no te asigna trabajos..."*) y la tarjeta *"Cómo funciona"* con sus 3 viñetas en `src/pages/MiDisponibilidadPage.tsx`
- [X] T014 [US3] Agregar el acceso directo a "Mi disponibilidad" en el menú desplegable del perfil en `src/components/layout/DashboardLayout.tsx`

**Checkpoint**: Todas las historias de usuario de la especificación US 21 están completas y conformes a la maqueta visual.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verificación de calidad de código, validación de diseño y ejecución de pruebas end-to-end.

- [X] T015 [P] Ejecutar comprobación de tipos y linter en `src/` sin advertencias ni errores
- [X] T016 Ejecutar la suite completa de tests de la funcionalidad (`src/hooks/useProfessionalAvailability.test.ts` y `src/pages/MiDisponibilidadPage.test.tsx`)
- [X] T017 Validar los escenarios interactivos contra la guía de validación en `specs/21-aceptar-trabajos-urgentes/quickstart.md` y verificar fidelidad visual con `docs/ui-reference/US-21A.png` y `docs/ui-reference/US-21B.png`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sin dependencias, ejecutable inmediatamente.
- **Foundational (Phase 2)**: Depende de Phase 1. Bloquea la implementación de las historias de usuario.
- **User Story 1 (Phase 3)**: Depende de Phase 2. Constituye el MVP.
- **User Story 2 (Phase 4)**: Depende de Phase 3 (comparte el interruptor y estado de US 1).
- **User Story 3 (Phase 5)**: Depende de Phase 2 (los avisos y la tarjeta se integran en la página principal).
- **Polish (Phase 6)**: Depende de la finalización de todas las historias de usuario.

### Parallel Opportunities

- **T002** y **T003** pueden ejecutarse en paralelo durante Setup / Foundational.
- **T004** (tests de hook) puede prepararse en paralelo con el diseño de interfaces.
- **T007**, **T010**, y **T012** (tests) pueden correrse y desarrollarse en paralelo con sus respectivas tareas de componente.
- **T014** (enlace en `DashboardLayout.tsx`) puede desarrollarse en paralelo con `MiDisponibilidadPage.tsx`.

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Setup (T001 - T002).
2. Completar Foundational (T003 - T006).
3. Implementar User Story 1 (T007 - T009).
4. **Validar MVP**: El profesional puede entrar y activar la disponibilidad de urgencias con su banner verde.

### Incremental Delivery

1. MVP listo (Activación de urgencias).
2. Entrega de Desactivación y Rollback (US 2: T010 - T011).
3. Entrega de Avisos informativos, "Cómo funciona" y navegación (US 3: T012 - T014).
4. Pulido final y validación visual estricta frente a los mockups (T015 - T017).
