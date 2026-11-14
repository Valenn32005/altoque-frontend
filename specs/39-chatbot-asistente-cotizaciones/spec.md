# Feature Specification: Chatbot Asistente Contextual de Cotizaciones

**Feature Branch**: `39-chatbot-asistente-cotizaciones`

**Created**: 2026-11-14

**Status**: Draft

**Input**: User description: "US-39 — Chatbot asistente contextual de cotizaciones (Frontend)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consulta y recomendación contextual de cotizaciones (Priority: P1)

Como Cliente con una solicitud de servicio abierta que ha recibido cotizaciones,
quiero abrir el asistente contextual desde la página de detalle de mi solicitud e interactuar en lenguaje natural
para recibir comparaciones claras y recomendaciones sobre qué presupuesto o profesional se adapta mejor a mis necesidades (precio, tiempo, calificación y documentación verificada).

**Why this priority**:
Es la propuesta de valor principal de la funcionalidad. Permite al cliente reducir el tiempo de análisis y tomar decisiones informadas sin tener que comparar manualmente cada propuesta dispersa.

**Independent Test**:
Puede probarse de manera independiente abriendo una solicitud activa que posea cotizaciones, iniciando el asistente interactivo mediante su botón/widget de acceso, enviando un mensaje sobre preferencias (ej. "Recomendame la opción más rápida con documentación al día") y verificando que el asistente retorne una respuesta conversacional junto con tarjetas resumidas interactivas de las cotizaciones recomendadas.

**Acceptance Scenarios**:

1. **Given** un cliente autenticado con rol `CLIENT` visualizando una solicitud de servicio propia en estado abierto con una o más cotizaciones recibidas,
   **When** visualiza la página de detalle de solicitud,
   **Then** se presenta visible y accesible el botón/widget de acceso al Asistente de Cotizaciones.
2. **Given** el widget del asistente abierto,
   **When** el cliente ingresa una consulta en el campo de texto y presiona enviar (o tecla Enter sin Shift),
   **Then** el mensaje del usuario se agrega al hilo de chat de la sesión, el campo de entrada se limpia, se deshabilita temporalmente el botón de envío y se muestra un indicador visual de escritura/carga (typing indicator).
3. **Given** el asistente procesa exitosamente la consulta con cotizaciones sugeridas,
   **When** el backend entrega la respuesta,
   **Then** el indicador de tipeo desaparece, se renderiza la respuesta del asistente en el chat y se muestran tarjetas resumidas de cotización (QuotationCards) conteniendo: nombre del profesional, monto cotizado, días estimados de ejecución, calificación promedio y distintivo de documentación verificada.
4. **Given** una tarjeta de cotización renderizada dentro del mensaje del asistente,
   **When** el cliente hace clic en "Ver detalle de cotización",
   **Then** se redirige o desplaza la vista hacia el detalle o modal correspondiente de dicha cotización en la plataforma.
5. **Given** un hilo de conversación activo en la sesión actual,
   **When** el cliente envía un mensaje subsecuente,
   **Then** el cliente envía el nuevo mensaje junto con todo el historial acumulado en la sesión actual para mantener la coherencia contextual.

---

### User Story 2 - Resiliencia, control de errores y recuperación en el chat (Priority: P2)

Como Cliente interactuando con el asistente de cotizaciones,
quiero recibir retroalimentación visual clara e inmediata ante errores de red, fallas del servicio o respuestas inesperadas,
para entender el estado de mi consulta y poder reintentarla sin perder mi contexto previo ni bloquear la interfaz.

**Why this priority**:
La estabilidad operativa y la comunicación clara de fallas garantizan que los problemas de conectividad o sobrecarga de backend no degraden la experiencia del usuario ni generen frustración o bloqueos en la interfaz.

**Independent Test**:
Puede probarse simulando interrupciones de red, respuestas HTTP 503 (servicio no disponible) o respuestas de error de servidor al enviar un mensaje, comprobando que se muestre una alerta amigable con opción de reintento directo del último mensaje y que el estado de carga se restablezca.

**Acceptance Scenarios**:

1. **Given** una consulta en proceso de envío,
   **When** ocurre un error de red o el servicio responde con error de servidor (ej. HTTP 500, HTTP 503),
   **Then** el indicador de tipeo finaliza y se muestra un mensaje de error claro en la ventana del chat indicando que el asistente no se encuentra disponible temporalmente, ofreciendo un botón para "Reintentar".
2. **Given** la visualización de un mensaje con opción de reintento,
   **When** el cliente presiona el botón "Reintentar",
   **Then** el sistema reenvía la última consulta fallida con su historial previo acumulado, reactivando el indicador de carga y deshabilitando envíos duplicados.
