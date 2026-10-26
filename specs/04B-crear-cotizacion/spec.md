# Feature Specification: US 4B — Crear Cotización / Presupuesto para una Solicitud de Trabajo (Frontend)

**Feature Branch**: `feature/us-4b-crear-cotizacion`

**Created**: 2026-10-26

**Status**: Draft

**Target Repository**: `altoque_frontend`

---

## 1. Contexto y Análisis del Estado del Código

A partir de la inspección del repositorio `altoque_frontend` al 2026-10-26:

### 1.1. Lo que Existe

| Artefacto | Estado | Notas |
|-----------|--------|-------|
| Ruta `/solicitudes` (panel profesional) | ✅ Existe | Implementada en US 4A; lista solicitudes compatibles con tarjetas y paginación |
| Ruta `/solicitudes/:id` (detalle profesional) | ✅ Existe | Implementada en US 4A; muestra detalle completo pero sin botón de cotización |
| `apiClient` con interceptor JWT | ✅ Existe | Se reutiliza para el endpoint de envío de presupuesto |
| `DashboardLayout` variante `professional` | ✅ Existe | Se reutiliza sin modificaciones |
| Sistema de diseño (`brand-*`, `Button`, tokens) | ✅ Existe | Se reutiliza |
| Mock en memoria (`VITE_ENABLE_MOCK_API`) | ✅ Existe | Se extiende para cubrir escenarios de cotización |
| Contexto de autenticación y cierre de sesión | ✅ Existe | Se reutiliza para manejo de 401 |
| Módulo de cotizaciones (servicio, tipos, hook, UI) | ❌ No existe | US 4B lo crea |

### 1.2. Integración con US 4A

El detalle de solicitud (`/solicitudes/:id`) actualmente **no tiene** botón de cotización, según el spec de US 4A:
> `FR-018: El detalle NO DEBE mostrar [...] botón/flujo de cotización.`

US 4B **añade** el botón "Enviar presupuesto" en esa pantalla y el formulario modal o de página correspondiente. Esta adición no rompe el spec de US 4A: aquella historia marcaba el flujo de cotización como fuera de alcance, y esta historia lo introduce.

### 1.3. Regla Sin Geolocalización en el Frontend

> [!IMPORTANT]
> El frontend **no debe invocar** `navigator.geolocation.getCurrentPosition()` ni ninguna API de geolocalización del navegador durante el flujo de envío de presupuesto. El cálculo de distancia es responsabilidad exclusiva del backend. El profesional nunca recibe un prompt de permisos de ubicación al cotizar.

---

## 2. Reglas de Negocio y UI

### 2.1. Validaciones del Lado del Cliente (Antes de Enviar)

El formulario valida los campos antes de despachar la petición al backend:

| Campo | Tipo | Regla |
|-------|------|-------|
| `amount` | number | Requerido. > 0. Hasta 2 decimales. |
| `estimatedMinutes` | integer | Requerido. > 0. Sin decimales. |
| `note` | string | Opcional. Texto libre. |

### 2.2. Estado de la Solicitud

El botón "Enviar presupuesto" solo se muestra si la solicitud está en estado `OPEN` o `IN_QUOTATION`. Si el estado es `HIRED`, `COMPLETED` o `CANCELLED`, el botón no se renderiza (o queda deshabilitado con mensaje explicativo).

### 2.3. Presupuesto ya Enviado

Si el profesional ya envió un presupuesto a esa solicitud, el botón "Enviar presupuesto" se reemplaza por un indicador de estado "Presupuesto enviado" con el monto y los minutos, sin permitir reenvío.

### 2.4. Flujo del Formulario

El formulario puede presentarse como:
- Un **modal** activado desde el botón en el detalle de la solicitud, o
- Una **sección desplegable** dentro del detalle.

La decisión de diseño específica (modal vs. inline) se toma durante la implementación respetando el sistema de diseño existente. Se sugiere un modal para no interrumpir el contexto del detalle.

### 2.5. Notificación de Éxito

Al recibir `201 Created`, el frontend muestra una confirmación clara al profesional (mensaje inline o toast) indicando que el presupuesto fue enviado exitosamente. El estado del detalle se actualiza para reflejar "Presupuesto enviado".

---

## 3. User Scenarios & Testing *(mandatory)*

### User Story 1 — Envío Exitoso del Presupuesto desde el Detalle de la Solicitud (Priority: P1)

