# Quickstart & Validation Guide: US 18 - Cancelar Solicitud (Frontend)

**Feature**: `18-cancelar-solicitud`
**Date**: 2026-10-23

## 1. Requisitos Previos

Mismos requisitos de la US 5 (Node, `.env` y backend corriendo) y una cuenta cliente con al menos una solicitud en estado `OPEN` o `IN_QUOTATION`.

## 2. Puesta en Marcha

```bash
npm install
npm run dev
```

Verificar que `npm run test`, `npm run typecheck` y `npm run build` pasan antes de la validación manual.

## 3. Validación E2E de la cancelación

1. Iniciar sesión con la cuenta cliente y entrar a `/solicitudes`.
2. En una solicitud activa, presionar **Cancelar**.
3. Verificar que el diálogo:
   - Muestra el título "Cancelar solicitud" y el aviso de irreversibilidad.
   - Presenta los 5 motivos y el foco en la primera opción.
   - Mantiene "Confirmar cancelación" deshabilitado hasta elegir un motivo.
4. Elegir "El presupuesto fue muy alto" y confirmar:
   - Mientras envía, radios y botones quedan deshabilitados y el botón dice "Cancelando...".
   - Al terminar, el diálogo se cierra y el listado recarga.
   - La tarjeta muestra el badge **Cancelada**, "Cancelada por: El presupuesto fue muy alto" y el alert "Solicitud cancelada".
5. En una solicitud `HIRED`/`COMPLETED`/`CANCELLED`, verificar que el botón Cancelar está deshabilitado y muestra el `title` explicativo.
6. Repetir con Escape y con "Volver": el diálogo se cierra sin llamar al backend y el foco vuelve al botón que lo abrió.

## 4. Validación de errores

| Caso | Cómo forzarlo | Resultado esperado |
|---|---|---|
| 409 estado no cancelable | cambiar el estado a `HIRED` luego de abrir el listado y confirmar la baja | El diálogo sigue abierto y muestra "La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede cancelarse." |
| 404 | forzar un id inexistente desde las herramientas del navegador | "La solicitud solicitada no existe." dentro del diálogo |
| Motivo inválido (400) | enviar un `cancel_reason` fuera del enum | "El motivo de cancelación seleccionado no es válido." |
| Sesión expirada | token vencido | "Sesión no válida. Iniciá sesión nuevamente." |
| Sin backend | apagar la API y confirmar | "No se pudo conectar con el servidor." |

## 5. Cobertura automática

- `src/components/solicitudes/CancelSolicitudDialog.test.tsx` — 5 motivos, confirmación sin selección, motivo enviado, "Volver", error y bloqueo durante el envío.
- `src/hooks/useCancelSolicitud.test.ts` — éxito, 409 y anti-doble-click.
- `src/pages/MisSolicitudesPage.test.tsx` — apertura/confirmación, recarga, badge/motivo, alert de éxito, cancelación con "Volver" y botón deshabilitado en estados no cancelables.
- `src/services/solicitudService.test.ts` — **no** tiene un caso directo de `cancel`; cobertura indirecta (brecha T010).

## 6. Nota sobre efectos colaterales

El backend invoca `QuotationCancellationPort.cancelPendingQuotes` y `PaymentRefundPort.requestRefund` al cancelar. Sus implementaciones actuales (`LoggingQuotationCancellationPort`, `LoggingPaymentRefundPort`) solo registran logs: la baja real de cotizaciones y la devolución de pagos siguen pendientes.
