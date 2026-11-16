# Research: US 14 — Iniciar Reclamo o Disputa sobre un Trabajo

## 1. Technical Context & Constraints Resolution

### Decisión 1: Flujo y Arquitectura de Pantallas
- **Decisión**: Se implementa una página dedicada para el flujo de reclamo (`/solicitudes/:id/reclamo`), y la vista de confirmación post-reclamo (`/solicitudes/:id/reclamo/exito` o estado en la misma página de disputa), además de integrar el detalle del servicio con los estados "Realizado" (con contador de 48h), "Pendiente", y "En disputa".
- **Fundamento**: Las referencias visuales `US14_01.png` a `US14_08.png` muestran claramente páginas independientes con navegación de miga de pan (`Cliente / Gestión del servicio / Iniciar un reclamo`), cabecera de búsqueda/avatar y panel lateral resumen del servicio con el cuadro "Tu pago está protegido". Esto supera al modal preliminar básico que existía en US 12.
- **Alternativas consideradas**:
  - Modal sobre el detalle: Fue la solución temporal de US 12, pero `US14_02.png` a `US14_05.png` exigen una vista completa con carga de 1 a 10 fotos, contador de archivos, validación detallada por archivo y pasos estructurados.

### Decisión 2: Consumo de Endpoints del Backend AlToque
- **Decisión**: Crear `disputeService.ts` (con `disputeServiceReal` y `disputeService.mock.ts` según el patrón del proyecto) consumiendo:
  1. `GET /api/v1/client/service-requests/{requestId}/dispute-eligibility`: Consulta si el botón "Iniciar reclamo" debe mostrarse y habilitarse, incluyendo `hoursRemaining` y `reasonNotEligible`.
  2. `POST /api/v1/client/service-requests/{requestId}/disputes`: Envío `multipart/form-data` con `reason`, `description` (opcional/motivo mapeado) y `photos` (array de binarios de imagen).
  3. `GET /api/v1/disputes/{disputeId}`: Detalle completo de la disputa para la vista de seguimiento / éxito.
- **Fundamento**: El backend ya implementa exactamente estos contratos en `JobDisputeClientController.java` y `job-disputes-api.yaml`.
- **Alternativas consideradas**: Usar sólo `solicitudService.initiateClaim`: Es un endpoint legacy sin soporte de adjuntos ni fotos de evidencia requeridas por US 14.

### Decisión 3: Mapeo de Motivos de Disputa (UI vs Backend DTO)
- **Decisión**: Mapear los 4 motivos visuales de `US14_02.png` a los enums soportados por el backend:
  - "El problema continúa" -> `POOR_QUALITY` / `PROBLEM_CONTINUES`
  - "El trabajo quedó incompleto" -> `JOB_INCOMPLETE`
  - "Daños durante el servicio" -> `PROPERTY_DAMAGE`
  - "Otro motivo" -> `OTHER`
- **Fundamento**: El backend acepta en `DisputeReason`: `[JOB_INCOMPLETE, POOR_QUALITY, PROPERTY_DAMAGE, UNJUSTIFIED_ABSENCE, INCORRECT_PRICING, OTHER]`. Para el caso de "El problema continúa", se mapea a `POOR_QUALITY` (o el enum equivalente en backend), asegurando paridad estricta con la API.

### Decisión 4: Validación de Evidencias en Cliente (Fotos)
- **Decisión**:
  - Tipos MIME aceptados: `image/jpeg`, `image/png`, extensiones `.jpg`, `.jpeg`, `.png`.
  - Tamaño máximo por foto: 5 MB (`5 * 1024 * 1024` bytes).
  - Cantidad: Mínimo 1 foto válida, máximo 10 fotos.
  - Validación individual por archivo: Si el usuario selecciona múltiples archivos y alguno excede el tamaño o tiene formato inválido (ej. `.mp4`), se resalta individualmente en rojo con su error respectivo sin descartar los válidos, tal como se muestra en `US14_03.png`.
- **Fundamento**: Principio III de la Constitución (validación estricta en cliente) y fidelidad con `US14_03.png`.

### Decisión 5: Cálculo y Visualización del Plazo de 48 Horas
- **Decisión**:
  - Si el servicio está en estado `COMPLETED` / "Realizado", se calcula la diferencia contra `markedCompletedAt` + 48 horas (o el valor provisto por `dispute-eligibility`).
  - Si restan horas, se muestra el banner verde `US14_01.png`: "Todavía podés iniciar un reclamo. Te quedan X h Y min. Podés reclamar hasta el [fecha] a las [hora]."
  - Si transcurrieron más de 48 horas, se muestra el banner de advertencia `US14_06.png`: "El plazo para reclamar terminó. Pasaron más de 48 h desde que marcaste el servicio como realizado." y el botón "Iniciar reclamo" se desactiva.
- **Fundamento**: Requerimientos funcionales FR-002, FR-003 y diseño de `US14_01.png` y `US14_06.png`.