Como Profesional autenticado, quiero acceder a una solicitud activa desde mi panel, abrir un formulario para ingresar mi propuesta económica y enviarla con un clic, para presentar mi cotización al cliente sin fricciones.

**Why this priority**: Es el flujo central de la historia. Sin esta capacidad, el módulo de cotizaciones no tiene valor.

**Independent Test**: Desde `/solicitudes/:id` de una solicitud activa, activar "Enviar presupuesto", completar el formulario con `amount = 15000` y `estimatedMinutes = 120`, confirmar y verificar que se muestra el mensaje de éxito, que el botón desaparece o queda deshabilitado, y que no se invocó la API de geolocalización del navegador.

**Acceptance Scenarios**:

1. **Given** una solicitud en estado `OPEN` o `IN_QUOTATION`, **When** el profesional abre su detalle, **Then** ve el botón "Enviar presupuesto" (o equivalente) claramente visible en la pantalla.

2. **Given** el formulario de cotización abierto, **When** el profesional ingresa `amount = 15000.00` y `estimatedMinutes = 120` (y opcionalmente una nota), **Then** el formulario muestra los campos llenados y el botón "Confirmar" habilitado.

3. **Given** el formulario completado con datos válidos, **When** el profesional activa "Confirmar", **Then** el frontend envía `POST /api/v1/professionals/me/service-requests/{requestId}/quotations` con el cuerpo `{ "amount": 15000.00, "estimatedMinutes": 120, "note": "..." }` y **no** invoca ninguna API de geolocalización.

4. **Given** el backend responde `201 Created`, **When** se procesa la respuesta, **Then** el formulario se cierra, se muestra un mensaje de confirmación ("Presupuesto enviado correctamente"), y el botón "Enviar presupuesto" es reemplazado por un indicador de estado "Presupuesto enviado".

5. **Given** el profesional ya envió un presupuesto a esta solicitud, **When** abre el detalle nuevamente, **Then** ve el indicador "Presupuesto enviado" con el monto cotizado, sin la opción de enviar otro.

---

### User Story 2 — Validación del Formulario antes de Enviar (Priority: P1)

Como Profesional, quiero que el formulario me avise inmediatamente cuando mis datos son inválidos, para corregirlos antes de enviar la petición al servidor.

**Why this priority**: La validación del lado del cliente es un principio NON-NEGOTIABLE del frontend (Principio III de la constitución) y evita peticiones inválidas innecesarias.

**Independent Test**: Intentar confirmar el formulario con `amount = 0`, `amount` vacío, `estimatedMinutes = -1` y `estimatedMinutes` no entero, y verificar que el formulario muestra mensajes de error sin enviar ninguna petición HTTP.

**Acceptance Scenarios**:

1. **Given** el formulario con `amount` vacío o en blanco, **When** el profesional intenta confirmar, **Then** el campo muestra un error "El costo es requerido" y no se envía ninguna petición.

2. **Given** el formulario con `amount = 0` o `amount` negativo, **When** el profesional intenta confirmar, **Then** el campo muestra un error "El costo debe ser mayor a cero" y no se envía ninguna petición.

3. **Given** el formulario con `amount` que tiene más de 2 decimales (por ejemplo, `150.999`), **When** el profesional intenta confirmar, **Then** el campo muestra un error apropiado y no se envía ninguna petición.

4. **Given** el formulario con `estimatedMinutes` vacío, **When** el profesional intenta confirmar, **Then** el campo muestra un error "El tiempo estimado es requerido" y no se envía ninguna petición.

5. **Given** el formulario con `estimatedMinutes = 0` o negativo, **When** el profesional intenta confirmar, **Then** el campo muestra un error "El tiempo estimado debe ser mayor a cero" y no se envía ninguna petición.

6. **Given** el formulario con todos los campos válidos, **When** el profesional activa "Confirmar", **Then** no se muestran errores de validación y la petición se envía.

---

### User Story 3 — Manejo de Errores del Backend (Priority: P1)

Como Profesional, quiero entender qué ocurrió cuando el envío falla, para saber si debo corregir algo o si la solicitud ya no está disponible.

**Why this priority**: Los errores son parte del flujo real y deben comunicarse claramente para no dejar al profesional bloqueado.

**Independent Test**: Simular respuestas `400`, `409` (solicitud no cotizable), `409` (presupuesto duplicado), `404` y `500` desde el mock, y verificar que cada caso muestra el mensaje apropiado sin romper el layout.

