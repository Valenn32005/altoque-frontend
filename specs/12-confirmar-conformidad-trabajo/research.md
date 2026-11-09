# Research & Technical Decisions: US 12 — Confirmar Conformidad del Trabajo

**Branch**: `feature/us-12-conformidad-trabajo` | **Date**: 2026-11-09 | **Spec**: [specs/12-confirmar-conformidad-trabajo/spec.md](spec.md)

---

## 1. Backend API Alignment & Endpoints

### Context
El backend de AlToque ya implementó en el sprint corriente el soporte para US 12 mediante la migración `V128__service_request_confirmation_code_and_claim.sql` y controladores en `ServiceRequestController.java`.

### Decision
Utilizar los endpoints oficiales del backend bajo `/api/v1/clients/me/service-requests`:
- `GET /api/v1/clients/me/service-requests/{id}`: Devuelve `ServiceRequestDTO` que ya incluye los campos de US 12: `confirmationCode` (String nullable), `confirmedAt` (Instant nullable), `claimInitiated` (boolean nullable) y `claimInitiatedAt` (Instant nullable).
- `GET /api/v1/clients/me/service-requests/{id}/confirmation-code`: Devuelve `ServiceConfirmationCodeResponseDTO` con `{ requestId, confirmationCode, status }`. Solo accesible por el cliente titular en estado `HIRED` o `COMPLETED`.
- `POST /api/v1/clients/me/service-requests/{id}/initiate-claim`: Acepta JSON opcional `InitiateClaimRequestDTO` con `{ reason?: string }` (validado a máximo 500 caracteres). Devuelve `InitiateClaimResponseDTO` con `{ requestId, claimInitiated: true, message: string }`.

### Rationale
- Los contratos están testeados y vigentes en el backend.
- Mantener paridad exacta con estos DTOs garantiza cumplimiento estricto del Principio II de la Constitución (Strict Type Safety & Backend DTO Parity).

### Alternatives Considered
- *Crear una entidad de reclamos separada en frontend*: Rechazado porque la gestión formal de disputas se desarrollará en el próximo sprint; actualmente el backend opera con la bandera `claimInitiated` e `initiate-claim` a nivel solicitud.

---

## 2. Visual Layout & UI Reference Parity (`us12-1.png`, `us12-2.png`, `us12-3.png`)

### Context
El usuario proveyó tres capturas de pantalla de referencia directa:
- `us12-1.png`: Vista principal en dos columnas.
  - Columna izquierda: tarjeta de datos de la solicitud ("Instalación de aire acondicionado split", "Refrigeración", "Palermo, CABA", descripción, "Publicada por vos Lucía Fernández (vos)") y tarjeta de cotización aceptada ("Cotización aceptada", "Aceptada", "$185.000", "2 días", profesional "Martín Sosa", botón "Abrir chat").
  - Columna derecha: tarjeta superior con "Estado del trabajo" (badge "Pendiente"), separador, "Código de confirmación" ("Solo vos podés verlo" con icono de ojo), caja destacada verde clara con código de 6 dígitos en texto grande ("739124"), texto instructivo ("Compartilo con el profesional solo cuando el trabajo esté terminado y estés conforme"), y tarjeta inferior "¿No estás conforme?" con botón "Iniciar reclamo".
- `us12-2.png`: Modal accesible "Iniciar reclamo" centrado con fondo atenuado.
  - Encabezado: "Iniciar reclamo", botón cerrar [X].
  - Subtítulo: "Contanos qué pasó con el trabajo de [Nombre Profesional]. El reclamo quedará asociado a esta solicitud."
  - Textarea: "Descripción del problema" (con soporte de hasta 500 caracteres).
  - Alerta informativa: icono info + "No compartas el código. Mientras la disputa esté abierta, el trabajo no podrá marcarse como realizado."
  - Botones inferiores: "Cancelar" y "Enviar reclamo".
