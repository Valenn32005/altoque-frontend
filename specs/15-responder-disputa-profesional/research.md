# Phase 0: Research & Decision Log — US 15: Responder a Disputa (Profesional)

**Feature**: US 15 — Responder a Disputa Iniciada por un Cliente
**Date**: 2026-11-16
**Status**: Completed

## 1. Contexto y Objetivos

El profesional necesita revisar reclamos iniciados por los clientes en servicios contratados, conocer el tiempo restante (ventana de 72 horas desde la apertura) y remitir su descargo junto con evidencias fotográficas (previas y posteriores) y opcionalmente registros de chat, visualizando el estado "En disputa" con retención de fondos preventiva.

Se evaluaron las decisiones arquitectónicas y técnicas para alinearse con la Constitución de AlToque Frontend y con el diseño documentado en `docs/ui-reference/US-15`.

---

## 2. Decisiones Arquitectónicas y Técnicas

### Decisión 1: Ruteo y Acceso para el Profesional
- **Elección**:
  - Vista de notificación / detalle de la disputa para el profesional: `/profesional/disputas/:disputeId`
  - Vista de formulario para presentación de evidencias: `/profesional/disputas/:disputeId/responder`
  - Vista de confirmación / estado del descargo: `/profesional/disputas/:disputeId/confirmacion` (o estado reflejado en la misma vista/sub-ruta).
  - Protección con `ProtectedRoute allowedRoles={['PROFESSIONAL']}`.
- **Razón**: Respeta el espacio de nombres de rutas de profesional (`/profesional/...`), desacoplado de las vistas de cliente (`/solicitudes/:id/reclamo`), y previene colisión de roles y layouts.
- **Alternativas consideradas**:
  - Reutilizar `/solicitudes/:id/reclamos/:disputeId`: Dificulta el control granular de roles y permisos específicos del rol profesional vs cliente.

### Decisión 2: Estructura del Modelo de Datos y DTOs de Respuesta del Profesional
- **Elección**: Extender `src/types/dispute.ts` para incorporar:
  - `DisputeProfessionalResponse`: detalle de la respuesta enviada por el profesional (descargo, fotos, extracto de chat, fecha y si fue a tiempo).
  - `ProfessionalDisputeDetail`: incluye datos completos de la disputa (`id`, `serviceRequestId`, `clientName`, `title`, `reason`, `description`, `clientPhotos`, `amountRetained`, `createdAt`, `deadlineAt`, `isExpired`, `status`, `professionalResponse`).
  - `SubmitDisputeEvidencePayload`: payload para el envío con `disputeId`, `descargo` (string <= 500 chars), `photos` (File[] 1 a 10), `chatLog` (string <= 1000 chars opcional).
- **Razón**: Permite tipado estricto (NON-NEGOTIABLE Constitución Principio II) y desacoplamiento limpio entre la vista y el servicio.
- **Alternativas consideradas**:
  - Modificar únicamente el DTO de creación de reclamo: Inapropiado porque el reclamo lo crea el cliente (`POST /client/service-requests/{id}/disputes`) y el profesional responde al reclamo (`POST /professional/disputes/{id}/evidence` o `/disputes/{id}/evidence`).

### Decisión 3: Carga de Archivos de Chat (.txt) y Validación en Cliente
- **Elección**:
  - Para las imágenes: selector de archivos con filtro `image/jpeg,image/png,image/jpg` y chequeo de tamaño individual <= 5 MB (máx. 10 fotos).
  - Para el registro de chat: campo textarea con contador regresivo `0 / 1000 caracteres` + botón "Adjuntar texto exportado (.txt)" que utiliza un `<input type="file" accept=".txt">` oculto. Al seleccionar el archivo `.txt`, se lee con `FileReader.readAsText()` en el navegador, validando que el contenido se cargue en el textarea (o notificando si excede los 1000 caracteres).
- **Razón**: Coincide al 100% con la UI de referencia `docs/ui-reference/US-15/Captura desde 2026-11-16 20-27-51.png` y garantiza validación previa en cliente (Constitución Principio III).
- **Alternativas consideradas**:
  - Subir el archivo `.txt` como multipart separado sin previsualizar en el textarea: Rechazado porque la UI muestra explícitamente el texto dentro del textarea tras adjuntar o pegar.

### Decisión 4: Gestión del Temporizador de 72 Horas
- **Elección**: Crear un hook `useDisputeCountdown(deadlineAt: string | Date)` que retorne horas, minutos, segundos y un flag `isExpired`.
  - El formato visual destacado en la tarjeta lateral es `HH : MM : SS` (ej. `71 : 59 : 12`).
  - Si el tiempo llega a `00 : 00 : 00` o ya estaba vencido al ingresar, se transiciona automáticamente al estado de Plazo Vencido (`US15 · 06 · Plazo vencido`).
- **Razón**: Proporciona cálculo preciso y actualización en tiempo real en la UI sin depender de recargas de página.
- **Alternativas consideradas**:
  - Mostrar solo texto estático "3 días": Rechazado por inconsistencia con la referencia visual que exhibe cronómetro con horas, minutos y segundos.

### Decisión 5: Mock & Real Service Integration
- **Elección**: Incorporar los nuevos métodos a `DisputeService` (`disputeService.real.ts` y `disputeService.mock.ts`):
  - `getProfessionalDispute(disputeId: number): Promise<ProfessionalDisputeDetail>`
  - `submitDisputeEvidence(payload: SubmitDisputeEvidencePayload): Promise<ProfessionalDisputeDetail>`
- **Razón**: Sigue el patrón existente del proyecto con soporte nativo para `VITE_ENABLE_MOCK_API === 'true'` para pruebas locales completas sin depender del backend.
