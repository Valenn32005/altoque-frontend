# Feature Specification: US 15 — Responder a Disputa Iniciada por un Cliente

**Feature Branch**: `us-15-responder-a-disputa`

**Created**: 2026-11-16

**Status**: Draft

**Input**: User description: "COMO Profesional QUIERO responder a una disputa iniciada por un cliente PARA adjuntar mis evidencias. (Basate en las imagenes de doc/ui-reference/us-15 Para las vistas)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visualización de Notificación de Nueva Disputa y Detalle del Reclamo (Priority: P1)

Como Profesional que prestó un servicio en la plataforma,
quiero recibir y visualizar la notificación de un reclamo iniciado por el cliente con el motivo alegado, las pruebas adjuntas y el tiempo límite para responder (72 horas),
para evaluar el reclamo y acceder oportunamente al formulario de descargo y presentación de evidencias.

**Why this priority**: Es el punto de inicio crítico para el derecho a defensa del profesional. Sin esta vista informativa clara sobre la disputa en curso, el profesional no puede enterarse del reclamo ni conocer el tiempo restante ni iniciar su respuesta.

**Independent Test**: Acceder con perfil de profesional autenticado al Centro de Disputas sobre un reclamo activo (`#REC-XXXX`). Comprobar la visualización del banner de notificación, el motivo expresado por el cliente, las evidencias fotográficas adjuntadas por el cliente, el contador de tiempo regresivo (72 h), la tarjeta informativa del servicio y del pago retenido ("Pendiente de Liberación"), y el botón primario "Responder disputa".

**Acceptance Scenarios**:

