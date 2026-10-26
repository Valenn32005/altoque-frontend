# Feature Specification: Configuración de Disponibilidad para Trabajos Urgentes (US 21)

**Feature Branch**: `feature/21-aceptar-trabajos-urgentes`

**Created**: 2026-10-25

**Status**: Draft

**Input**: User description: "Como Profesional quiero indicar si acepto trabajos urgentes para recibir solicitudes urgentes acordes a mi disponibilidad."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Activar disponibilidad para recibir trabajos urgentes (Priority: P1)

Como Profesional registrado en AlToque, quiero activar la opción de recibir trabajos urgentes desde mi panel de disponibilidad para que los clientes con necesidades inmediatas puedan encontrarme y enviarme solicitudes de urgencia.

**Why this priority**: Es el flujo principal de valor que habilita al profesional a captar nuevas oportunidades de trabajo que requieren atención inmediata.

**Independent Test**: Un profesional con la opción desactivada ingresa a su pantalla de disponibilidad, conmuta el interruptor a activo y el sistema actualiza su estado a disponible de forma inmediata, mostrando el indicador visual de estado activo y un mensaje de confirmación de activación.

**Acceptance Scenarios**:

1. **Given** un Profesional con la disponibilidad de urgencias desactivada en la pantalla "Mi disponibilidad", **When** activa el interruptor de "Aceptar trabajos urgentes", **Then** el sistema actualiza el estado a activo, muestra una insignia "Activo · Recibís urgentes" con estilo destacado positivo y despliega un banner de confirmación indicando: *"¡Listo, te activaste para trabajos urgentes! Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad."*
2. **Given** un Profesional que activó su disponibilidad, **When** navega fuera de la pantalla y regresa, **Then** el interruptor permanece activado y la insignia continúa indicando el estado activo.

---

### User Story 2 - Desactivar disponibilidad para trabajos urgentes (Priority: P1)

Como Profesional con disponibilidad activa, quiero desactivar la opción de recibir trabajos urgentes cuando mi agenda esté completa o no tenga disponibilidad inmediata, para no recibir notificaciones ni solicitudes con prioridad urgente que no pueda atender.

**Why this priority**: Permite al profesional gestionar su tiempo y carga de trabajo de manera flexible y sin penalizaciones.

**Independent Test**: Un profesional con disponibilidad activa conmuta el interruptor a inactivo; el sistema actualiza de inmediato el estado, oculta el banner de bienvenida y muestra la insignia de estado inactivo, manteniendo intactas las cotizaciones previamente enviadas.

**Acceptance Scenarios**:

1. **Given** un Profesional con disponibilidad activa, **When** desactiva el interruptor de "Aceptar trabajos urgentes", **Then** el sistema actualiza su estado a inactivo, oculta el mensaje de confirmación de activación y muestra la insignia "Inactivo · No recibís urgentes".
2. **Given** un Profesional que ya envió cotizaciones a solicitudes urgentes previas, **When** desactiva su disponibilidad, **Then** sus cotizaciones existentes se mantienen válidas y sin modificaciones (desactivar no cancela ni altera presupuestos en curso).

---

### User Story 3 - Consulta de estado actual y reglas de funcionamiento (Priority: P2)

Como Profesional, quiero consultar claramente las condiciones y reglas del servicio de urgencias en la misma pantalla para entender cómo impacta mi estado de disponibilidad en la visibilidad de mi perfil y en la asignación de trabajos.

**Why this priority**: Proporciona transparencia operativa y certeza al profesional, aclarando que la plataforma no impone asignaciones obligatorias y que siempre mantiene el control de cotizar.

**Independent Test**: Ingresar a la pantalla de disponibilidad y verificar la presencia de los mensajes informativos sobre visibilidad del sistema, libertad de cotización y reglas de funcionamiento.

**Acceptance Scenarios**:

1. **Given** un Profesional en la pantalla "Mi disponibilidad", **When** visualiza el panel principal, **Then** el sistema presenta dos mensajes aclaratorios destacados:
   - Notificación sobre visibilidad: *"Visible para el sistema: cuando un Cliente publica una solicitud urgente, solo se consideran los profesionales que tienen esta opción activada."*
   - Aclaración sobre asignación: *"El sistema no te asigna trabajos automáticamente. Siempre decidís vos si cotizar."*
2. **Given** un Profesional en la pantalla "Mi disponibilidad", **When** revisa la sección "Cómo funciona", **Then** visualiza las tres reglas esenciales del servicio:
   - *"Podés activar o desactivar esta opción cuando quieras."*
   - *"Tu estado se actualiza de inmediato en el sistema."*
   - *"Desactivarlo no afecta las cotizaciones que ya enviaste."*

---

### Edge Cases

