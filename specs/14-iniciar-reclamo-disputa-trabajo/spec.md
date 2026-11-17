# Feature Specification: US 14 — Iniciar Reclamo o Disputa sobre un Trabajo

**Feature Branch**: `US-014-Iniciar-reclamos-o-disputas`

**Created**: 2026-11-16

**Status**: Draft

**Input**: User description: "COMO Cliente QUIERO iniciar un reclamo/disputa sobre un trabajo PARA solicitar la revisión de un mediador de la plataforma. (Basate en las imagenes que estan en docs/ui-reference para hacer los templates)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Acceso al Inicio de Reclamo desde el Detalle del Servicio (Priority: P1)

Como Cliente que contrató un servicio que ha sido marcado como "Realizado" o que se encuentra "Pendiente",
quiero visualizar en el detalle del servicio la opción clara de "Iniciar reclamo" junto con la información de los plazos vigentes y la protección de mis fondos,
para poder activar el proceso de mediación cuando exista una disconformidad o problema con el trabajo del profesional.

**Why this priority**: Es la puerta de entrada indispensable del cliente hacia la resolución de conflictos. Permite que el cliente conozca si está dentro de la ventana de reclamo (48 horas tras la finalización) o durante el estado pendiente, y le brinda la tranquilidad de que su dinero se mantiene protegido.

**Independent Test**: Se puede probar accediendo con una cuenta de cliente al detalle de un servicio en estado "Realizado" con plazo vigente o en estado "Pendiente". El cliente verifica la presencia del banner de plazo restante ("Todavía podés iniciar un reclamo"), el bloque informativo de protección de pago ("Tu pago está protegido: Si iniciás un reclamo, el pago queda Pendiente de Liberación..."), y el botón interactivo "Iniciar reclamo" que redirige al formulario de disputa.

**Acceptance Scenarios**:

