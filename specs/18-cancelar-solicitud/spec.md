# Feature Specification: US 18 - Cancelar Solicitud (Frontend)

**Feature Branch**: `feature/us-5-17-18-modulo-solicitudes`  
**Created**: 2026-10-23  
**Status**: Implemented

## User Description & Value Proposition

**Como** Cliente de AlToque  
**Quiero** cancelar una solicitud activa desde "Mis solicitudes" eligiendo uno de los motivos predefinidos y confirmando el aviso de que la acción es irreversible  
**Para** dar de baja el pedido cuando ya no lo necesito, dejando registro del motivo y del momento de la cancelación.

---

## Criterios de Aceptación

1. **Acceso**: En el listado `/solicitudes`, cada tarjeta muestra la acción **Cancelar**. El botón se habilita solo para solicitudes activas (`OPEN`/`IN_QUOTATION`). En `HIRED`/`COMPLETED`/`CANCELLED` queda **deshabilitado**, no abre el diálogo y expone el `title` "No puede cancelarse: la solicitud tiene una cotización aceptada o el trabajo avanzó.".
2. **Diálogo de cancelación** (`CancelSolicitudDialog`): modal `role="dialog"` con `aria-modal="true"` y `aria-labelledby`, título "Cancelar solicitud", aviso "Se dará de baja la solicitud {título} y se avisará a los profesionales con cotización en curso. Esta acción no se puede deshacer." y leyenda "Contanos por qué la cancelás:".
3. **Motivo obligatorio**: radio group excluyente con las 5 opciones predefinidas ("Ya no necesito el servicio", "Encontré un profesional por otro medio", "Demora en recibir cotizaciones", "El presupuesto fue muy alto", "Otro motivo"). Sin motivo elegido el botón "Confirmar cancelación" está deshabilitado y no envía nada.
4. **Cierre accesible**: Escape cierra el diálogo si no hay envío en curso; el foco inicial queda en la primera opción y al desmontar se devuelve al elemento que tenía el foco antes de abrir. El botón "Volver" también cierra sin cancelar.
5. **Envío**: al confirmar, `POST /api/v1/clients/me/service-requests/{id}/cancel` con `{"cancel_reason": "..."}` (JSON), sin doble envío (`useCancelSolicitud` con `isSubmittingRef`). Mientras se envía, el fieldset completo (radios) y los botones quedan deshabilitados; el botón de confirmación muestra "Cancelando...".
6. **Éxito**: el diálogo se cierra, el listado se recarga y la tarjeta muestra el badge **Cancelada**, el `Cancelada por: {motivo}` (`data-testid="cancel-reason-info"`) y el alert "Solicitud cancelada" con el texto "La solicitud quedó en estado Cancelada y los profesionales con cotización cambiante ya fueron avisados.".
7. **Errores**: el diálogo permanece abierto y muestra el error con `role="alert"`. El `message` del backend tiene prioridad; en particular un 409 devuelve "La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede cancelarse." y un 404 el mensaje por defecto "La solicitud solicitada no existe.". El catálogo de códigos es el compartido con US 5/17 (400, 401, 403, 404, 409, red, 5xx).

---

## Integración con el Backend

`POST /api/v1/clients/me/service-requests/{id}/cancel` (application/json) con `Authorization: Bearer <jwt>` y rol `CLIENT`:

```json
{ "cancel_reason": "BUDGET_TOO_HIGH" }
```

### Respuesta de la cancelación (HTTP 200)

El backend devuelve el `ServiceRequestDTO` completo:

```json
{
  "id": 12,
  "title": "Instalación de termotanque",
  "description": "El termotanque pierde agua por la base.",
  "tradeCode": "plomeria",
  "tradeName": "Plomería",
  "serviceLocation": "Av. Siempre Viva 742, Springfield",
  "availability": "Lunes a viernes de 14 a 18 hs",
  "status": "CANCELLED",
  "photos": [{ "id": "uuid", "imageUrl": "/uploads/...", "displayOrder": 0 }],
  "createdAt": "2026-10-23T15:03:11Z",
  "cancelReason": "BUDGET_TOO_HIGH",
  "cancelledAt": "2026-10-23T16:40:02Z"
}
```

### Motivos predefinidos

| Código | Etiqueta |
|---|---|
| `NO_LONGER_NEEDED` | Ya no necesito el servicio |
| `FOUND_OTHER_PROFESSIONAL` | Encontré un profesional por otro medio |
| `DELAYED_QUOTES` | Demora en recibir cotizaciones |
| `BUDGET_TOO_HIGH` | El presupuesto fue muy alto |
| `OTHER` | Otro motivo |

### Errores

- **400**: motivo vacío o inválido. Si se envía vacío, el handler genérico responde `Validation failed` con el detalle `cancel_reason: El motivo de cancelación es obligatorio`; un código fuera del enum devuelve "El motivo de cancelación seleccionado no es válido.".
- **404**: solicitud inexistente o ajena. Mensaje por defecto del front: "La solicitud solicitada no existe.".
- **409**: estado no cancelable. Mensaje del backend: "La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede cancelarse.".
- **Fallo de red / 5xx**: "No se pudo conectar con el servidor." / "Ocurrió un error en el servidor.".

---

## Estados Visuales de la Pantalla

1. **Listado normal**: todas las tarjetas muestran Cancelar; solo las activas lo tienen habilitado.
2. **Modal abierto**: overlay oscuro, primera opción enfocada, aviso de irreversibilidad y radio group sin selección inicial.
3. **Enviando**: radios y botones deshabilitados; confirmación con spinner y texto "Cancelando...".
4. **Error dentro del modal**: `role="alert"` con el mensaje; el modal sigue abierto y conserva el motivo elegido.
5. **Éxito**: modal cerrado, listado recargado, badge Cancelada, motivo visible y alert de confirmación.

---

## Alcance y Delimitación

- **En Alcance**: `CancelSolicitudDialog`, acción Cancelar de `MisSolicitudesPage`, hook `useCancelSolicitud`, `solicitudService.cancel`, constantes `CANCEL_REASON_OPTIONS`, regla `isCancelableStatus` en `solicitudStatus.ts`, campos `cancelReason`/`cancelledAt` en `ServiceRequest` y las suites de prueba correspondientes.
- **Fuera de Alcance**: implementación real de baja de cotizaciones y devolución de pagos en el backend (hoy son puertos con implementaciones de logging), edición y creación de solicitudes (US 17 / US 5), cancelación desde otras pantallas.
