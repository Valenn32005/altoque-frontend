# Research & Technical Decisions: US 18 - Cancelar Solicitud (Frontend)

**Feature**: `18-cancelar-solicitud`
**Date**: 2026-10-23

## 1. Motivo predefinido en lugar de texto libre

### Decision
El motivo viaja como un enum (`ServiceRequestCancelReason`) con las 5 opciones definidas por el backend. El front expone las etiquetas en `CANCEL_REASON_OPTIONS` y envía el código.

### Rationale
- El backend valida el motivo con `ServiceRequestCancelReason.fromName` y lo persiste como `VARCHAR(60)`; un texto libre sería rechazado.
- Las etiquetas quedan centralizadas y coinciden con el enum Java, evitando divergencias.

### Alternatives considered
- **Campo de texto libre**: descartado; el contrato del backend no lo admite y complicaría las métricas de cancelación.

---

## 2. Confirmación accesible en un diálogo

### Decision
`CancelSolicitudDialog` implementa un modal con `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, foco inicial en la primera opción, cierre con Escape (solo si no está enviando) y restauración del foco al elemento previo.

### Rationale
- La acción es destructiva e irreversible; la confirmación explícita evita bajas accidentales.
- El foco gestionado permite operar el diálogo con teclado y lectores de pantalla sin dependencias externas.

### Alternatives considered
- **`window.confirm`**: descartado; no permite un radio group ni un mensaje de error dentro del diálogo.
- **Librería de modales**: descartada por la restricción de no agregar dependencias.

---

## 3. Deshabilitar en lugar de ocultar la acción

### Decision
Todas las tarjetas muestran el botón Cancelar, pero `isCancelableStatus` lo deshabilita en `HIRED`/`COMPLETED`/`CANCELLED`. El `title` explica el motivo.

### Rationale
- La acción queda descubrible y consistente entre tarjetas; el usuario entiende por qué no puede cancelar.
- El backend sigue siendo la fuente de verdad: si el estado cambió, el 409 se muestra dentro del diálogo.

### Alternatives considered
- **Ocultar el botón**: descartado; la tarjeta cambiaría de estructura según el estado y el usuario no vería la acción disponible en otros casos.

---

## 4. Éxito con recarga del listado

### Decision
Tras un `cancel` exitoso, `MisSolicitudesPage` cierra el diálogo y llama a `reload()` de `useMisSolicitudes`. El hook conserva `cancelled` para mostrar el alert de éxito y el motivo en esa tarjeta.

### Rationale
- La recarga garantiza que el estado, `cancelReason` y `cancelledAt` provengan del backend.
- El `cancelled` local permite el feedback inmediato sin duplicar la lógica de la respuesta.

### Alternatives considered
- **Actualizar solo el estado local**: descartado; podría divergir de los datos persistidos.

---

## 5. Efectos colaterales en el backend

### Decision
El front no intenta cancelar cotizaciones ni reembolsar pagos. Esos efectos los ejecuta el backend mediante `QuotationCancellationPort` y `PaymentRefundPort`, hoy con implementaciones de logging.

### Rationale
- Mantener la separación de responsabilidades y no simular en el cliente operaciones financieras.
- El mensaje de éxito del listado solo confirma la cancelación; la baja real de cotizaciones/pagos queda a cargo de los puertos del backend (hoy implementados con logging).

### Alternatives considered
- **Llamadas adicionales del front a cotizaciones/pagos**: descartadas; no existen endpoints públicos para esas operaciones y rompería la transaccionalidad.
