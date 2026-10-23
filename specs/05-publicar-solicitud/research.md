# Research & Technical Decisions: US 5 - Crear Solicitud de Servicio (Frontend)

**Feature**: `05-publicar-solicitud`
**Date**: 2026-10-23

## 1. Envío multipart en una sola llamada

### Decision
El servicio construye un único `FormData` (campos de texto + archivos bajo la misma clave `photos`) y hace `POST` con timeout de subida de **120 s**, superior al resto de llamadas del módulo.

### Rationale
- La publicación con fotos adjuntas viaja en un solo multipart: replicar el mismo contrato del backend mantiene la paridad de errores y códigos.
- Las fotos pueden pesar hasta 30 MB en conjunto; el timeout extendido evita cortes por conexiones lentas.

### Alternatives considered
- **Petición JSON + endpoint posterior para fotos**: descartada; el backend de US 5 no contempla un flujo de dos pasos.

---

## 2. Validaciones espejo del backend

### Decision
Las validaciones del lado cliente (200/500/255/255, 1–5 fotos, extensión y MIME, 30 MB) quedan en `src/utils/solicitudValidation.ts`, espejando `ServiceRequestRules` del backend, e incluyendo un chequeo adicional de archivo vacío (`EMPTY_FILE`).

### Rationale
- Feedback inmediato sin ir y volver con el servidor, con mensajes de error en el tono rioplatense del resto de la app.
- El `code` de cada resultado queda tipado para uso en el resto del módulo (edición y cancelación).

### Alternatives considered
- **Validar solo el backend**: descartada por experiencia de usuario; los errores de campos llegarían solo al enviar.

---

## 3. Reutilización del catálogo de oficios y del layout

### Decision
- El catálogo de oficios se consume con el hook existente `useTradesCatalog` (`GET /api/v1/trades`), el mismo que usa el registro de profesional.
- La página se renderiza bajo el `DashboardLayout` existente en `/solicitudes/nueva`, una ruta protegida (`ProtectedRoute`), sin layout nuevo.

### Rationale
- Paridad visual y de navegación con el módulo de dashboard y registro.

---

## 4. Gestión de estado del formulario

### Decision
El formulario usa `useState` local en `SolicitudForm` (sin librería de formularios) y el hook `useCreateSolicitud` administra el estado del envío (form → success / error), con bloqueo de doble envío por `isSubmittingRef`.

### Rationale
- Cinco campos + fotos no justifican introducir una dependencia de formularios.
- El ref del hook evita submits simultáneos: un doble clic no genera dos solicitudes idénticas.