3. **Given** una respuesta exitosa del asistente que no incluye tarjetas de cotizaciones (por ejemplo, respuesta puramente explicativa o informativa),
   **When** el asistente responde,
   **Then** se presenta el texto conversacional fluidamente sin mostrar contenedores de tarjetas vacíos o rotos.

---

### User Story 3 - Restricción de acceso y ciclo de vida de la sesión local (Priority: P3)

Como Plataforma AlToque,
quiero asegurar que el asistente solo esté disponible bajo las condiciones contextuales pertinentes (rol Cliente, solicitud abierta con cotizaciones) y que su ciclo de vida en memoria sea higiénico,
para evitar accesos no autorizados, desbordamiento de estado o confusión entre solicitudes distintas.

**Why this priority**:
Garantiza coherencia de negocio y reglas de seguridad de visualización, asegurando que perfiles de otros roles o solicitudes sin cotizaciones no expongan un asistente sin utilidad.

**Independent Test**:
Puede probarse iniciando sesión como profesional o navegando a solicitudes sin cotizaciones, verificando la ausencia total del botón/widget, y luego comprobando que el historial se mantenga en memoria durante la sesión activa en esa solicitud y se reinicie al cerrar o cambiar de contexto.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado con rol `PROFESSIONAL` o `ADMIN`, o un visitante no autenticado,
   **When** visualiza el detalle de una solicitud de servicio,
   **Then** el botón o widget del asistente no se renderiza en la pantalla.
2. **Given** un usuario autenticado con rol `CLIENT`,
   **When** visualiza una solicitud propia que no tiene cotizaciones recibidas (cero cotizaciones),
   **Then** el botón o widget del asistente no se muestra disponible.
3. **Given** una sesión expirada o token revocado durante el uso del asistente,
   **When** el cliente intenta enviar un mensaje,
   **Then** el sistema intercepta el error de autenticación (401/403) y redirige al flujo de login preservando la seguridad de la cuenta.
4. **Given** un cliente que interactuó con el asistente,
   **When** cierra voluntariamente la ventana del widget y la vuelve a abrir dentro de la misma solicitud, o navega a otra solicitud,
   **Then** el historial de conversación en memoria se reinicia o inicializa en estado limpio, sin mezclar datos de diferentes solicitudes o sesiones.

---

### Edge Cases

- **Bloqueo de doble envío:** ¿Qué sucede si el usuario presiona repetidamente el botón de enviar o la tecla Enter mientras una respuesta está en curso? El botón y el input quedan deshabilitados o bloqueados para envíos subsecuentes hasta recibir la respuesta o error del mensaje actual.
- **Mensajes vacíos o en blanco:** ¿Qué sucede si el usuario intenta enviar solo espacios en blanco? El botón de enviar permanece deshabilitado y el evento de envío es ignorado.
- **Expiración de credenciales durante la conversación:** Si la sesión caduca mientras el widget está abierto, el interceptor global o manejador de sesión captura el error y redirige a la pantalla de inicio de sesión.
- **Cotizaciones sin documentación o con datos faltantes:** Si una cotización recomendada tiene `hasDocumentation: false`, la tarjeta debe reflejar explícitamente la ausencia de documentación verificada de manera neutral sin romper la interfaz.
- **Respuesta sin tarjetas (`quotationCards` vacío o nulo):** El componente del mensaje renderiza solo el texto conversacional sin dejar espacios vacíos ni generar errores de renderizado.
- **Fallo 503 (Servicio Asistente Temporalmente Fuera de Servicio):** Se informa al cliente con un mensaje amigable contextual ("El asistente no está disponible en este momento. Por favor, intenta de nuevo en unos minutos") y se permite reintentar el mensaje.
- **Cierre y reapertura del widget:** Al cerrar la ventana modal/desplegable del chat, el estado local no persiste en almacenamiento persistente (`localStorage`), asegurando privacidad y frescura en cada apertura según el alcance frontend acordado.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar el botón o disparador del Asistente de Cotizaciones únicamente a usuarios autenticados con rol `CLIENT` en la pantalla de detalle de una solicitud que cuente con al menos una cotización recibida.
- **FR-002**: El sistema DEBE abrir una ventana flotante o panel de chat interactivo al accionar el disparador del asistente.
- **FR-003**: El sistema DEBE permitir al cliente ingresar consultas en lenguaje natural mediante un campo de entrada con soporte para envío mediante botón y mediante la tecla Enter (permitiendo salto de línea con Shift+Enter).
- **FR-004**: El sistema DEBE validar en el cliente que el mensaje no esté vacío ni compuesto únicamente por espacios en blanco antes de permitir su despacho.
- **FR-005**: El sistema DEBE deshabilitar el botón de envío y el campo de entrada durante el procesamiento de una respuesta para evitar peticiones duplicadas.
- **FR-006**: El sistema DEBE mostrar un indicador visual de actividad del asistente (typing indicator o estado de procesamiento) mientras espera la respuesta del servidor.
- **FR-007**: El sistema DEBE enviar en cada solicitud HTTP el mensaje actual del cliente junto con el historial de mensajes de la sesión (`conversationHistory`), compuesto por pares `{ role: "user" | "assistant", content: string }`.
- **FR-008**: El sistema DEBE renderizar en la conversación los mensajes enviados por el usuario y las respuestas devueltas por el asistente con formato conversacional diferenciado.
- **FR-009**: El sistema DEBE renderizar tarjetas resumidas de cotización (`QuotationCards`) dentro de los mensajes del asistente cuando la respuesta del backend las incluya.
- **FR-010**: Cada `QuotationCard` DEBE mostrar: nombre del profesional, importe cotizado, tiempo estimado de ejecución en días, puntuación/calificación promedio y badge indicador de si posee documentación verificada.
- **FR-011**: Cada `QuotationCard` DEBE proporcionar un botón o enlace de acción para "Ver detalle de cotización" que permita al cliente navegar a la propuesta completa.
- **FR-012**: El sistema DEBE manejar errores de red o códigos HTTP de error (ej. 500, 503) mostrando una notificación de error en el chat con opción directa de reintentar el último mensaje fallido.
- **FR-013**: El sistema DEBE mantener el historial conversacional estrictamente en estado local en memoria del cliente durante la visualización de la solicitud, sin persistencia en almacenamiento permanente entre sesiones.
- **FR-014**: El sistema DEBE integrarse respetando la arquitectura de capas del proyecto: componente de vista/widget -> hook de estado conversacional -> servicio HTTP dedicado -> cliente de API centralizado con autenticación Bearer JWT.

