# Spec: US 11 — Marcar trabajo como finalizado (Frontend)

- **Nro:** 11
- **Título:** Marcar trabajo como finalizado
- **Prioridad:** Alta (MVP)
- **Como** Profesional asignado **quiero** finalizar un trabajo desde mi panel ingresando el código que me dio el cliente **para** marcarlo como realizado y dejar de verlo pendiente.

## 1. Contexto

- El panel del profesional muestra sus trabajos activos en `ActiveJobsSection`.
- Un trabajo activo es una cotización `ACCEPTED` cuya solicitud está en `HIRED`.
- El backend expone `POST /api/v1/professionals/me/service-requests/{id}/complete`.
- El profesional no conoce el código de antemano: lo recibe del cliente al terminar el servicio.

## 2. User Story y criterios de aceptación

### User Story 1 — Finalizar un trabajo pendiente (P1)

Como Profesional asignado, quiero abrir una acción “Marcar como finalizado” sobre un trabajo pendiente, ingresar el código de confirmación del cliente y recibir confirmación visual, para cerrar el trabajo sin ambigüedad.

**Independent Test**: Con sesión de profesional y un trabajo `HIRED` en el panel, abrir el diálogo, ingresar `123456` y verificar que el trabajo desaparece de activos y se muestra el aviso de éxito.

**Acceptance Scenarios**:

1. **Given** un trabajo `HIRED` en el panel, **When** el profesional hace clic en “Marcar como finalizado”, **Then** se abre un diálogo accesible con el nombre del trabajo y un campo de código.
2. **Given** el diálogo abierto, **When** ingresa un código de 6 dígitos correcto y confirma, **Then** se envía la petición, el trabajo desaparece de la lista y se muestra “El trabajo … quedó marcado como realizado.”.
3. **Given** el diálogo abierto, **When** ingresa un código incorrecto, **Then** se muestra el mensaje del backend y el diálogo permanece abierto para reintentar.
4. **Given** el diálogo abierto, **When** ingresa un valor vacío o con formato inválido, **Then** se muestra un error de campo y no se envía la petición.
5. **Given** un envío en curso, **When** el profesional vuelve a hacer clic o presiona Enter, **Then** no se dispara una segunda petición.
6. **Given** un trabajo que ya no está `HIRED`, **Then** no se ofrece la acción de finalizar.

### Edge Cases

- Código con espacios alrededor → se normaliza con `trim` antes de validar/enviar.
- Código con letras, menos de 6 dígitos o más de 6 → error local, sin llamada HTTP.
- Error `400` → mensaje de código incorrecto o formato inválido.
- Error `409` → mensaje de trabajo ya no finalizable o en disputa.
- Error `401/403/404/red` → mensajes existentes del servicio, sin perder el diálogo.
- Cierre con `Escape` o “Cancelar” → no se envía nada y se restaura el foco.
- Doble finalización concurrente → el backend responde `409`; la UI muestra el error.

## 3. Requisitos funcionales

- `FR-001`: El servicio `professionalSolicitudService.complete(id, code)` llama al endpoint y valida la respuesta con un type guard.
- `FR-002`: El servicio valida `id` positivo y código `^\d{6}$` antes de la llamada.
- `FR-003`: Los errores `400` y `409` se mapean a `INVALID_CONFIRMATION_CODE` y `SERVICE_NOT_COMPLETABLE` con mensajes claros.
- `FR-004`: El hook `useCompleteServiceRequest` expone `status` (`idle/submitting/success/error`), `error`, `completion`, `complete` y `reset`, con anti-doble-envío.
- `FR-005`: `CompleteServiceDialog` valida el campo, muestra errores (`role="alert"`), deshabilita el envío mientras procesa y es accesible (`role="dialog"`, `aria-modal`, foco inicial, `Escape`).
- `FR-006`: `ActiveJobsSection` solo muestra la acción para cotizaciones `ACCEPTED` con solicitud `HIRED` y oculta el trabajo finalizado en el acto.
- `FR-007`: Al finalizar se muestra un aviso de éxito descartable y se refresca la lista.
- `FR-008`: El mock acepta `123456` y replica los errores de formato/código para desarrollo sin backend.

## 4. Contrato consumido

```http
POST /api/v1/professionals/me/service-requests/{id}/complete
Content-Type: application/json

{ "confirmationCode": "123456" }
```

Respuesta `200`:

```json
{ "serviceRequestId": 5001, "status": "COMPLETED" }
```

## 5. Fuera de alcance

- Generar o mostrar el código del lado del cliente (US complementaria).
- Historial de trabajos finalizados, calificaciones o pagos.
- Estado “En disputa” (US 15); solo se muestra el mensaje de error del backend.
- Reintentos automáticos o expiración del código.