**Acceptance Scenarios**:

1. **Given** el backend responde `400 Bad Request`, **When** se procesa el error, **Then** el formulario muestra el campo `message` de la respuesta del backend o un mensaje de respaldo claro; el formulario permanece abierto para que el profesional corrija.

2. **Given** el backend responde `409 Conflict` indicando que la solicitud ya no está activa (estado `HIRED`, `COMPLETED`, `CANCELLED`), **When** se procesa el error, **Then** el formulario muestra un mensaje claro ("Esta solicitud ya no acepta presupuestos") y se cierra; el botón "Enviar presupuesto" desaparece del detalle.

3. **Given** el backend responde `409 Conflict` indicando que el profesional ya tiene un presupuesto en esa solicitud, **When** se procesa el error, **Then** se muestra el mensaje del backend y el formulario se cierra; el detalle muestra el indicador "Presupuesto enviado".

4. **Given** el backend responde `404 Not Found`, **When** se procesa el error, **Then** el formulario muestra un mensaje indicando que la solicitud no está disponible con la opción de volver al listado.

5. **Given** el backend responde `500` o hay un error de red, **When** se procesa el error, **Then** el formulario muestra un mensaje de error y el botón "Reintentar" que permite reenviar la petición.

6. **Given** el backend responde `401`, **When** se procesa el error, **Then** se cierra la sesión local, se redirige al login existente una sola vez y no se produce bucle de redirección.

---

### User Story 4 — Estados de Carga y Accesibilidad del Formulario (Priority: P2)

Como Profesional, quiero saber cuándo el envío está en progreso para no enviar el presupuesto más de una vez accidentalmente.

**Why this priority**: El estado de carga protege contra dobles envíos y mejora la percepción de la aplicación.

**Independent Test**: Activar "Confirmar" y, mientras la petición está en curso, verificar que el botón está deshabilitado y muestra un indicador de carga; verificar también que el formulario tiene las marcas de accesibilidad correctas.

**Acceptance Scenarios**:

1. **Given** el profesional activa "Confirmar" y la petición está en curso, **When** observa el formulario, **Then** el botón "Confirmar" está deshabilitado y muestra un indicador de progreso, impidiendo un segundo envío.

2. **Given** el formulario abierto, **When** el profesional navega con teclado, **Then** los campos y botones son accesibles con Tab, tienen etiquetas visibles y asociadas (`label`), y el foco es visible.

3. **Given** un error de validación en el formulario, **When** se muestra el mensaje de error, **Then** el mensaje es anunciado por lectores de pantalla (usa `role="alert"` o `aria-live`).

4. **Given** el formulario en estado de carga, **When** el profesional intenta cerrar el formulario (ESC o botón de cierre), **Then** el cierre está disponible, pero se muestra una advertencia de que hay un envío en progreso.

---

### User Story 5 — Coherencia de Sesión y Rol (Priority: P2)

Como sistema, quiero que solo los profesionales autenticados y habilitados puedan ver y usar el botón de cotización, para proteger el flujo y respetar los roles.

**Why this priority**: La coherencia de roles es transversal y debe funcionar correctamente antes de que cualquier otro escenario tenga sentido.

**Independent Test**: Con sesión de cliente, verificar que el botón "Enviar presupuesto" no aparece en ninguna vista de solicitud. Con sesión profesional deshabilitada (si aplica), verificar que el botón no se muestra o la petición es rechazada.

**Acceptance Scenarios**:

1. **Given** una sesión de cliente, **When** el usuario navega a una vista de detalle de solicitud (si pudiera acceder), **Then** no ve el botón "Enviar presupuesto".

2. **Given** una sesión profesional habilitada, **When** abre el detalle de una solicitud en estado `OPEN` o `IN_QUOTATION`, **Then** ve el botón "Enviar presupuesto" disponible.

3. **Given** una sesión profesional habilitada, **When** abre el detalle de una solicitud en estado `HIRED`, `COMPLETED` o `CANCELLED`, **Then** no ve el botón "Enviar presupuesto" (o lo ve deshabilitado con un mensaje explicativo).

---

### Edge Cases

