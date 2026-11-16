# Quickstart: US 14 — Iniciar Reclamo o Disputa sobre un Trabajo

## Objetivo de Validación
Verificar de principio a fin el flujo de reclamos iniciado por el cliente de acuerdo con las especificaciones y prototipos de `docs/ui-reference/US14_01.png` a `US14_08.png`.

## Requisitos Previos
1. Node 18+ o entorno local con dependencias instaladas (`npm install`).
2. Modo Mock activo (`VITE_ENABLE_MOCK_API=true`) o Backend AlToque en ejecución en `http://localhost:8080`.

## Pasos de Verificación

### 1. Verificación del Botón y Plazos en Detalle del Servicio
- **Escenario 1 (Servicio Realizado con Plazo Vigente - `US14_01.png`)**:
  - Navegar a `/solicitudes/:id` donde el servicio esté marcado como realizado hace menos de 48h.
  - Verificar la tarjeta verde con el aviso: *"Todavía podés iniciar un reclamo. Te quedan X h Y min."*
  - Verificar la tarjeta *"Tu pago está protegido: Si iniciás un reclamo, el pago queda Pendiente de Liberación..."*
  - Comprobar que el botón *"Iniciar reclamo"* está habilitado y redirige a la pantalla de reclamo.
- **Escenario 2 (Plazo Vencido > 48h - `US14_06.png`)**:
  - Navegar a un servicio realizado con más de 48h.
  - Verificar el mensaje *"El plazo para reclamar terminó"*.
  - Comprobar que el botón *"Iniciar reclamo"* está deshabilitado.
- **Escenario 3 (Servicio Pendiente - `US14_07.png`)**:
  - Navegar a un servicio pendiente.
  - Comprobar la tarjeta *"¿Necesitás ayuda con este servicio? Podés solicitar la revisión de un mediador mientras el servicio esté Pendiente."* y el botón activo *"Iniciar reclamo"*.

### 2. Formulario de Reclamo y Evidencia Fotográfica (`US14_02.png` a `US14_04.png`)
- Acceder a `/solicitudes/:id/reclamo`.
- **Validación de errores (`US14_03.png`)**:
  - Hacer clic en *"Continuar"* sin motivo y sin fotos.
  - Verificar alerta superior *"No pudimos iniciar el reclamo: Elegí un motivo y adjuntá al menos una foto válida para continuar"*.
  - Intentar subir un archivo inválido (ej. archivo `.mp4` o `.pdf`) o superior a 5 MB.
  - Verificar que el archivo rechazado se muestre con fondo rojo y el mensaje de error correspondiente.
- **Carga válida (`US14_04.png`)**:
  - Seleccionar un motivo (ej. *"El problema continúa"*).
  - Adjuntar entre 1 y 10 imágenes válidas (.jpg o .png < 5 MB).
  - Verificar el contador de fotos (ej. *"2 de 10 fotos adjuntas · Podés agregar 8 más"*).
  - Presionar *"Iniciar reclamo"*.

### 3. Pantalla de Confirmación y Estado en Disputa (`US14_05.png`, `US14_08.png`)
- Verificar la pantalla de confirmación:
  - Título: *"Tu reclamo está en marcha"*.
  - Identificador: `Reclamo #REC-XXXX · Servicio #SRV-XXXX`.
  - Motivo y cantidad de fotos de evidencia.
  - Bloque *"Pendiente de Liberación: $ [Monto] retenidos"*.
  - Pasos explicativos en *"Qué sigue"*.
- Regresar al detalle del servicio (`US14_08.png`):
  - Comprobar que el estado es *"En disputa"*.
  - Comprobar el botón *"Ver reclamo"* y la retención del pago.

## Comandos de Ejecución y Pruebas
```bash
# Ejecutar verificación de tipos
npm run typecheck

# Ejecutar tests unitarios y de componentes
npm run test -- src/pages/ClientInitiateClaimPage.test.tsx
npm run test -- src/services/disputeService.test.ts

# Ejecutar linter
npm run lint
```
