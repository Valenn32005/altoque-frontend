# Research: Creación de Solicitud de Servicio Urgente (US 37)

**Feature**: `specs/37-crear-solicitud-urgente/spec.md`  
**Date**: 2026-11-13

## Decision 1: Ruta dedicada `/solicitudes/urgente`

**Decision**: crear una ruta propia `NEW_URGENT_SOLICITUD_PATH = '/solicitudes/urgente'` protegida con `allowedRoles={['CLIENT']}`, en lugar de reutilizar `/solicitudes/nueva` con un parámetro de consulta.

**Rationale**:
- El botón del dashboard abre el formulario urgente en un solo paso, con una URL semántica y enlazable.
- Evita combinaciones inválidas con el parámetro existente `?profesional=` (oferta directa), que no debe mezclarse con urgencia.
- Permite que el guard de rol y los tests de routing sean explícitos.
- Facilita métricas futuras de uso del flujo urgente sin ambigüedad.

**Alternatives considered**:
- `/solicitudes/nueva?urgente=1`: menos código de routing, pero mezcla dos modos en una página y complica la precedencia con `?profesional=`.
- Renderizar un modal sobre el dashboard: incumple el criterio de "formulario directo" y complica accesibilidad, foco y deep-linking.

## Decision 2: Variante urgente del formulario compartido

**Decision**: extender `SolicitudForm` con una prop booleana `urgent?: boolean` (por defecto `false`), en lugar de crear un formulario nuevo.

**Rationale**:
- Reutiliza validaciones ya probadas de título (200), descripción (500), ubicación con autocompletado y fotos (hasta 5, 30 MB).
- En modo urgente se ocultan los bloques de días de la semana, franjas y horas, se omite su validación y se muestra la disponibilidad como texto fijo "Lo antes posible".
- Se evita duplicar el formulario y sus decenas de tests existentes.
- El resto de los campos (oficio opcional, fotos, notas de ubicación) se mantiene idéntico al flujo convencional.

**Alternatives considered**:
- `UrgentSolicitudForm` separado: duplica lógica y validaciones, con riesgo de divergencia entre flujos.
- Mantener los campos de agenda ocultos por CSS: los valores podrían enviarse igual y confundir al backend.

## Decision 3: Enviar la urgencia en el alta existente

**Decision**: agregar `isUrgent?: boolean` a `CreateServiceRequestRequest` y anexar `is_urgent=true` al `FormData` de `solicitudService.create`. La página urgente llama a `useCreateSolicitud` con `isUrgent: true` y `availability: 'Lo antes posible'`.

**Rationale**:
- El backend ya acepta `is_urgent` como `@RequestParam` opcional y persiste la marca en `ServiceRequest.isUrgent`.
- El backend exige disponibilidad: si no se envían días ni fecha preferida, `availability` debe llevar texto libre. Por eso el modo urgente envía "Lo antes posible" y omite `preferred_date`, días, franjas y horas.
- No se requieren endpoints nuevos ni cambios en el hook: `useCreateSolicitud` ya delega en el servicio y mantiene el bloqueo anti-doble-envío.
- Se preserva la compatibilidad del flujo convencional: si `isUrgent` es `undefined`, no se envía el campo.

**Alternatives considered**:
- Endpoint específico `/service-requests/urgent`: agrega superficie de API sin beneficio; el contrato existente ya cubre el caso.
- Enviar `is_urgent=false` siempre: innecesario y altera el payload convencional.

## Decision 4: Aviso persistente + diálogo de confirmación final

**Decision**: mostrar un panel de advertencia visible dentro del formulario urgente y, al enviar, abrir `UrgentConditionsDialog` con el resumen de urgencia, disponibilidad inmediata, tarifas diferenciadas y pago previo de la visita técnica. Solo al confirmar el diálogo se invoca `create`.

**Rationale**:
- Cumple FR-005 y FR-006: la advertencia se ve antes de publicar y se reitera en la confirmación.
- No agrega un checkbox para "activar urgencia", respetando el criterio de formulario directo.
- El diálogo permite cancelar sin perder los datos cargados.
- Se apoya en el patrón de diálogos existente (`CancelSolicitudDialog`, `CompleteServiceDialog`), con foco inicial, cierre con Escape y restauración de foco.

**Alternatives considered**:
- Solo un texto informativo sin confirmación: no garantiza que el cliente vea las condiciones antes de publicar.
- Checkbox obligatorio "Acepto los costos": se confunde con la activación de urgencia y agrega fricción.
- `window.confirm`: no respeta la identidad visual ni es testeable de forma consistente.

## Decision 5: Insignia "Urgente" compartida y expuesta por el DTO

**Decision**: crear `UrgentBadge` como componente reutilizable y agregar `isUrgent?: boolean` a `ServiceRequest`. Mostrar la insignia en las cuatro vistas definidas en FR-008: confirmación post-creación, listado "Mis solicitudes", vista de detalle (`SolicitudSummaryHeader`) y feed del Profesional (`ProfessionalSolicitudCard`).