- **Solicitud que cambia de estado mientras el formulario está abierto**: si el profesional tiene el formulario abierto y la solicitud pasa a `HIRED` en ese intervalo, el backend responde `409`; el frontend trata el `409` de solicitud no cotizable como se describe en User Story 3.
- **`amount` con separador de miles** (por ejemplo, `15.000`): el campo numérico acepta únicamente el punto como separador decimal; se muestra un error si el formato es inválido.
- **`estimatedMinutes` con decimales** (por ejemplo, `90.5`): el campo debe ser tipo número entero; se valida antes de enviar.
- **`note` excesivamente larga**: si se define un límite de caracteres visible, el campo muestra un contador. Si el backend rechaza por extensión, se muestra el mensaje del backend.
- **Error de red durante el envío**: se muestra el mensaje de error y el botón "Reintentar" que reenvía la misma petición.
- **Cierre del modal durante la carga**: se permite cancelar, con advertencia. Al cancelar durante la carga, el resultado del backend (éxito o error) se descarta; el estado de la UI no refleja el presupuesto como enviado hasta que haya una confirmación del servidor.
- **Respuesta 201 recibida pero sesión ya cerrada en otra pestaña**: el 401 en la petición cierra la sesión local y redirige al login.
- **`distanceKm` en la respuesta `201`**: el frontend recibe el campo pero solo lo usa internamente; no lo muestra en el formulario ni en el mensaje de confirmación (se muestra al cliente, no al profesional).
- **Profesional sin cobertura configurada**: si la solicitud visible no tiene el botón de cotización habilitado por un `409` previo, se muestra el mensaje accionable del backend. No se muestra el formulario.

---

## 4. Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar el botón "Enviar presupuesto" (o equivalente) en la pantalla de detalle de solicitud (`/solicitudes/:id`) cuando la solicitud está en estado `OPEN` o `IN_QUOTATION` y la sesión es de un Profesional habilitado.
- **FR-002**: El sistema NO DEBE mostrar el botón "Enviar presupuesto" si la solicitud está en estado `HIRED`, `COMPLETED` o `CANCELLED`.
- **FR-003**: Al activar el botón, el sistema DEBE abrir un formulario (modal o sección inline) con los campos `amount` (costo), `estimatedMinutes` (tiempo estimado en minutos) y `note` (nota opcional).
- **FR-004**: El sistema DEBE validar `amount` en el cliente antes de enviar: requerido, positivo, mayor a cero, con hasta 2 decimales. Debe mostrar mensajes de error por campo si la validación falla.
- **FR-005**: El sistema DEBE validar `estimatedMinutes` en el cliente antes de enviar: requerido, entero positivo, mayor a cero. Debe mostrar mensajes de error por campo si la validación falla.
- **FR-006**: El sistema **NO DEBE** invocar `navigator.geolocation.getCurrentPosition()` ni ninguna API de geolocalización del navegador durante el flujo de envío de presupuesto. El cálculo de distancia es responsabilidad exclusiva del backend.
- **FR-007**: El sistema DEBE enviar la petición mediante el `apiClient` existente (con el interceptor JWT) al endpoint `POST /api/v1/professionals/me/service-requests/{requestId}/quotations`, con el cuerpo `{ "amount", "estimatedMinutes", "note" }`.
- **FR-008**: Al recibir `201 Created`, el sistema DEBE cerrar el formulario y mostrar una confirmación de éxito al profesional.
- **FR-009**: Al recibir `201 Created`, el sistema DEBE reemplazar el botón "Enviar presupuesto" por un indicador de estado "Presupuesto enviado" (con el monto, si disponible), impidiendo reenvíos.
- **FR-010**: Si el profesional ya tiene un presupuesto enviado en esa solicitud (detectado por el indicador previo en la UI o por un `409` de presupuesto duplicado), el formulario NO DEBE mostrarse; en su lugar se muestra el indicador de "Presupuesto enviado".
- **FR-011**: Mientras la petición está en curso, el sistema DEBE deshabilitar el botón "Confirmar" y mostrar un indicador de progreso para prevenir dobles envíos.
- **FR-012**: Al recibir `400 Bad Request`, el sistema DEBE mostrar el campo `message` del cuerpo de error; el formulario permanece abierto.
- **FR-013**: Al recibir `409 Conflict` por solicitud no cotizable, el sistema DEBE mostrar el mensaje del backend, cerrar el formulario y ocultar el botón "Enviar presupuesto" del detalle.
- **FR-014**: Al recibir `409 Conflict` por presupuesto duplicado, el sistema DEBE mostrar el mensaje del backend, cerrar el formulario y mostrar el indicador "Presupuesto enviado".
- **FR-015**: Al recibir `404 Not Found`, el sistema DEBE mostrar el mensaje del backend con la opción de volver al listado.
- **FR-016**: Al recibir `500` o error de red, el sistema DEBE mostrar el mensaje de error y ofrecer "Reintentar" para reenviar la petición.
- **FR-017**: Al recibir `401`, el sistema DEBE cerrar la sesión local, redirigir al login existente una sola vez y no producir bucle de redirección.
- **FR-018**: El sistema DEBE cumplir accesibilidad básica en el formulario: campos con etiquetas asociadas (`label`), foco inicial en el primer campo al abrirse, foco gestionado al cerrarse, mensajes de error anunciados con `role="alert"` o `aria-live`, botón "Confirmar" con nombre accesible y foco visible.
- **FR-019**: El sistema DEBE reutilizar el `apiClient` existente y los componentes del sistema de diseño (`Button`, tokens `brand-*`, `lucide-react`). No se introducen nuevas dependencias.
- **FR-020**: El desarrollo DEBE incluir escenarios en el mock en memoria (`VITE_ENABLE_MOCK_API`) para el envío de presupuesto: éxito (`201`), error de validación (`400`), solicitud no cotizable (`409`), presupuesto duplicado (`409`), no encontrada (`404`), error de servidor (`500`) y sesión vencida (`401`).
- **FR-021**: El mock DEBE permitir seleccionar el escenario de cotización mediante el selector de escenarios existente (o una extensión de él), visible solo en desarrollo.
- **FR-022**: El servicio de cotizaciones DEBE seguir el patrón existente: interfaz de servicio, implementación real sobre `apiClient` e implementación mock en memoria. La interfaz DEBE exponer al menos `submit(requestId, payload)`.
- **FR-023**: El sistema NO DEBE usar `any`; los tipos dinámicos usan `unknown` con type guards. Todos los tipos de petición y respuesta deben tener interfaces TypeScript explícitas en `src/types/`.
- **FR-024**: Los tests DEBEN cubrir: servicio real (que llama al endpoint correcto con el cuerpo correcto), mock (que devuelve los escenarios esperados), hook (flujo de envío exitoso y de error), componente de formulario (validaciones, estados de carga, mensajes de error) y manejo de 401. Deben colocarse junto al código que prueban.
- **FR-025**: La interfaz DEBE ser responsive y mantener el formulario utilizable en pantallas pequeñas, con áreas táctiles adecuadas.

