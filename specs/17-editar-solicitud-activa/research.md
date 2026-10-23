# Research & Technical Decisions: US 17 - Editar Solicitud Activa (Frontend)

**Feature**: `17-editar-solicitud-activa`
**Date**: 2026-10-23

## 1. Semántica "conservar vs. reemplazar" la galería de fotos

### Decision
`UpdateServiceRequestRequest.photos: readonly File[] | null`. El servicio solo agrega el campo `photos` al `FormData` cuando la lista no es `null`; si no se envía el campo, el backend conserva las fotos actuales.

### Rationale
- El contrato del backend (US 17) usa la presencia/ausencia de `photos` para decidir entre conservar o reemplazar: enviar siempre una lista haría imposible distinguir "no toqué las fotos" de "quité todas las fotos".
- El usuario edita la galería solo cuando agrega o quita fotos, y el reemplazo es por completo (como la creación).

### Alternatives considered
- **Enviar las fotos "existentes" del servidor con la edición**: descartado; reenviar archivos ya almacenados es innecesario y complica el payload.

---

## 2. Editabilidad evaluada en el front

### Decision
La acción "Editar" del listado se muestra solo si `isEditableStatus(status)` es true, con la lista de estados no editables duplicada de la del backend (`solicitudStatus.ts`).

### Rationale
- Ocultar la acción da mejor UX que mostrarla y fallar; el contador queda en el hint `not-editable-hint`.
- El backend sigue siendo fuente de verdad: si el estado cambia entre el listado y el envío, el 409 se muestra con su mensaje ("La solicitud ya no puede modificarse...").

---

## 3. Reuso del `SolicitudForm` de la US 5

### Decision
El formulario de edición es el mismo componente `SolicitudForm`, precargado con `initialValues` (datos) y `existingPhotos` (galería del detalle). El formulario informa `photosChanged` para distinguir "conservar" de "reemplazar".

### Rationale
- Misma validación, mismas reglas de fotos y misma paridad de mensajes en ambas pantallas; evita divergencias de comportamiento entre crear y editar.

---

## 4. El listado como hub de la edición

### Decision
`MisSolicitudesPage` es la única entrada a la edición (todas `/solicitudes`, orden más recientes primero) y también lo será de la cancelación (US 18).

### Rationale
- El cliente sigue sus solicitudes desde el dashboard; tener un listado propio con estados evita construir pantallas de detalle/profesionales por separado.
- Tras una edición (o cancelación) se refresca el listado para reflejar el estado real.