**Rationale**:
- Un único componente asegura el mismo estilo (`brand-red` / `brand-red-tint`) en todas las vistas.
- La exposición de `isUrgent` en los DTO de consulta y detalle es una dependencia de contrato explícita, definida en `contracts/service-requests-urgent.md`; no es un cambio de modelo de datos.
- La vista de detalle comparte cabecera con otros flujos, por lo que reutilizar `UrgentBadge` evita duplicar markup.

**Alternatives considered**:
- Duplicar el markup del badge en cada pantalla: riesgo de inconsistencias visuales.
- Inferir urgencia por `availability === 'Lo antes posible'`: frágil y ambiguo con datos legados.

## Decision 6: Acceso diferenciado en el dashboard del Cliente

**Decision**: renderizar `DashboardQuickActions` también para el rol Cliente (hoy solo se muestra al Profesional) y agregar por encima un `UrgentRequestCta` destacado con acento rojo/ámbar, icono de alerta y rótulo exacto "Crear solicitud urgente". El CTA convencional conserva los rótulos existentes: "Publicar una solicitud" en el dashboard y "Nueva solicitud" en el menú.

**Rationale**:
- Satisface el criterio de botón dedicado, visualmente diferenciado y separado del convencional.
- Reutiliza el componente de accesos rápidos y sus estilos ya aprobados.
- Mantiene el acceso convencional visible y sin cambios de comportamiento.
- El dashboard del Cliente hoy no muestra accesos rápidos; incorporarlos mejora la descubribilidad sin introducir una pantalla nueva.

**Alternatives considered**:
- Agregar la urgencia como una tarjeta más dentro de `DashboardQuickActions`: no logra la diferenciación visual exigida.
- Reemplazar el botón convencional por el urgente: incumple el criterio de coexistencia.
- Un botón flotante global: interfiere con la navegación y el layout responsive.

## Decision 7: Resultado de notificación con `notifiedProfessionalsCount` (Camino A)

**Decision**: la respuesta del alta incluye el campo obligatorio `notifiedProfessionalsCount` (entero mayor o igual a 0). La pantalla de éxito muestra un mensaje condicional: si el valor es mayor que 0, indica cuántos profesionales elegibles fueron alertados; si es 0, informa que no hubo profesionales disponibles en ese momento pero que la solicitud urgente ya quedó publicada y visible.

**Rationale**:
- Permite que el Cliente reciba feedback veraz sin que el frontend replique reglas de elegibilidad.
- La publicación no depende de que existan candidatos: el alta responde 201 y la solicitud permanece `OPEN` y visible aunque el conteo sea 0.
- Las reglas de elegibilidad y notificación se consultan en `contracts/service-requests-urgent.md` (§3), única fuente de verdad, evitando duplicación entre artefactos.

**Alternatives considered**:
- Mensaje genérico sin conteo: no distingue el caso "sin profesionales" y deja FR-012 sin cumplir.
- Bloquear la publicación sin profesionales: contradice el requisito de mantener la solicitud abierta.
- Calcular la elegibilidad en el frontend: duplica reglas del backend y requiere datos que el Cliente no posee.

## Decision 8: Edición y cancelación sin cambios de alcance

**Decision**: no modificar los flujos de US 17/18. La insignia se muestra también en solicitudes urgentes editadas; la cancelación sigue el flujo existente y no genera nuevas alertas.

**Rationale**:
- El backend conserva `isUrgent` en la entidad al editar; el frontend no envía `is_urgent` en la edición.
- Mantener el alcance acotado reduce riesgo de regresión en flujos ya implementados.

**Alternatives considered**:
- Permitir convertir una solicitud convencional en urgente desde la edición: amplía el alcance y requiere reglas de negocio adicionales (por ejemplo, nuevo despacho de alertas).

## Decision 9: Estrategia de pruebas

**Decision**: tests colocados con Vitest + RTL, `MemoryRouter` y mocks de `solicitudService`, cubriendo: CTA del dashboard, variante urgente del formulario, diálogo de confirmación (confirmar/cancelar), envío con `isUrgent`, mensajes condicionales según `notifiedProfessionalsCount`, error y reintento, insignia en las cuatro vistas, edición que preserva `isUrgent`, mock de servicio y guard de rol para Cliente.

**Rationale**:
- Es el patrón dominante del repositorio y evita llamadas reales a `apiClient`.
- El test del servicio verifica que `is_urgent=true` se anexe al `FormData`, que el conteo se tipe y que el flujo convencional no cambie.
- El test de página valida el recorrido completo sin depender del backend, incluidos los casos de conteo 0 y mayor que 0.

**Alternatives considered**:
- Tests E2E con backend real: no hay infraestructura de E2E ni CI en el repositorio.
- Solo tests de componentes aislados: no probarían la integración página → hook → servicio.
