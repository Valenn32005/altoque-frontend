# Research: Notificaciones dentro de la app para Cliente (US-26)

**Feature**: `26-notificaciones-cliente` | **Date**: 2026-11-09

## Research Objectives
Determinar la arquitectura frontend, modelo de datos, integración con backend/SSE y fidelidad visual para la bandeja de notificaciones de clientes conforme a `docs/ui-reference/Us-26.png` y la Constitución del proyecto AlToque.

---

### Research Item 1: Extensión del modelo y categorización de notificaciones
- **Contexto**: El tipo `AppNotification` actual en `src/types/notification.ts` solo soporta `QUOTATION_RECEIVED`, `QUOTATION_ACCEPTED`, `QUOTATION_REJECTED`, `CHAT_MESSAGE`, `SERVICE_REQUEST_OFFER`. La referencia US-26 introduce categorías visibles por tabs ("Todas", "Mensajes", "Cotizaciones", "Estado de solicitudes", "Pagos") y metadatos adicionales (ej. título de solicitud referenciada, nombre del profesional, monto cotizado, estado de trabajo finalizado y pagos liberados).
- **Decisión**:
  1. Extender `NotificationType` para incluir explícitamente:
     - `QUOTATION_RECEIVED` (Cotizaciones)
     - `CHAT_MESSAGE` (Mensajes)
     - `REQUEST_STATUS_CHANGED` / `SERVICE_REQUEST_COMPLETED` (Estado de solicitudes)
     - `PAYMENT_RELEASED` (Pagos)
     - `SERVICE_REQUEST_OFFER` (Cotizaciones / Solicitudes)
  2. Agregar campos opcionales/compatibles a `AppNotification`:
     - `requestTitle?: string`
     - `professionalName?: string`
     - `amount?: number`
     - `category?: NotificationCategory` donde `NotificationCategory = 'ALL' | 'MESSAGES' | 'QUOTES' | 'REQUEST_STATUS' | 'PAYMENTS'`
  3. Crear una función utilitaria pura de clasificación `getNotificationCategory(notification: AppNotification): NotificationCategory` que mapee el `type` a su categoría de pestaña correspondiente.
- **Alternativas consideradas**:
  - *Filtrar solo por texto en el cliente*: Descartado porque no es robusto ni predecible frente a traducciones o variaciones de título.
  - *Reemplazar completamente el contrato existente*: Descartado porque rompería las notificaciones de chat existentes (US 16) y cotizaciones (US 8, US 23). Mantener compatibilidad retroactiva garantiza estabilidad.

---

### Research Item 2: Fidelidad visual del panel flotante y sincronización de campanas
- **Contexto**: `NotificationBell` actual muestra un dropdown sencillo de 80 rem con bordes grises. La UI de referencia `docs/ui-reference/Us-26.png` requiere:
  1. Un popover elegante con cabecera ("Notificaciones", "Marcar todas como leídas").
  2. Barra de pills/chips con conteo de no leídas (`Todas (2)`, `Mensajes (1)`, `Cotizaciones (1)`, `Estado de solicitudes`, `Pagos`).
  3. Tarjetas de notificación con:
     - Icono temático (Documento verde para cotizaciones, Bocadillo de diálogo verde para chat, Check circular verde para estado/finalización, Tarjeta/Moneda para pagos).
     - Título destacado en negrita.
     - Subtítulo `Solicitud: <nombre>`.
     - Metadatos al pie: `hace X tiempo · Categoría · Leída / No leída`.
     - Fondo con tinte verde sutil (`bg-emerald-50/60`) y punto indicador verde en la derecha para elementos no leídos.
  4. Botón inferior en píldora con contorno: "Ver todas las notificaciones".
  5. Sincronización de badges tanto en la campana de la barra superior (Topbar) como en el icono de notificaciones de la barra lateral (Sidebar de `DashboardLayout`).
- **Decisión**:
  - Refactorizar `NotificationBell.tsx` (o extraer subcomponentes `NotificationPopover`, `NotificationCategoryPills`, `NotificationItem`) reutilizando los tokens de Tailwind y Figma de AlToque.
  - Conectar el badge del Sidebar en `DashboardLayout` al estado de `unreadCount` proporcionado por `useNotifications`.
  - Crear la ruta y página para `/notificaciones` correspondiente a "Ver todas las notificaciones".
- **Alternativas consideradas**:
  - *Mantener solo el dropdown actual*: Descartado por violar el principio VI de la Constitución (Visual Fidelity).

---

### Research Item 3: Modo Demo Interactivo / Simulación de eventos en tiempo real
- **Contexto**: La maqueta `docs/ui-reference/Us-26.png` cuenta en la parte inferior del Dashboard con una sección `Demo (solo prototipo) - simulá eventos y mirá cómo llegan:` que posee botones:
  - "Nueva cotización"
  - "Trabajo finalizado"
  - "Mensaje de chat"
  - "Pago liberado"
  - "Reiniciar"
- **Decisión**:
  - Implementar un componente `NotificationDemoBar` o exponer métodos de simulación en `useNotifications` (o a través del bus `realtimeEvents.ts` existente).
  - Al hacer clic en un botón de demo, se genera un evento en el canal `subscribeChatStream` / `realtimeEvents` o se inyecta en el estado de notificaciones simulando el payload real del backend.
  - "Reiniciar" restaura el listado inicial de prueba del prototipo.
- **Alternativas consideradas**:
  - *Hardcodear los eventos solo en mock de tests*: Descartado porque el usuario solicitó explícitamente seguir el design de `Us-26.png`, donde la barra de demo interactiva es una herramienta de verificación clave dentro de la UI.

---

### Research Item 4: Desacoplamiento y cumplimiento de la Constitución
- **Contexto**: Principio I (Component & Service Separation), Principio II (Strict Type Safety), Principio VI (Visual Fidelity).
- **Decisión**:
  - `src/types/notification.ts`: Contratos y tipos estrictos de DTOs y categorías.
  - `src/services/notificationService.ts`: Llamadas a `/api/v1/notifications`, `/api/v1/notifications/{id}/read`, `/api/v1/notifications/read-all`, y soporte mock en `src/services/notificationService.mock.ts` si `VITE_ENABLE_MOCK_API=true` o modo demo.
  - `src/hooks/useNotifications.ts`: Gestión de estado unificada, filtros reactivos, suscripción a eventos SSE/demo, y marcaje de lectura sin duplicación de lógica.
  - Componentes UI: puramente declarativos.
