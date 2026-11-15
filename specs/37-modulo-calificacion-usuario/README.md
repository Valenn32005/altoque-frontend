# Módulo de calificación y reseñas — Frontend (US 6, US 7 y US 25)

Espejo del README del backend (`Backend_AlToque/specs/37-modulo-calificacion-usuario/README.md`).
Acá se documenta la capa de presentación: componentes, hooks, service y las
decisiones de UI.

## Componentes del módulo

| Pieza | Archivo | Rol |
| --- | --- | --- |
| Tipos y errores | `src/types/rating.ts` | Contratos DTO, `RatingApiError`, mapeo de errores del backend |
| Service | `src/services/ratingService.ts` + `.mock.ts` | Endpoints US 6/7/25 con toggle `VITE_ENABLE_MOCK_API` |
| Hook de envío | `src/hooks/useSubmitRating.ts` | Anti-doble-envío + estado idle/submitting/success/error |
| Hook de reputación | `src/hooks/useClientCommunityReviews.ts` | Feed US 25 por `clientId` |
| Input de estrellas | `src/components/ratings/StarRatingInput.tsx` | Radios nativos 1–5, accesible por teclado |
| Modal | `src/components/ratings/RatingModal.tsx` | Estrellas + reseña ≤500 con contador, aviso de visibilidad |
| Tarjeta del trabajo | `src/components/ratings/RatingJobCard.tsx` | Título, ID, oficio y fecha de finalización del trabajo que se califica |
| Gate global | `src/components/ratings/PendingReviewGate.tsx` | Abre el modal de pendientes en cualquier pantalla para Cliente y Profesional |
| Supresión de sesión | `src/components/ratings/ratingPromptSuppression.ts` | Evita modales duplicados y recuerda omisiones hasta la próxima apertura |
| Prompt profesional | `src/components/ratings/ProfessionalReviewPrompt.tsx` | Abre la calificación del cliente justo después de validar el código |
| Bloque de reputación | `src/components/ratings/ClientReputationBlock.tsx` | Promedio, distribución y comentarios de colegas (US 25) |

## Integraciones

- **US 6** — `MisSolicitudesPage`: botón "Calificar profesional" habilitado
  solo con la solicitud en `COMPLETED` o `CLOSED`. Al abrir el modal se
  consulta el estado (`GET .../review`) para detectar duplicados y conocer el
  nombre del profesional. Éxito → toast global vía el bus
  `emitRealtimeToast`.
- **US 7** — al confirmar el código de finalización desde "Trabajos activos"
  (`ActiveJobsSection`), `ProfessionalReviewPrompt` abre automáticamente el
  modal "Calificar cliente" para ese trabajo, sin navegar. En "Mis
  cotizaciones", `ProfessionalClientRatingActions` mantiene los botones
  manuales y la apertura automática para pendientes que queden al volver a la
  app. Reseña pública en el perfil del cliente.
- **US 25** — misma página: botón "Calificar para colegas" (mismas
  habilitaciones), con modal que avisa que el comentario **solo lo ven otros
  profesionales**. Además, `QuotationFormDialog` muestra el bloque de
  reputación del cliente (promedio combinado + comentarios de colegas) antes
  de enviar la cotización.

## Decisiones de UI

- **Toast por el bus existente**: se reutiliza `emitRealtimeToast`
  (`src/services/realtimeEvents.ts`) en lugar de sumar una librería de
  notificaciones. `conversationId: null` hace que el toast solo se descarte al
  hacer clic.
- **Estrellas accesibles**: `fieldset` + radios nativos; navegación por
  flechas y anuncio por lector de pantalla sin JavaScript extra.
- **"Cerrado"**: igual que en el backend, se consideran `COMPLETED` (visita
  confirmada, US 11/12) y `CLOSED` (post-liquidación de pago).
- **Validación local espeja al backend**: las estrellas son obligatorias (1 a 5)
  y la reseña opcional (máx. 500, contador `x/500`). El modal no permite publicar
  sin estrellas ("La calificación por estrellas es obligatoria.") y el botón
  "Publicar" queda deshabilitado hasta elegir 1 a 5.
