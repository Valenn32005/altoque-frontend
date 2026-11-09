# Quickstart: Validación de Notificaciones de Profesional (US-27)

## Objetivo
Verificar visual y funcionalmente el panel de notificaciones para el rol Profesional según la referencia `docs/ui-reference/Us27.png`.

## Prerrequisitos
- Dependencias instaladas (`npm install`).
- Servidor de desarrollo levantado (`npm run dev`) o ejecución de pruebas automáticas (`npm run test`).

## Pasos de Validación

### 1. Pruebas Unitarias y de Componentes
Ejecutar Vitest para verificar el renderizado y comportamiento:
```bash
npm run test src/hooks/useNotifications.test.ts src/components/layout/NotificationBell.test.tsx
```

### 2. Validación Visual en el Navegador
1. Iniciar sesión como Profesional en `http://localhost:4173/` (o activar la sesión mock de profesional).
2. Observar el Header: la campana muestra un badge rojo con "2".
3. Hacer clic en la campana:
   - Se abre el panel flotante de "Notificaciones".
   - Pestañas disponibles: **Todas** (2), **Cotizaciones** (1), **Estado de solicitudes** (1), **Pagos** (sin badge).
   - Primera notificación (Urgente):
     - Fondo rosado/rojo claro.
     - Icono de alerta rojo (`!`).
     - Etiqueta `URGENTE`.
     - Título: "Urgencia: persona bloqueada fuera de su casa, a 2 km".
     - Subtexto: "Solicitud: Apertura de puerta".
     - "hace 7 min · Estado de solicitudes · No leída".
     - Punto indicador rojo en la derecha.
   - Segunda notificación (Cotización aceptada):
     - Fondo azul claro.
     - Icono de check azul.
     - Título: "José Carlos S. aceptó tu cotización de $80.000".
     - Subtexto: "Solicitud: Cerradura rota".
     - "hace 2 h · Cotizaciones · No leída".
     - Punto indicador azul en la derecha.
   - Tercera notificación (Pago):
     - Fondo blanco.
     - Icono de dólar/moneda `$`.
     - Título: "Se liberó tu pago de $45.000".
     - Subtexto: "Solicitud: Cambio de cerradura".
     - "hace 1 d · Pagos · Leída".
4. Hacer clic en los filtros:
   - "Cotizaciones": muestra solo la de José Carlos S.
   - "Estado de solicitudes": muestra la urgencia.
   - "Pagos": muestra la liberación de pago.
5. Hacer clic en "Marcar todas como leídas":
   - Desaparecen los badges numéricos de la campana y de las pestañas.
   - Desaparecen los puntos indicadores de novedades.
6. Hacer clic en una notificación:
   - Se cierra el desplegable y navega al recurso correspondiente.
