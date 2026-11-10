# Research: Notificaciones dentro de la app para Profesional (US-27)

## Technical Context & Decisions

### 1. Detección y Diferenciación de Notificaciones para Profesional vs. Cliente
- **Contexto**: AlToque maneja roles dinámicos (`CLIENT` y `PROFESSIONAL`) y usuarios con rol dual. En US-26 se implementó el panel para cliente con categorías (`Todas`, `Mensajes`, `Cotizaciones`, `Estado de solicitudes`, `Pagos`). En la interfaz de referencia `docs/ui-reference/Us27.png`, el profesional visualiza:
  - Categorías: `Todas`, `Cotizaciones`, `Estado de solicitudes`, `Pagos` (la categoría de `Mensajes` no se muestra como pestaña principal en el diseño US-27 o se integra según contexto).
  - Variantes visuales de tarjetas:
    - **Aviso Urgente**: Fondo rojo claro (`bg-rose-50` o `bg-red-50/70`), icono `AlertTriangle` o badge rojo circular, etiqueta `URGENTE` destacada en fondo rosado/rojo con texto rojo, tiempo transcurrido, y punto indicador rojo lateral.
    - **Cotización Aceptada**: Fondo celeste/azul claro (`bg-blue-50/70`), icono circular `CheckCircle2` azul, monto destacado, tiempo transcurrido, y punto indicador azul.
    - **Pago Liberado**: Fondo blanco neutro, icono `CircleDollarSign` / moneda, texto de solicitud y monto liberado.
- **Decisión**: Extender `AppNotification` con flags o atributos tipados (`isUrgent?: boolean`, `urgencyDistanceKm?: number`, `urgencyReason?: string`, o inferencia a partir de `notification.type === 'URGENT_REQUEST_ALERT' | 'QUOTATION_ACCEPTED' | 'PAYMENT_RELEASED'`). Reutilizar y enriquecer `NotificationCard` y `NotificationCategoryPills` respetando el rol del usuario actual (`useAuth().user.role`), permitiendo configurar las pestañas y variantes según rol.
- **Alternativas consideradas**:
  - Crear un componente completamente separado `ProfessionalNotificationPopover`: Descartado para evitar duplicación innecesaria de lógica de click-outside, posicionamiento y estados de carga. En su lugar, componer la lógica de variantes de estilo e ítems dentro de `NotificationCard` y parametrizar las categorías permitidas por rol o configurar `roleVariant`.

### 2. Sincronización en Tiempo Real y Estado Local
- **Contexto**: El frontend cuenta con SSE (`chatStream.ts`) y `useNotifications.ts` que se alimenta de `GET /api/v1/notifications`, `POST /api/v1/notifications/{id}/read` y `POST /api/v1/notifications/read-all`.
- **Decisión**: Mantener paridad con la arquitectura existente:
  1. `notificationService` ya contiene `list()`, `markRead(id)`, `markAllRead()`.
  2. Extender los mocks en `notificationService.mock.ts` para suministrar fixtures de profesional cuando el usuario activo tiene rol profesional o mediante `INITIAL_PROFESSIONAL_MOCK_NOTIFICATIONS`, reproduciendo con exactitud los datos de `docs/ui-reference/Us27.png`:
     - Urgencia: "Urgencia: persona bloqueada fuera de su casa, a 2 km" (Solicitud: Apertura de puerta, hace 7 min, Estado de solicitudes, No leída).
     - Cotización: "José Carlos S. aceptó tu cotización de $80.000" (Solicitud: Cerradura rota, hace 2 h, Cotizaciones, No leída).
     - Pago: "Se liberó tu pago de $45.000" (Solicitud: Cambio de cerradura, hace 1 d, Pagos, Leída).
- **Alternativas consideradas**:
  - Endpoint separado para profesionales (`/api/v1/professional/notifications`): No contemplado por el backend actual; el endpoint `/api/v1/notifications` responde según el token JWT del usuario autenticado.

### 3. Redirección y Navegación Contextual
- **Contexto**: Al interactuar con una notificación, el profesional debe ser conducido al flujo correcto:
  - Urgencia de zona / solicitud: `/solicitudes` o pantalla de detalle de solicitud urgente.
  - Cotización aceptada: `/mis-cotizaciones` o detalle de cotización.
  - Pago liberado: `/dashboard` o historial correspondiente.
- **Decisión**: Adaptar el manejador `handleClickNotification` en `NotificationBell` para verificar el rol activo y redirigir al profesional a las rutas constantes: `PROFESSIONAL_SOLICITUDES_PATH`, `PROFESSIONAL_QUOTATIONS_PATH` o vista correspondiente.