### Key Entities *(include if feature involves data)*

- **ChatMessage**: Representa una entrada dentro del hilo de la conversación local.
  - Atributos clave: identificador local único, rol (`user` o `assistant`), contenido de texto, lista opcional de tarjetas de cotización asociadas, marca de tiempo y estado del mensaje (`sending`, `delivered`, `error`).
- **QuotationCardItem**: Representa el resumen de una cotización recomendada incluida en la respuesta del asistente.
  - Atributos clave: identificador de cotización (`quotationId`), nombre del profesional (`professionalName`), monto monetario (`amount`), días estimados de trabajo (`estimatedDays`), calificación numérica (`rating`), estado de documentación verificada (`hasDocumentation`).
- **AssistantChatPayload**: Estructura de la petición enviada al backend para el diálogo.
  - Atributos clave: mensaje actual (`message`) e historial acumulado (`conversationHistory` con lista de items `{ role, content }`).
- **AssistantChatResponse**: Estructura de respuesta devuelta por el servicio del backend.
  - Atributos clave: texto de respuesta (`reply`) y colección de cotizaciones recomendadas (`quotationCards`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El cliente puede abrir el asistente y emitir su primera consulta en menos de 5 segundos desde el detalle de la solicitud.
- **SC-002**: El 100% de las respuestas que contengan cotizaciones sugeridas por el asistente presentan tarjetas visuales legibles con montos, tiempos y calificación antes de 500 ms tras recibir la respuesta del backend.
- **SC-003**: 0% de casos de duplicación de mensajes gracias al bloqueo reactivo de controles de envío durante la espera de respuesta.
- **SC-004**: En situaciones de corte de conexión o error de servidor, el 100% de los usuarios recibe feedback explicativo dentro del chat con mecanismo de reintento en un solo clic.
- **SC-005**: 100% de adherencia a las restricciones de rol: ningún usuario con rol no cliente o solicitud sin cotizaciones visualiza el acceso al asistente.

## Assumptions

- La API backend implementa el endpoint `POST /api/v1/clients/me/service-requests/{requestId}/assistant/chat` con el contrato especificado (`message`, `conversationHistory` en el request; `reply`, `quotationCards` en el response).
- Las tarjetas de cotización (`QuotationCards`) en este alcance facilitan la consulta y navegación al detalle de la cotización; la acción de aceptar propuesta continuará ejecutándose a través del flujo existente en la plataforma.
- La sesión de chat es contextual a la solicitud y efímera: no requiere sincronización persistente en base de datos para recuperar conversaciones pasadas tras recargar o abandonar la página.
- El usuario cliente cuenta con sesión activa y token JWT válido; las respuestas 401/403 son interceptadas por los mecanismos centrales existentes en la aplicación.