1. **Given** un cliente autenticado en el detalle de un servicio (#SRV) marcado como "Realizado" dentro de las 48 horas posteriores al marcado,  
   **When** visualiza la pantalla de detalle del servicio,  
   **Then** observa la tarjeta informativa "Todavía podés iniciar un reclamo" con el tiempo exacto restante (ej. "Te quedan 24 h 49 min. Podés reclamar hasta el [fecha] a las [hora]"), el bloque lateral "Tu pago está protegido" explicando la retención preventiva, y el botón de acción principal "Iniciar reclamo" habilitado.
2. **Given** un cliente en el detalle de un servicio en estado "Pendiente" (servicio en curso o programado),  
   **When** visualiza la pantalla de detalle del servicio,  
   **Then** observa la sección informativa "¿Necesitás ayuda con este servicio? Podés solicitar la revisión de un mediador mientras el servicio esté Pendiente" y el botón habilitado "Iniciar reclamo".
3. **Given** el cliente hace clic en el botón "Iniciar reclamo" desde el detalle del servicio,  
   **When** se procesa la acción,  
   **Then** es dirigido a la vista/formulario "Iniciar un reclamo" asociada al servicio en cuestión, preservando el contexto y datos del trabajo.

---

### User Story 2 - Completar y Validar el Formulario de Reclamo con Evidencia Fotográfica (Priority: P1)

Como Cliente que decidió iniciar una disputa,
quiero seleccionar el motivo específico del problema y adjuntar fotografías de evidencia válidas en un formulario claro y guiado,
para fundamentar sólidamente mi solicitud ante el mediador de la plataforma.

**Why this priority**: Constituye el núcleo de la disputa. Para que un mediador pueda intervenir de forma justa y efectiva, se requiere tipificar el problema y contar obligatoriamente con evidencia gráfica verídica, con feedback inmediato ante errores de formato o peso.

**Independent Test**: Se puede probar navegando al formulario de reclamo, seleccionando opciones de motivo ("El problema continúa", "El trabajo quedó incompleto", "Daños durante el servicio", "Otro motivo"), intentando adjuntar archivos no permitidos o pesados para comprobar las advertencias, y finalmente cargando de 1 a 10 fotos válidas (.jpg, .png, .jpeg hasta 5 MB c/u) para habilitar el envío.

**Acceptance Scenarios**:

1. **Given** el cliente se encuentra en la pantalla "Iniciar un reclamo",  
   **When** visualiza la interfaz,  
   **Then** observa el paso "1. Motivo del reclamo *" con las opciones seleccionables: "El problema continúa", "El trabajo quedó incompleto", "Daños durante el servicio" y "Otro motivo"; el paso "2. Fotos del problema *" indicando las reglas ("De 1 a 10 fotos · .jpg, .png o .jpeg · Hasta 5 MB por archivo"); y el panel lateral resumen del servicio (#SRV, título, categoría, profesional, dirección, fecha/hora, importe en ARS y el bloque "Tu pago está protegido").
2. **Given** el cliente intenta pulsar "Continuar" o enviar el reclamo sin seleccionar un motivo y/o sin adjuntar al menos una foto válida,  
   **When** se activa la validación en cliente,  
   **Then** la interfaz muestra el banner de alerta superior "No pudimos iniciar el reclamo: Elegí un motivo y adjuntá al menos una foto válida para continuar", resalta el mensaje de error "Seleccioná un motivo" bajo el listado de opciones, y "0 fotos válidas. Se requiere al menos 1" en la sección de fotos, sin permitir el envío.
3. **Given** el cliente intenta cargar un archivo con formato no admitido (ej. .mp4) o un archivo que excede los 5 MB de tamaño,  
   **When** se evalúa cada archivo individualmente,  
   **Then** se listan en rojo los archivos fallidos con su mensaje específico ("Formato no permitido. Usá .jpg, .png o .jpeg" o "Supera el máximo de 5 MB"), se descartan de la lista de válidos y se mantiene accesible el botón "Seleccionar fotos" / "Agregar fotos".
4. **Given** el cliente selecciona un motivo válido y adjunta entre 1 y 10 fotos conformes a los criterios,  
   **When** las fotos se cargan exitosamente,  
   **Then** se visualiza cada foto en estado adjunta (nombre de archivo, peso en MB y estado "Adjunta"), un contador descriptivo (ej. "2 de 10 fotos adjuntas · Podés agregar 8 más"), el botón "Agregar fotos" habilitado (salvo si llega a 10 fotos, donde se inhabilita), y el botón "Iniciar reclamo" / "Continuar" listo para confirmar.

---

### User Story 3 - Confirmación de Disputa y Seguimiento del Estado del Reclamo (Priority: P2)

Como Cliente que envió exitosamente su reclamo con las pruebas correspondientes,
quiero recibir confirmación inmediata del número de reclamo asignado (#REC-XXXX) y visualizar el estado "En disputa" con los próximos pasos del proceso,
para hacer un seguimiento transparente de los plazos de respuesta del profesional y la resolución del mediador.

**Why this priority**: Brinda certidumbre al usuario tras un evento de conflicto, reduce la ansiedad posdisputa informando tiempos claros (72 h para respuesta del profesional) y bloquea cualquier liberación accidental de fondos.

**Independent Test**: Completar el envío del reclamo y verificar la transición a la pantalla "Tu reclamo está en marcha", comprobando el número de reclamo generado, el estado "En disputa", el detalle de la retención de fondos ("Pendiente de Liberación") y el checklist informativo de "Qué sigue".

**Acceptance Scenarios**:

1. **Given** un cliente que confirma el envío del reclamo con datos y fotos válidas,  
   **When** el sistema registra la disputa satisfactoriamente,  
   **Then** se presenta la pantalla de éxito "Tu reclamo está en marcha", informando que un mediador revisará lo ocurrido y mostrando:
   - Identificador del reclamo y del servicio (ej. "Reclamo #REC-0087 · Servicio #SRV-2048").
   - Estado del reclamo "En disputa" con indicador verde "Reclamo iniciado".
   - Fecha y hora de apertura, y el motivo seleccionado con la cantidad de fotos adjuntadas como evidencia.
   - Tarjeta informativa "Pendiente de Liberación: $ [Monto] retenidos. El importe no se acredita al profesional ni se reembolsa hasta que el mediador resuelva".
   - Sección pedagógica "Qué sigue": 1. El profesional tiene hasta 72 h para responder; 2. El mediador revisa las evidencias de ambas partes; 3. Recibís una notificación con la resolución.
   - Botón de navegación "Volver al servicio".
2. **Given** un reclamo activo para un servicio,  
   **When** el cliente ingresa nuevamente al detalle de dicho servicio (#SRV-2048),  
   **Then** el detalle del servicio exhibe la etiqueta "En disputa", el bloque "Hay un reclamo en curso (Tu reclamo #REC-0087 está en revisión. Consultá su seguimiento para conocer los próximos pasos)", el botón "Ver reclamo" y la tarjeta lateral con el monto retenido "Pendiente de Liberación".

---

### User Story 4 - Restricción por Plazo Vencido de Reclamación (Priority: P2)

Como Cliente que consulta un servicio donde transcurrieron más de 48 horas desde que fue marcado como realizado,
quiero ver claramente que la ventana de reclamo ha expirado,
para comprender por qué el botón de reclamo se encuentra deshabilitado y cuál fue la fecha límite.

**Why this priority**: Define los límites y reglas de negocio del sistema de disputas, impidiendo reclamos extemporáneos y dando previsibilidad a los cobros de los profesionales.

**Independent Test**: Consultar el detalle de un servicio cuyo marcado como "Realizado" fue registrado con una antigüedad mayor a 48 horas. Se verifica que el botón "Iniciar reclamo" esté deshabilitado y se muestre la advertencia correspondiente.

**Acceptance Scenarios**:

1. **Given** un servicio marcado como "Realizado" hace más de 48 horas,  
   **When** el cliente accede a la vista de detalle del servicio,  
   **Then** el sistema presenta el bloque informativo destacado "El plazo para reclamar terminó: Pasaron más de 48 h desde que marcaste el servicio como realizado. El plazo venció el [fecha] a las [hora]", mantiene el botón "Iniciar reclamo" deshabilitado y ofrece el botón alternativo "Volver al servicio".

---

### Edge Cases

- **Carga de imágenes vacías o corruptas**: Si el usuario selecciona un archivo cuya extensión parece válida pero está corrupto o tiene tamaño 0 bytes, el cliente debe rechazar el archivo con un mensaje de error claro ("Archivo no válido o dañado").
- **Límite máximo de fotos alcanzado**: Al alcanzar exactamente 10 fotos adjuntas válidas, el botón o control "Agregar fotos" debe deshabilitarse visual y funcionalmente, informando: "Al llegar a 10 fotos, se inhabilita la carga de nuevos archivos".
- **Eliminación y reemplazo de fotos**: El cliente debe poder eliminar individualmente cualquier foto previamente adjuntada antes de enviar el reclamo, actualizándose el contador de fotos restantes de inmediato.
- **Fallo de conectividad o error de servidor durante la creación del reclamo**: Si la conexión se interrumpe durante el envío o el backend responde con error, el cliente no pierde los datos cargados ni las fotos adjuntas; permanece en la pantalla y se muestra una notificación accesible indicando el motivo y permitiendo reintentar.
- **Doble clic o envíos concurrentes**: Mientras se procesa la creación del reclamo, los botones de acción ("Iniciar reclamo", "Continuar") se deshabilitan y pasan a estado de carga para evitar reclamos duplicados.
- **Intento de acceso directo por URL a un reclamo ajeno o inexistente**: Si el usuario intenta forzar la URL de reclamo de un servicio que no le pertenece, se deniega el acceso redirigiendo a su listado de servicios con un mensaje de alerta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar el botón "Iniciar reclamo" en la vista de detalle de servicio cuando el estado sea "Realizado" (dentro de las 48 horas posteriores) o "Pendiente".
- **FR-002**: Para servicios en estado "Realizado" con plazo vigente, el sistema DEBE calcular y exhibir el tiempo restante con formato de cuenta regresiva/plazo (horas y minutos restantes, y fecha/hora límite exacta).
- **FR-003**: Para servicios en estado "Realizado" cuyo lapso supere las 48 horas, el sistema DEBE deshabilitar la acción de iniciar reclamo y mostrar el mensaje explicativo "El plazo para reclamar terminó".
- **FR-004**: En todas las vistas del flujo de reclamo y detalle en disputa, el sistema DEBE mostrar el bloque lateral "Tu pago está protegido" detallando que el pago permanece en estado "Pendiente de Liberación" sin acreditarse al profesional ni reembolsarse hasta que el mediador resuelva.
- **FR-005**: El formulario de reclamo DEBE presentar los siguientes motivos de reclamo seleccionables de forma exclusiva (radio buttons):
  1. "El problema continúa"
  2. "El trabajo quedó incompleto"
  3. "Daños durante el servicio"
  4. "Otro motivo"
- **FR-006**: El formulario de reclamo DEBE requerir obligatoriamente la selección de al menos un motivo antes de permitir el envío.
- **FR-007**: El formulario de reclamo DEBE admitir la carga de 1 a 10 archivos de imagen como evidencia obligatoria.
- **FR-008**: El sistema DEBE validar en el cliente que cada archivo adjunto cumpla con los tipos permitidos (.jpg, .jpeg, .png) y no supere el tamaño máximo de 5 MB por archivo.
- **FR-009**: Al detectar archivos no válidos, el sistema DEBE señalar de forma individual el archivo rechazado indicando el motivo específico ("Formato no permitido. Usá .jpg, .png o .jpeg" o "Supera el máximo de 5 MB").
- **FR-010**: El sistema DEBE bloquear el envío del reclamo y alertar al usuario si no se ha adjuntado al menos 1 fotografía válida ("No pudimos iniciar el reclamo: Elegí un motivo y adjuntá al menos una foto válida para continuar").
- **FR-011**: Cuando se alcanza el tope de 10 fotografías válidas, el sistema DEBE inhabilitar la opción de agregar más archivos.
- **FR-012**: El usuario DEBE contar con la opción de cancelar la operación y regresar al detalle del servicio mediante un botón "Cancelar" o "Volver al servicio".
- **FR-013**: Al enviar satisfactoriamente el reclamo, el sistema DEBE generar/asociar un identificador de reclamo (ej. `#REC-XXXX`) y actualizar el estado de la solicitud/servicio a "En disputa".
- **FR-014**: La pantalla de confirmación "Tu reclamo está en marcha" DEBE mostrar el número de reclamo, el servicio asociado (#SRV-XXXX), la fecha y hora de apertura, el motivo seleccionado, la cantidad de fotos adjuntadas, y el desglose de los próximos pasos (plazo de 72 h para descargo del profesional, revisión del mediador y notificación de resolución).
- **FR-015**: En el detalle del servicio con reclamo en curso, el sistema DEBE reemplazar los botones de confirmación o cierre habituales por un indicador prominente de "En disputa" y un botón interactivo "Ver reclamo".
- **FR-016**: La interfaz DEBE seguir con estricta fidelidad las referencias visuales documentadas en `docs/ui-reference/US14_01.png` a `US14_08.png`, respetando la paleta de colores institucional AlToque, tipografías, tarjetas y espaciados.

### Key Entities *(include if feature involves data)*

- **Reclamo / Disputa (Dispute / Claim)**:
  - `id`: Identificador único del reclamo (ej. `REC-0087`).
  - `serviceId`: Referencia a la solicitud o servicio vinculado (ej. `SRV-2048`).
  - `clientId`: Identificador del cliente que inicia la disputa.
  - `professionalId`: Identificador del profesional contratado.
  - `reason`: Motivo categorizado (`PROBLEM_CONTINUES`, `INCOMPLETE_WORK`, `DAMAGES_DURING_SERVICE`, `OTHER`).
  - `status`: Estado actual del reclamo (`OPEN` / `EN_DISPUTA`, `UNDER_MEDIATION`, `RESOLVED`, `CANCELLED`).
  - `createdAt`: Marca de tiempo de apertura de la disputa.
  - `evidenceFiles`: Lista de imágenes adjuntas como prueba (URLs, nombres, tamaños y formatos).
  - `professionalDeadline`: Plazo límite (72 horas) para que el profesional realice su descargo.
- **Servicio / Solicitud (Service Contract)**:
  - `status`: Estado del servicio (transiciona a `EN_DISPUTA` / `DISPUTED` mientras el reclamo esté abierto).
  - `markedCompletedAt`: Fecha/hora en la que el trabajo fue marcado como realizado (determina la ventana de 48 h para reclamar).
  - `disputeId`: Referencia opcional al reclamo activo.
  - `escrowStatus`: Estado del pago en custodia (`PENDING_RELEASE` / `Pendiente de Liberación`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los clientes pueden completar e iniciar un reclamo en menos de 2 minutos desde que acceden al formulario.
- **SC-002**: El 100% de los intentos de carga de archivos no permitidos (videos, ejecutables, imágenes > 5 MB) son interceptados y reportados en el cliente sin realizar peticiones infructuosas al servidor.
- **SC-003**: El 100% de los reclamos válidos iniciados cambian inmediatamente el estado del servicio a "En disputa" y congelan la liberación del pago en custodia.
- **SC-004**: Los clientes visualizan con exactitud el plazo límite restante de 48 horas en el 100% de los servicios marcados como "Realizado".
- **SC-005**: La tasa de reclamos iniciados con evidencia fotográfica válida es del 100%, eliminando disputas vacías que demoren la tarea del mediador.

## Assumptions

- Se asume que el backend provee o consumirá los endpoints correspondientes para la apertura de disputas y la subida de archivos adjuntos (multipart/form-data), exponiendo la información de plazos y estados.
- El plazo límite estándar para que el cliente inicie un reclamo sobre un trabajo realizado es de 48 horas corridas desde que fue marcado como realizado.
- El plazo otorgado al profesional para presentar su descargo es de 72 horas corridas a partir de la notificación del reclamo.
- Los formatos de imágenes soportados son exclusivamente `.jpg`, `.jpeg` y `.png`, con un límite de hasta 5 MB por imagen y un máximo de 10 imágenes por reclamo.
- Mientras un reclamo permanezca en estado abierto o en disputa, ninguna de las partes puede liberar ni reembolsar unilateralmente los fondos en custodia.
- Los componentes de navegación y layout reutilizan la barra lateral y cabecera del cliente estandarizadas en el proyecto.