### Contract & Data Constraints

El contrato del backend es la fuente de verdad.

**Envío de presupuesto** — `POST /api/v1/professionals/me/service-requests/{requestId}/quotations`:

```json
// Request Body
{
  "amount": 15000.00,
  "estimatedMinutes": 120,
  "note": "Incluye mano de obra y materiales básicos."
}

// Response 201
{
  "id": 42,
  "serviceRequestId": 2003,
  "amount": 15000.00,
  "estimatedMinutes": 120,
  "note": "Incluye mano de obra y materiales básicos.",
  "distanceKm": 2.4,
  "status": "SENT",
  "createdAt": "2026-10-26T18:00:00Z"
}
```

**Errores** — todos llevan `{ timestamp, status, error, message, path }`. Se muestra `message`.

| Código | Situación |
|--------|-----------|
| `400` | Validación fallida (campo inválido) |
| `401` | Sin sesión válida |
| `403` | Sin rol `PROFESSIONAL` o perfil deshabilitado |
| `404` | Solicitud no encontrada |
| `409` | Solicitud no cotizable o presupuesto duplicado |
| `500` | Error interno |

### Textos de Interfaz de Referencia

- **Botón principal**: "Enviar presupuesto"
- **Título del formulario**: "Enviar presupuesto"
- **Label monto**: "Costo estimado ($)"
- **Placeholder monto**: "0.00"
- **Label tiempo**: "Tiempo estimado (minutos)"
- **Placeholder tiempo**: "ej. 120"
- **Label nota**: "Nota para el cliente (opcional)"
- **Botón confirmar**: "Confirmar envío"
- **Botón cancelar**: "Cancelar"
- **Confirmación de éxito**: "Presupuesto enviado correctamente"
- **Indicador post-envío**: "Presupuesto enviado"
- **Error solicitud no cotizable**: "Esta solicitud ya no acepta presupuestos"
- **Error presupuesto duplicado**: usar `message` del backend
- **Reintentar**: "Reintentar"
- **Volver al listado**: "Volver al listado"
- **Cargando**: usar indicador de progreso accesible