- **Modal obligatorio**: en el flujo de pendientes el modal es no
  cerrable (`dismissible={false}`), centrado con overlay difuminado
  (`backdrop-blur-sm`), foco atrapado y sin ESC/cancelar; el envío exige estrellas.
- **Apertura automática global para ambos roles**: `PendingReviewGate`
  (`src/components/ratings/PendingReviewGate.tsx`) se monta una sola vez en
  `AppLayout`, fuera de las rutas. Consulta `GET /api/v1/reviews/pending` al
  iniciar sesión/abrir la app y escucha los eventos SSE `pending-review` /
  `rating-submitted` para abrir/cerrar el modal en cualquier pantalla. El
  Cliente califica al profesional con modal obligatorio; el Profesional califica
  al cliente con opción "Omitir por ahora". Si omite, la pendiente vuelve a
  aparecer en la próxima apertura/inicio de sesión.
- **Sin duplicados entre modal inmediato y gate**: al validar el código,
  `ProfessionalReviewPrompt` suprime su `serviceRequestId` y pausa la cola
  global mientras está montado. `ratingPromptSuppression.ts` mantiene ese
  estado de sesión y permite mostrar el siguiente pendiente al cerrar o enviar.
  La apertura automática duplicada de `ProfessionalClientRatingActions` se
  retiró; "Mis cotizaciones" conserva sus botones manuales.
- **Cola y anti-duplicados**: el gate muestra una pendiente por vez en orden
  cronológico y deduplica por `serviceRequestId + role`; un `Set` de IDs
  calificados evita reabrirlo si el evento SSE y el chequeo inicial llegan
  juntos. Al publicar se quita de la cola y se avisa por el bus local
  (`emitRatingSubmitted`) para sincronizar otras vistas aunque el SSE esté caído.
- **Modal obligatorio**: el gate global no se puede cerrar sin calificar (sin
  "Ahora no", sin ESC y sin click afuera). Las estrellas siguen siendo
  obligatorias y la reseña opcional. Si el backend responde `DUPLICATE` porque
  otra sesión ya calificó, el gate descarta esa pendiente y avanza a la
  siguiente en lugar de quedar bloqueado en un error irresoluble.
- **Sin polling**: `usePendingReviews` reconsulta al recuperar foco/visibilidad
  de la pestaña y al reconectar el stream SSE (`connected` con
  `reconnected: true`). Se eligió SSE + resync por evento porque el proyecto ya
  tiene esa infraestructura (chat/notificaciones) y evita tráfico periódico.
- **Errores**: `toRatingUiError` traduce 400/403/404/409/5xx a mensajes en
  es-AR; los 409 por duplicado ("Ya calificaste...", "Ya dejaste tu
  comentario...") se distinguen del 409 por servicio no cerrado.
- **Referencia del trabajo**: ambos roles ven, debajo del texto "Vas a
  calificar a…", una tarjeta con el título (obligatorio), el ID visible
  (`#solicitud`), el oficio y la fecha de finalización en formato es-AR. Los
  campos opcionales ausentes se omiten sin filas vacías ni `undefined`/`null`;
  los títulos largos se truncan a dos líneas manteniendo el texto completo en
  el DOM. El acento usa verde para Cliente y azul para Profesional.
- **Origen de los datos**: `PendingReviewDTO` y el evento SSE `pending-review`
  incluyen `tradeName` y la fecha de cierre; `ServiceCompletionResponseDTO`
  devuelve `tradeName`/`completedAt` para la apertura inmediata del Profesional;
  `ServiceRequestSummaryDTO` los expone en "Mis cotizaciones". El modal no
  depende de la pantalla: cada apertura recibe su propio trabajo.
- **Invisibilidad de la US 25**: el comentario de comunidad solo se publica
  por el endpoint `/community` y solo se consume desde
  `ClientReputationBlock` (vistas de profesional). Ninguna vista del cliente
  importa esos componentes.

## Verificación

`npm run lint` → `npm run typecheck` → `npm run test` después de cada cambio.