1. **Given** un profesional autenticado que tiene un servicio (#SRV-2048) con un reclamo activo (#REC-0087) iniciado por un cliente,  
   **When** ingresa a la vista de detalle de la notificación / disputa en el Centro de Disputas (`US15 · 01 · Desktop · Profesional · Notificación`),  
   **Then** visualiza:
   - El encabezado "Tenés una nueva disputa" y subtítulo explicativo "Revisá el reclamo de tu cliente y compartí tu versión de lo ocurrido".
   - La tarjeta principal con badge "NUEVA NOTIFICACIÓN", título "[Nombre del Cliente] inició un reclamo", fecha y hora de apertura, el texto literal del reclamo del cliente entre comillas, la indicación de que el servicio pasó a "En disputa", y el bloque desplegable/informativo de "Evidencias de la clienta" indicando cuántas fotos adjuntó.
   - La tarjeta lateral "TIEMPO PARA RESPONDER" con cronómetro/contador destacado (ej. "71 : 59 : 12"), aclaración "Máximo: 72 h desde la apertura", fecha/hora de apertura y fecha/hora de vencimiento exacto.
   - La tarjeta lateral "En disputa · #REC-XXXX" con el título del servicio, cliente, motivo del reclamo y estado financiero ("Pago: Pendiente de Liberación · $ [Monto] retenidos hasta resolver").
   - El aviso educativo lateral "La revisión es imparcial: Un mediador evaluará lo enviado por ambas partes. El pago no se acredita ni se reembolsa hasta la resolución".
   - El bloque de advertencia inferior "Respondé dentro de las 72 h: Si no enviás una respuesta antes del vencimiento, se inhabilita el envío y la disputa pasa a revisión automática / administrador".
   - El botón principal de acción "Responder disputa".
2. **Given** el profesional visualiza la notificación de la disputa,  
   **When** hace clic en "Responder disputa",  
   **Then** la plataforma lo redirige a la pantalla de presentación de evidencias preservando el contexto del reclamo y del servicio.

---

### User Story 2 - Carga y Validación de Descargo y Evidencias de Trabajo (Priority: P1)

Como Profesional respondiendo a una disputa,
quiero ingresar mi descargo por escrito, adjuntar fotografías previas/posteriores del trabajo y opcionalmente adjuntar o escribir registros del chat,
para que el mediador cuente con todos los elementos y pruebas técnicas necesarias para evaluar mi caso con ecuanimidad.

**Why this priority**: Es el núcleo funcional donde el profesional ejerce su defensa. Garantiza la recolección estricta de pruebas fotográficas obligatorias (1 a 10 fotos de hasta 5 MB), limita las longitudes de texto para evitar inconsistencias y valida los datos en cliente antes del envío.

**Independent Test**: Navegar al formulario de evidencias (`US15 · 02 · Desktop · Profesional · Evidencias vacías`), probar superar el límite de 500 caracteres en el descargo, cargar un archivo mayor a 5 MB o no admitido y constatar los errores en pantalla (`US15 · 03 · Desktop · Profesional · Corregir evidencias`). Posteriormente, ingresar un descargo válido, cargar de 1 a 10 fotos válidas y opcionalmente texto/archivo de chat para habilitar el botón "Enviar evidencias" (`US15 · 04 · Desktop · Profesional · Evidencias listas`).

**Acceptance Scenarios**:

1. **Given** el profesional se encuentra en la pantalla "Presentar evidencias",  
   **When** visualiza los campos del formulario,  
   **Then** se presentan tres bloques principales:
   - **1. Tu descargo**: Campo de texto libre para explicar lo realizado y responder al motivo del reclamo, con contador de caracteres (hasta 500 caracteres).
   - **2. Fotos previas y posteriores \***: Sección obligatoria para mostrar el trabajo antes y después de la intervención, indicando reglas ("De 1 a 10 fotos · Hasta 5 MB por archivo") y botón "Seleccionar fotos".
   - **3. Registros de chat**: Sección opcional para pegar hasta 1000 caracteres de mensajes relevantes o presionar el botón "Adjuntar texto exportado (.txt)".
   - Acciones de pie: Botón principal "Enviar evidencias" y botón secundario "Cancelar" (que permite retornar a la vista anterior o centro de disputas).
2. **Given** el profesional intenta enviar el formulario sin haber adjuntado al menos una foto obligatoria o habiendo excedido los límites de caracteres/tamaño de archivo,  
   **When** se dispara la validación del formulario en el cliente,  
   **Then** se muestra el banner de error superior: "Revisá tus evidencias: Hay campos que superan el límite y una foto no válida. Tu respuesta todavía no se envió", se marcan en rojo los campos con error:
   - Si el descargo supera 500 caracteres: "El texto ingresado supera el límite permitido. Reducí el descargo a un máximo de 500 caracteres".
   - Si no hay fotos válidas: "0 fotos válidas. Adjuntá al menos una foto".
   - Si una foto excede 5 MB o tiene formato inválido: tarjeta roja de archivo con el mensaje específico (ej. "6,2 MB · El archivo supera los 5 MB").
   - Si el registro de chat supera 1000 caracteres: "El registro ingresado supera el límite permitido. Reducí el registro a un máximo de 1000 caracteres".
   Y el envío queda bloqueado.
3. **Given** el profesional selecciona fotos válidas (.jpg, .jpeg, .png de hasta 5 MB),  
   **When** se agregan a la lista de evidencias,  
   **Then** cada foto se muestra en un bloque individual con su nombre, tamaño y etiqueta clasificatoria o descriptiva (ej. "antes_conexion.jpg · 1,6 MB · Foto previa", "despues_conexion.jpg · 2,1 MB · Foto posterior"), se actualiza el contador (ej. "2 de 10 fotos adjuntas · Podés agregar 8 más") y, si se alcanza el máximo de 10 fotos, se inhabilita el botón de agregar más archivos.
4. **Given** el profesional completó un descargo válido (opcional o de hasta 500 caracteres), adjuntó entre 1 y 10 fotos válidas y completó o dejó vacío el registro de chat dentro de 1000 caracteres,  
   **When** presiona "Enviar evidencias",  
   **Then** el sistema procesa el envío y avanza a la pantalla de confirmación.

---

### User Story 3 - Confirmación de Descargo Enviado y Seguimiento en Mediación (Priority: P2)

Como Profesional que envió satisfactoriamente sus evidencias,
quiero ver una confirmación explícita con el resumen de todo lo presentado y el estado de la disputa en mediación,
para tener la seguridad de que mi descargo fue recibido en tiempo y forma antes del vencimiento.

**Why this priority**: Otorga tranquilidad al profesional, previene duplicación de respuestas y deja constancia documental de las pruebas remitidas antes del cierre del plazo de 72 horas.

**Independent Test**: Enviar exitosamente el formulario de evidencias y verificar la transición a la pantalla "Descargo enviado" (`US15 · 05 · Desktop · Profesional · Descargo enviado`), validando los datos del descargo, las fotos mostradas, el chat incluido, el panel "Enviado a tiempo" y el botón para volver a los trabajos.

**Acceptance Scenarios**:

1. **Given** un profesional que confirma el envío de sus evidencias dentro del plazo de 72 horas,  
   **When** el sistema registra el descargo exitosamente,  
   **Then** se presenta la pantalla "Descargo enviado" mostrando:
   - Encabezado: "Descargo enviado · Tus evidencias ya están disponibles para el mediador".
   - Tarjeta de éxito con check verde: "Recibimos tus evidencias", indicando fecha y hora exacta de envío (ej. "Enviado el 13 nov 2026 · 09:42 h").
   - Resumen del contenido remitido: texto del descargo, lista de fotos adjuntas con sus nombres y tamaños, y extracto del registro de chat incluido (si fue provisto).
   - Tarjeta informativa "En revisión por el mediador: La disputa sigue abierta hasta su resolución. Te avisaremos cuando haya una decisión".
   - Tarjeta lateral de plazo actualizada: "Enviado a tiempo · Máximo: 72 h desde la apertura" con las fechas de apertura y vencimiento original.
   - Tarjeta lateral de servicio y retención: "En disputa · #REC-XXXX · Pago: Pendiente de Liberación · $ [Monto] retenidos hasta resolver".
   - Botón de navegación principal: "Ir a mis trabajos".

---

### User Story 4 - Restricción y Bloqueo por Plazo Vencido (72 horas) (Priority: P2)

Como Profesional que intenta acceder a responder una disputa habiendo transcurrido más de 72 horas desde la apertura del reclamo,
quiero ser informado de que el plazo de respuesta ha expirado y que la disputa pasó a revisión administrativa automática,
para comprender por qué no puedo adjuntar nuevas evidencias y cuál es el procedimiento que sigue la plataforma.

**Why this priority**: Resguarda la integridad temporal del proceso de mediación. Evita demoras indefinidas para el cliente y establece reglas de negocio taxativas ante la falta de respuesta del profesional.

**Independent Test**: Ingresar a responder una disputa cuyo tiempo transcurrido supera las 72 horas desde su creación. Verificar que se presente la pantalla de plazo vencido (`US15 · 06 · Desktop · Profesional · Plazo vencido`), con el contador en "00 : 00 : 00", el botón de envío inhabilitado y la explicación de revisión administrativa.

**Acceptance Scenarios**:

1. **Given** una disputa en la que transcurrieron más de 72 horas desde su apertura sin respuesta del profesional,  
   **When** el profesional accede a la disputa,  
   **Then** visualiza la vista "El plazo de respuesta terminó" (`US15 · 06`):
   - Subtítulo: "La disputa continúa en revisión automática / administrador".
   - Banner de advertencia: "El envío está inhabilitado · No recibimos tu respuesta dentro de las 72 h. Ya no podés presentar evidencias para este reclamo".
   - Bloque informativo: "En revisión automática / administrador · El equipo revisará el reclamo con la información disponible. Te notificaremos la resolución. El pago continúa Pendiente de Liberación".
   - Tarjeta lateral de tiempo con badge de alerta: "PLAZO VENCIDO · 00 : 00 : 00 · Ya pasaron las 72 h desde la apertura".
   - Botón "Enviar evidencias" completamente deshabilitado.
   - Botón de salida "Ir a mis trabajos" habilitado.

---

### Edge Cases

- **Intento de envío en el último segundo**: Si el profesional abre el formulario cuando restan segundos y envía su descargo justo después de expirar las 72 horas, la acción debe ser rechazada de forma amigable informando que el plazo expiró y redirigiendo a la pantalla de plazo vencido.
- **Formato no permitido o archivos corruptos**: Si el profesional arrastra o selecciona archivos ejecutables, PDFs o imágenes dañadas en la sección de fotos, se deben rechazar inmediatamente en el cliente con mensaje explicativo sin afectar los archivos válidos ya seleccionados.
- **Archivos de texto en sección chat**: Si el usuario utiliza "Adjuntar texto exportado (.txt)", el sistema debe leer el contenido del archivo .txt, validar que no supere los 1000 caracteres (o truncar/alertar con mensaje de reducción) y volcarlo en el campo de texto correspondiente.
- **Pérdida de conexión durante la subida**: Si se interrumpe la conexión a internet al subir las evidencias fotográficas, el sistema debe mostrar un mensaje claro de error de red y mantener los textos y archivos seleccionados para reintentar sin perder los datos tipeados.
- **Cancelación del formulario**: Si el profesional presiona "Cancelar", se debe solicitar confirmación o descartar cambios de forma segura regresando a la vista de detalle de la notificación / disputa.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE proveer una vista de notificación y detalle de disputa para el profesional que incluya los datos del reclamo (#REC, #SRV, cliente, motivo del reclamo, descripción textual del cliente y fotos adjuntas por el cliente).
- **FR-002**: El sistema DEBE mostrar un temporizador regresivo de 72 horas calculadas a partir de la fecha y hora de apertura del reclamo, indicando fecha y hora límite exacta.
- **FR-003**: El sistema DEBE indicar claramente en todas las vistas el estado financiero del trabajo ("Pago: Pendiente de Liberación" y monto retenido en ARS hasta la resolución del mediador).
- **FR-004**: El sistema DEBE permitir al profesional redactar un descargo textual con un límite estricto de hasta 500 caracteres y un contador interactivo en tiempo real ("X / 500 caracteres").
- **FR-005**: El sistema DEBE requerir de forma obligatoria la carga de al menos una (1) fotografía de evidencia del trabajo y un máximo de diez (10) fotografías, aceptando únicamente formatos `.jpg`, `.jpeg` y `.png` con un peso máximo de 5 MB por archivo.
- **FR-006**: El sistema DEBE validar en el cliente el tamaño y formato de cada imagen individualmente, mostrando mensajes de error específicos por archivo que no cumpla los requisitos sin descartar los archivos válidos.
- **FR-007**: El sistema DEBE permitir al profesional incorporar registros de conversación relevantes de hasta 1000 caracteres, ya sea mediante tipeo directo o cargando un archivo `.txt` exportado.
- **FR-008**: El sistema DEBE inhabilitar o impedir el envío del formulario si no se cumple con el mínimo de 1 foto válida, si alguna foto supera los 5 MB o formato inválido, o si los campos de texto superan sus límites respectivos.
- **FR-009**: Al completarse exitosamente la carga del descargo y evidencias, el sistema DEBE transicionar a una pantalla de confirmación que presente la fecha y hora de recepción, el resumen de evidencias enviadas, el badge "Enviado a tiempo" y el estado "En revisión por el mediador".
- **FR-010**: Si la disputa cuenta con más de 72 horas desde su apertura sin que el profesional haya remitido su descargo, el sistema DEBE mostrar la vista de plazo vencido con contador en "00 : 00 : 00", inhabilitar el envío de evidencias e indicar que la disputa se encuentra en "revisión automática / administrador".
- **FR-011**: La interfaz DEBE apegarse fielmente a los componentes, layout y sistema visual documentado en las capturas de referencia `docs/ui-reference/US-15`.

### Key Entities *(include if feature involves data)*

- **Disputa / Reclamo**:
  - `id`: Identificador del reclamo (ej. `#REC-0087`).
  - `servicioId`: Identificador del servicio asociado (ej. `#SRV-2048`).
  - `clienteNombre`: Nombre del cliente que inició el reclamo.
  - `fechaApertura`: Fecha y hora de creación de la disputa.
  - `fechaVencimiento`: Fecha y hora de expiración para la respuesta (fechaApertura + 72 horas).
  - `motivo`: Motivo del reclamo presentado por el cliente.
  - `descripcionCliente`: Detalle del problema expresado por el cliente.
  - `fotosCliente`: Lista de URLs o referencias a fotos adjuntadas por el cliente.
  - `montoRetenido`: Importe en ARS en custodia preventiva pendiente de liberación.
  - `estado`: Estado de la disputa (`EN_DISPUTA`, `EN_REVISION_MEDIADOR`, `REVISION_AUTOMATICA_ADMIN`, `RESUELTA`).
- **Respuesta de Profesional / Evidencias**:
  - `reclamoId`: Identificador de la disputa asociada.
  - `profesionalId`: Identificador del profesional que responde.
  - `descargo`: Texto explicativo del profesional (hasta 500 caracteres).
  - `fotosEvidencia`: Lista de archivos fotográficos adjuntos (entre 1 y 10 fotos válidas).
  - `registroChat`: Texto o extracto de chat aportado (hasta 1000 caracteres).
  - `fechaEnvio`: Fecha y hora en la que se registró la respuesta.
  - `enviadoATiempo`: Booleano que certifica que la respuesta ingresó antes de las 72 horas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El profesional puede completar y enviar su descargo con evidencias fotográficas en menos de 3 minutos.
- **SC-002**: El 100% de los intentos de carga con archivos inválidos (peso superior a 5 MB o formatos no permitidos) son interceptados y señalizados en el cliente antes de despachar solicitudes al servidor.
- **SC-003**: El 100% de los profesionales que acceden a una disputa dentro de las 72 horas visualizan con exactitud el tiempo restante y la fecha límite de respuesta.
- **SC-004**: En el 100% de los casos en que hayan expirado las 72 horas, la interfaz bloquea el formulario de evidencias e informa con precisión la derivación a revisión automática o administrativa.
- **SC-005**: La interfaz replica con total fidelidad las 6 pantallas definidas en `docs/ui-reference/US-15` (Notificación, Formulario vacío, Errores/Validaciones, Evidencias listas, Confirmación y Plazo vencido).

## Assumptions

- El usuario que accede a estas vistas se encuentra autenticado con el rol `PROFESSIONAL` y es el titular asignado al servicio bajo disputa.
- El cliente ya inició previamente el reclamo según el flujo documentado en la US-14, estableciendo la fecha y hora de inicio de la ventana de 72 horas.
- La persistencia y subida física de archivos binarios (.jpg, .png) cuenta con los endpoints correspondientes provistos por el backend de AlToque.
- La navegación principal permite al profesional retornar a su lista de trabajos o dashboard en cualquier momento ("Ir a mis trabajos", "Cancelar" o flecha de retorno).
