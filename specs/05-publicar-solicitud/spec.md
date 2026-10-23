# Feature Specification: US 5 - Crear Solicitud de Servicio (Frontend)

**Feature Branch**: `feature/us-5-17-18-modulo-solicitudes`  
**Created**: 2026-10-23  
**Status**: Implemented

## User Description & Value Proposition

**Como** Cliente de AlToque  
**Quiero** completar una pantalla de "Nueva solicitud" con título, descripción del problema, oficio, ubicación, disponibilidad horaria y fotos adjuntas opcionales  
**Para** publicar el servicio que necesito y dejarlo registrado en estado Abierta.

---

## Criterios de Aceptación

1. **Acceso**: La pantalla es accesible solo para clientes autenticados desde la ruta `/solicitudes/nueva` (rutas hijas de `ProtectedRoute`), con CTAs de entrada en el Dashboard cliente (`data-testid="new-solicitud-cta"` y en Mis solicitudes).
2. **Formulario**: Campos título (obligatorio, máx. 200), descripción del problema (obligatoria, máx. 500), oficio opcional del catálogo (`useTradesCatalog`), ubicación del servicio (obligatoria, máx. 255) y disponibilidad horaria (obligatoria, máx. 255).
3. **Fotos adjuntas**: Selector de imágenes opcional con preview; si se adjuntan, entre 1 y 5 archivos .jpg/.jpeg/.png con un peso total de hasta 30 MB. Mensajes de validación inmediatos en español rioplatense: "Podés adjuntar hasta 5 fotos por solicitud.", "Formato no válido. Solo se admiten JPG, JPEG o PNG.", "El peso total de las fotos supera los 30 MB."
4. **Validaciones de texto**: "X es obligatorio/a." cuando falta un campo y "X no puede superar los N caracteres." cuando se excede el límite (mensajes espejan `ServiceRequestRules` del backend vía `solicitudValidation.ts`).
5. **Publicación**: Al enviar, `POST /api/v1/clients/me/service-requests` (multipart). Sin doble envío (`isSubmittingRef`). Con éxito se muestra la pantalla de confirmación "¡Solicitud publicada!" con accesos a "Ver mis solicitudes" e "Ir al inicio"; el texto confirma que la solicitud quedó registrada en estado Abierta.
6. **Errores diferenciados**: 400/"Error en la solicitud. Revisá los datos del formulario.", 401/"Sesión no válida. Iniciá sesión nuevamente.", 403/"Esta sección es exclusiva para clientes.", 413/"El peso total de las fotos supera el máximo permitido.", 415/"Formato no válido. Solo JPG, JPEG o PNG.", fallo de red/"No se pudo conectar con el servidor.", 5xx/"Ocurrió un error en el servidor." (los mensajes del backend, cuando existen, tienen prioridad).

---

## Integración con el Backend

`POST /api/v1/clients/me/service-requests` (multipart/form-data) con `Authorization: Bearer <jwt>`:

```
title, description, service_location, availability, trade_code (opcional), photos[] (opcional)
```

### Respuesta Exitosa (HTTP 201)

```json
{
  "id": 12,
  "title": "Instalación de termotanque",
  "description": "El termotanque pierde agua por la base.",
  "tradeCode": "plomeria",
  "tradeName": "Plomería",
  "serviceLocation": "Av. Siempre Viva 742, Springfield",
  "availability": "Lunes a viernes de 14 a 18 hs",
  "status": "OPEN",
  "photos": [{ "id": "uuid", "imageUrl": "http://localhost:8080/media/...", "displayOrder": 0 }],
  "createdAt": "2026-10-23T15:03:11Z",
  "cancelReason": null,
  "cancelledAt": null
}
```

### Respuestas de Error

Formato homogéneo del backend; se reduce con prioridad al campo `message` cuando existe (`getResponseMessage`), espejo de códigos: 400 → `VALIDATION_ERROR`, 401 → `UNAUTHORIZED`, 403 → `FORBIDDEN`, 404 → `NOT_FOUND`, 409 → `CONFLICT`, 413 → `FILE_TOO_LARGE`, 415 → `INVALID_FORMAT`, red → `NETWORK_ERROR`, 5xx → `SERVER_ERROR`.

---

## Estados Visuales de la Pantalla

1. **Formulario vacío interactivo**: campos con labels, catálogo de oficios cargado desde `GET /api/v1/trades`.
2. **Validación inline**: mensajes bajo cada campo al validar el envío, sin perder lo cargado.
3. **Enviando**: botón deshabilitado con bloqueo anti-doble-envío (hook `useCreateSolicitud` con `isSubmittingRef`).
4. **Éxito**: pantalla de confirmación con título "¡Solicitud publicada!" y accesos (`data-testid="see-my-requests"`, `data-testid="back-to-dashboard"`).
5. **Error**: `Alert` con el mensaje correspondiente; el ingreso del usuario se conserva.

---

## Alcance y Delimitación

- **En Alcance**: `NewSolicitudPage`, componente `SolicitudForm` (compartido con la edición de US 17), servicio `solicitudService.create`, hook `useCreateSolicitud`, utilidades `solicitudValidation`, ruta SPA `/solicitudes/nueva` bajo `DashboardLayout` y pruebas con Vitest + React Testing Library.
- **Fuera de Alcance**: listado/detalle/edición/cancelación de solicitudes (US 17 y 18), cotizaciones, notificaciones y pagos.