- **Fallo de comunicación al cambiar el estado**: Si la red falla o el servidor no responde al alternar el interruptor, el sistema debe revertir el interruptor a su estado anterior, mantener la insignia previa y presentar una notificación clara de error informando que no se pudo actualizar la disponibilidad.
- **Acceso sin sesión autenticada o con rol incompatible**: Si un usuario no autenticado o con rol de Cliente intenta acceder a la pantalla de disponibilidad, debe ser redirigido a la vista de inicio de sesión o a su panel correspondiente con el mensaje de permisos adecuado.
- **Doble clic o interacción rápida en el interruptor**: Mientras una actualización de estado está en proceso de guardado, el interruptor debe deshabilitar interacciones concurrentes para evitar estados inconsistentes.
- **Carga inicial lenta o con error**: Si al abrir la pantalla no es posible cargar el estado actual del profesional, se debe presentar un estado de carga claro o un mensaje de reintento sin bloquear el resto de la navegación.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE proveer una pantalla dedicada denominada "Mi disponibilidad" accesible para usuarios con perfil de Profesional autenticado.
- **FR-002**: El sistema DEBE consultar y reflejar el estado actual de disponibilidad del profesional al ingresar a la pantalla ("Activo" o "Inactivo").
- **FR-003**: El sistema DEBE permitir al profesional alternar su disponibilidad mediante un interruptor interactivo de activación/desactivación.
- **FR-004**: Al activar la opción, el sistema DEBE actualizar inmediatamente la insignia de estado a "Activo · Recibís urgentes" y desplegar un mensaje de confirmación visible: *"¡Listo, te activaste para trabajos urgentes! Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad."*
- **FR-005**: Al desactivar la opción, el sistema DEBE actualizar inmediatamente la insignia de estado a "Inactivo · No recibís urgentes" y retirar el mensaje de confirmación de activación.
- **FR-006**: El sistema DEBE persistir de forma inmediata cualquier cambio de disponibilidad en el perfil del profesional sin requerir un botón secundario de "Guardar".
- **FR-007**: Si la persistencia del cambio de disponibilidad falla, el sistema DEBE restaurar la posición visual del interruptor a su estado real previo y notificar al usuario sobre el inconveniente.
- **FR-008**: La pantalla DEBE exhibir de manera estática y permanente los avisos informativos sobre visibilidad para solicitudes urgentes y la no obligatoriedad de asignación automática de trabajos.
- **FR-009**: La pantalla DEBE contener la sección informativa "Cómo funciona" detallando las reglas de inmediatez, libertad de uso y protección de cotizaciones ya enviadas.
- **FR-010**: La interfaz de usuario DEBE respetar fielmente la distribución, componentes, textos y tokens visuales especificados en los mockups de referencia de diseño (`US-21A.png` y `US-21B.png`).

---

### Key Entities *(include if feature involves data)*

- **Disponibilidad del Profesional**: Estado booleano asociado al perfil del profesional que determina si está habilitado para recibir y visualizar solicitudes de servicio marcadas como urgentes.
- **Solicitud Urgente**: Pedido de servicio publicado por un cliente con prioridad inmediata, cuyo alcance de difusión y notificación queda restringido a profesionales con disponibilidad activa.
- **Cotización Previa**: Presupuesto emitido por el profesional hacia una solicitud previa, cuya vigencia y seguimiento son independientes del estado de disponibilidad actual del profesional.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los profesionales pueden conmutar y confirmar su estado de disponibilidad en menos de 3 segundos desde que interactúan con el interruptor en condiciones normales de conectividad.
- **SC-002**: El 100% de los intentos fallidos de actualización de disponibilidad revierten la interfaz a su estado fidedigno y muestran un mensaje explicativo sin dejar la pantalla congelada.
- **SC-003**: El 95% de los profesionales encuestados comprenden que activar la opción no los obliga a aceptar o cotizar trabajos automáticamente, gracias a la claridad de los avisos informativos.
- **SC-004**: Reducción a 0 de discrepancias visuales o de maquetación frente a los diseños de referencia aprobados (`docs/ui-reference/US-21A.png` y `docs/ui-reference/US-21B.png`).

---

## Assumptions

- El backend de gestión de perfil profesional ya expone los contratos y persistencia necesarios para leer y actualizar la bandera de disponibilidad operativa del profesional.
- El usuario profesional ya ha completado su registro y cuenta con una sesión activa y válida en la plataforma.
- La navegación principal o menú lateral del profesional provee el acceso directo a la sección "Mi disponibilidad".
- Desactivar la disponibilidad de urgencias no elimina al profesional del catálogo general para solicitudes ordinarias programadas, solo suspende su consideración para pedidos urgentes inmediatos.