### Key Entities (Tipos TypeScript)

```typescript
// src/types/quotation.ts

export interface CreateQuotationRequest {
  amount: number;
  estimatedMinutes: number;
  note?: string;
}

export interface QuotationResponse {
  id: number;
  serviceRequestId: number;
  amount: number;
  estimatedMinutes: number;
  note?: string;
  distanceKm: number | null;
  status: QuotationStatus;
  createdAt: string; // ISO-8601
}

export type QuotationStatus = 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
```

---

## 5. Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de los envíos con datos válidos (`amount > 0`, `estimatedMinutes > 0`) resultan en `201 Created` y se muestra la confirmación de éxito al profesional.
- **SC-002**: El 100% de los intentos de confirmar el formulario con datos inválidos muestran el error por campo correspondiente sin enviar ninguna petición HTTP.
- **SC-003**: En el 100% de los envíos de presupuesto, la API de geolocalización del navegador no es invocada.
- **SC-004**: El 100% de los errores del backend muestra el campo `message` del cuerpo de error o un mensaje de respaldo apropiado; ningún error deja al usuario bloqueado sin acción disponible.
- **SC-005**: Un `401` durante el flujo de cotización cierra la sesión local y redirige al login existente una sola vez, sin bucle de redirección.
- **SC-006**: El botón "Confirmar" se deshabilita durante el envío en el 100% de los casos, impidiendo dobles envíos.
- **SC-007**: El formulario de cotización cumple accesibilidad básica: todos los campos tienen etiquetas, los errores son anunciados por lectores de pantalla, el foco se gestiona correctamente al abrir y cerrar.
- **SC-008**: Los 8 escenarios mínimos del mock (éxito, `400`, `409` no cotizable, `409` duplicado, `404`, `500`, error de red, `401`) son seleccionables en desarrollo sin editar código ni reiniciar la aplicación.
- **SC-009**: La funcionalidad se entrega sin dependencias nuevas, sin `any` y sin regresiones en la suite existente; la compilación TypeScript finaliza sin errores.

---

## 6. Assumptions

- **A-001**: El `apiClient` existente maneja el token JWT y los errores HTTP; el servicio de cotizaciones lo reutiliza sin modificaciones al cliente.
- **A-002**: El sistema de diseño (`Button`, tokens `brand-*`, `lucide-react`) provee los componentes necesarios para el formulario sin crear nuevos.
- **A-003**: El mock en memoria ya soporta el patrón de escenarios seleccionables; el nuevo escenario de cotización se añade al selector existente.
- **A-004**: El detalle de solicitud (`/solicitudes/:id`) ya existe; US 4B lo **extiende** añadiendo el botón y el formulario, sin reescribir la pantalla.
- **A-005**: No existe una pantalla separada para el formulario de cotización; el flujo ocurre dentro del contexto del detalle (modal o sección inline).
- **A-006**: El estado "ya cotizó" del profesional en una solicitud específica se determina a partir de la respuesta del backend (si el GET del detalle no lo provee) o bien al recibir un `409` de presupuesto duplicado. No se mantiene estado local persistido entre sesiones para este indicador.
- **A-007**: La respuesta `201` incluye `distanceKm`, pero este valor no se muestra al profesional en su confirmación; es información para el cliente.
- **A-008**: Si el GET del detalle de la solicitud expone información sobre si el profesional ya cotizó (campo `hasQuotation` u otro), se usa para mostrar el indicador sin necesidad de intentar enviar. Si no lo expone, el indicador se activa solo tras un envío exitoso o un `409` de duplicado en la sesión actual.
- **A-009**: El formato de `amount` usa punto como separador decimal, consistente con el contrato JSON del backend.
- **A-010**: Los nombres de campos en JSON usan **camelCase** (`amount`, `estimatedMinutes`, `distanceKm`), consistente con el resto de la API.

---

## 7. Out of Scope

- Aceptación, rechazo o visualización de presupuestos por parte del cliente.
- Flujo de contratación, pagos, chat y notificaciones en tiempo real.
- Edición de un presupuesto ya enviado.
- Mostrar `distanceKm` al profesional en su confirmación.
- Pantalla de "Mis presupuestos enviados" para el profesional.
- Modificar el layout existente del panel profesional.
- Agregar nuevas dependencias de librerías.
- Modificar el comportamiento existente de US 4A (listado y detalle de solicitudes).
- Cambios en el backend (pertenecen a `altoque_backend`).