- `us12-3.png`: Estado luego de enviar el reclamo.
  - Banner superior verde: "Tu reclamo fue enviado. La solicitud está En disputa. Podés consultar tu reclamo desde el detalle."
  - Columna derecha: "Estado del trabajo" con badge "En disputa". Tarjeta superior cambia a "Confirmación no disponible" con mensaje explicativo y caja gris deshabilitada "Código de confirmación no disponible".
  - Tarjeta inferior cambia a "Tu reclamo" con texto "El reclamo quedó asociado a esta solicitud. Podés consultar el detalle desde acá." y botón "Ver reclamo".

### Decision
Crear una estructura modular de componentes que reproduzca con total fidelidad el layout y los tokens visuales de AlToque:
- `ClientSolicitudDetailPage`: Página contenedora dentro de `DashboardLayout`.
- `SolicitudAcceptedQuotationCard`: Tarjeta de la cotización aceptada y acceso directo a chat.
- `SolicitudConfirmationPanel`: Tarjeta lateral que conmuta reactivamente entre el estado regular (código activo) y el estado en disputa (código bloqueado).
- `InitiateClaimDialog`: Diálogo modal accesible (`role="dialog"`, `aria-modal="true"`) con validación de caracteres.

### Rationale
Cumple rigurosamente el Principio VI de la Constitución (Visual Fidelity & UI Reference Compliance).

---

## 3. Arquitectura de Rutas para `/solicitudes/:id`

### Context
En `App.tsx`, la ruta `/solicitudes/:id` actualmente está protegida exclusivamente para `PROFESSIONAL` con `ProfessionalSolicitudDetailPage`. Para clientes, no había una vista dedicada de detalle de solicitud, sino el listado `/solicitudes`.

### Decision
Actualizar la ruta `/solicitudes/:id` para permitir ambos roles (`allowedRoles={['CLIENT', 'PROFESSIONAL']}`), utilizando un componente enrutador `SolicitudDetailRouterPage` similar a como `SolicitudesIndexPage` enruta `/solicitudes`:
- Si el usuario es `PROFESSIONAL`: renderiza `<ProfessionalSolicitudDetailPage />`.
- Si el usuario es `CLIENT`: renderiza `<ClientSolicitudDetailPage />`.
- En `MisSolicitudesPage.tsx`, permitir acceder al detalle haciendo clic en la tarjeta o mediante botón accesible.

### Rationale
Mantiene la coherencia REST de URLs en la plataforma sin alterar la experiencia existente del profesional.

---

## 4. Estado y Carga de Cotización Aceptada

### Context
Para mostrar el bloque de "Cotización aceptada" con el monto, plazo, nombre del profesional y botón "Abrir chat", se requieren los datos de la cotización que fue aceptada para esa solicitud.

### Decision
Crear un hook unificado `useClientSolicitudDetail(requestId)` que orqueste:
1. La llamada a `solicitudService.getMy(requestId)` (que provee los datos de la solicitud y los campos US 12).
2. Si la solicitud está en estado `HIRED` o `COMPLETED`, llama a `quotationService.listForRequest(requestId)` para extraer la cotización con status `ACCEPTED`.
3. Maneja estados asíncronos (`loading`, `success`, `error`), función `refetch` y el estado del banner de reclamo enviado.

### Rationale
Cumple el Principio I de la Constitución (Component & Service Separation): la vista queda limpia de llamadas Axios directas y la lógica de composición de datos se centraliza en un hook reutilizable y testeable de forma aislada.

---

## 5. Soporte de Mocks para Desarrollo Local y Tests (Principio V)

### Context
Para permitir probar la experiencia completa sin necesidad de levantar el backend o base de datos, el proyecto dispone de mocks en memoria configurables mediante `VITE_ENABLE_MOCK_API`.

### Decision
Incorporar en `solicitudService.mock.ts` y `quotationService.mock.ts`:
- Un escenario con solicitud contratada (`HIRED`), cotización aceptada de Martín Sosa ($185.000, 2 días), código de confirmación `"739124"` y sin reclamo.
- Implementación de `initiateClaim` en el mock que conmuta `claimInitiated: true` y guarda `claimReason`.
- Implementación de `getConfirmationCode` en el mock.

### Rationale
Garantiza Developer Experience y Local Readiness (Principio V de la Constitución).
