# Quickstart: Notificaciones dentro de la app para Cliente (US-26)

**Feature**: `26-notificaciones-cliente` | **Date**: 2026-11-09

## Prerequisites
- Node >= 18 LTS
- Servidor frontend AlToque en ejecución (`npm run dev`) o entorno de pruebas Vitest (`npm run test`).
- Opcional: Backend AlToque en `http://localhost:8080` (en su defecto, el servicio mock/demo permite validar 100% de la UI y los flujos locales).

---

## Escenarios de Validación Rápida

### Escenario 1: Visualización del panel y filtros
1. Iniciar sesión como Cliente y navegar a `/dashboard`.
2. Observar el icono de campana en la barra superior (y en la barra lateral): debe mostrar el badge numérico con la cantidad de notificaciones no leídas (ej. `2`).
3. Hacer clic en la campana de notificaciones.
4. **Verificación**:
   - Se abre el panel flotante de Notificaciones con la cabecera "Notificaciones" y el enlace "Marcar todas como leídas".
   - Se muestran los chips de filtro: `Todas (2)`, `Mensajes (1)`, `Cotizaciones (1)`, `Estado de solicitudes`, `Pagos`.
   - Las notificaciones no leídas tienen fondo verde sutil y el punto verde indicador al extremo derecho.
   - Las notificaciones muestran el icono adecuado, título, contexto de la solicitud (`Solicitud: <nombre>`) y pie relativo (`hace X min · Cotizaciones · No leída`).

### Escenario 2: Filtrado por categorías
1. Dentro del panel flotante de notificaciones, hacer clic en `Cotizaciones`.
2. **Verificación**: Solo se muestran las notificaciones de presupuestos.
3. Hacer clic en `Mensajes`: solo se muestran notificaciones de chat.
4. Hacer clic en `Todas`: se muestran todas las notificaciones nuevamente.

### Escenario 3: Marcar como leída y navegación
1. Hacer clic sobre una notificación no leída (ej. la de cotización o chat).
2. **Verificación**:
   - La notificación pasa visualmente a estado "Leída" (fondo blanco neutro, desaparece el punto verde indicador).
   - El contador del badge se decrementa inmediatamente.
   - La aplicación redirige a la pantalla adecuada (solicitud o chat respectivo).
3. Abrir nuevamente el panel y presionar "Marcar todas como leídas".
4. **Verificación**: Todas las notificaciones pasan a leídas y el badge desaparece o queda en 0.

### Escenario 4: Simulador Demo Interactivo
1. En el Dashboard, descender hasta la sección inferior `Demo (solo prototipo)`.
2. Hacer clic en los botones:
   - "Nueva cotización": agrega una cotización entrante no leída y actualiza el contador.
   - "Trabajo finalizado": agrega una notificación de finalización de servicio.
   - "Mensaje de chat": agrega un mensaje no leído.
   - "Pago liberado": agrega una notificación de pago.
   - "Reiniciar": restablece las notificaciones al conjunto por defecto de la maqueta US-26.

---

## Comandos de Prueba Automatizada
```bash
# Typecheck
npm run typecheck

# Pruebas unitarias y de componentes
npm run test -- src/components/layout/NotificationBell.test.tsx src/hooks/useNotifications.test.ts
```
