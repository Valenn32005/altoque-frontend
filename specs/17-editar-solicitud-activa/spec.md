# Feature Specification: US 17 - Editar Solicitud Activa (Frontend)

**Feature Branch**: `feature/us-5-17-18-modulo-solicitudes`  
**Created**: 2026-10-23  
**Status**: Implemented

## User Description & Value Proposition

**Como** Cliente de AlToque  
**Quiero** editar una solicitud propia que sigue activa desde el listado "Mis solicitudes"  
**Para** corregir o actualizar el detalle del servicio (título, descripción, oficio, ubicación, disponibilidad y galería de fotos) sin tener que cancelarla y volver a publicarla.

---

## Criterios de Aceptación

1. **Acceso**: En el listado `/solicitudes`, la acción **Editar** de una solicitud activa (`OPEN`/`IN_QUOTATION`) navega a `/solicitudes/:id/editar`. En `HIRED`/`COMPLETED`/`CANCELLED` el botón se muestra **deshabilitado**, el enlace no navega y aparece una aclaración acorde al estado (`data-testid="not-editable-hint"`): cotización aceptada/trabajo avanzado, solicitud completada o solicitud cancelada. La pantalla de edición también bloquea el formulario si el detalle llega en un estado no editable.
2. **Formulario precargado**: La pantalla de edición toma el detalle con `GET /api/v1/clients/me/service-requests/{id}` y precarga título, descripción, oficio, ubicación, disponibilidad y las fotos actuales de la solicitud.
3. **Galería**: Si el usuario no modifica las fotos, se conservan (`photos: null` en el envío). Si selecciona archivos nuevos, el conjunto se reemplaza por completo, con las mismas reglas de la creación (1–5, .jpg/.jpeg/.png, 30 MB) y mensajes idénticos. Las fotos actuales se muestran como referencia y no se eliminan individualmente desde el formulario.
4. **Envío**: `PATCH /api/v1/clients/me/service-requests/{id}` (multipart), sin doble envío (`isSubmittingRef`). Con éxito (HTTP 200) se muestra el aviso "Cambios guardados" en la misma pantalla; el botón `Cancelar` (`data-testid="cancel-edit"`) vuelve al listado, que recarga los datos al montarse.
5. **Errores**: 409 → el backend responde "La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede editarse." y ese mensaje tiene prioridad; 404 → "La solicitud solicitada no existe."; catálogo de códigos igual que la creación, incluyendo "Esta sección es exclusiva para clientes." (403) y "No se pudo conectar con el servidor." (red).
6. **Respuestas del listado**: El backend devuelve las solicitudes del cliente más recientes primero (`findByClientIdOrderByCreatedAtDesc`) y el front respeta ese orden. Cada tarjeta muestra el estado con badge (`SolicitudStatusBadge`).

---

## Integración con el Backend

- `GET /api/v1/clients/me/service-requests` → listado (más recientes primero).
- `GET /api/v1/clients/me/service-requests/{id}` → detalle para precargar el formulario.
- `PATCH /api/v1/clients/me/service-requests/{id}` (multipart) con `title`, `description`, `service_location`, `availability`, `trade_code` (opcional) y `photos` (solo si se reemplaza la galería).

### Respuesta de la edición (HTTP 200)

```json
{
  "id": 12,
  "title": "Instalación de termotanque (corregida)",
  "status": "OPEN",
  "photos": [{ "id": "uuid-nuevo", "imageUrl": "/uploads/...", "displayOrder": 0 }],
  "createdAt": "2026-10-23T15:03:11Z",
  "cancelReason": null,
  "cancelledAt": null
}
```

---

## Estados Visuales de la Pantalla

1. **Cargando detalle**: estado de espera del listado mientras se obtiene la solicitud.
2. **Formulario precargado** con galería actual visible.
3. **Validación inline** con los mensajes de la creación (reglas compartidas).
4. **Enviando** acción de bloqueado y anti envíos simultáneos.
5. **Éxito**: aviso "Cambios guardados" dentro de la pantalla; los datos y la galería quedan tal como los devolvió el backend.
6. **Error 409/404 + red**: mensaje diferenciado en el formulario; en errores de carga se muestra la página con entrada "Volver a mis solicitudes" (`data-testid="back-to-requests"`).

---

## Alcance y Delimitación

- **En Alcance**: `EditSolicitudPage`, `MisSolicitudesPage` (listado como entrada y fuente del estado editable), `SolicitudStatusBadge`, reuso de `SolicitudForm` con `initialValues` y `existingPhotos`, hooks `useMisSolicitudes` / `useSolicitudDetail` / `useUpdateSolicitud`, rutas `/solicitudes` y `/solicitudes/:id/editar`.
- **Fuera de Alcance**: creación de solicitudes (US 5), cancelación (US 18), cotizaciones y notificaciones a profesionales.
