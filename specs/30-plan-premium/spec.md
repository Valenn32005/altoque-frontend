# Feature Specification: Plan Premium (US 30)

**Feature Branch**: `feature/us-30-plan-premium`

**Created**: 2026-11-15

**Status**: Ready for Planning

## Clarifications

### Session 2026-11-15

- Q: ¿Cuáles son los precios oficiales que debe mostrar el frontend para Plan Max, dado que el prototipo indica $8.999/mes pero el contrato del backend define $9.999/mes? → A: Los precios se consumen en tiempo real del endpoint `GET /api/v1/subscriptions/plans` y no se hardcodean. La pantalla refleja los valores que el backend retorna (Plan Pro $4.999/mes, Plan Max $9.999/mes, Plan Pro $49.990/anual, Plan Max $99.990/anual).
- Q: ¿Cómo debe capturar el frontend el medio de pago que el usuario envía al backend para procesar la suscripción, dado que el contrato del backend requiere un `paymentMethodCode` como `APRO`, `FUND`, `OTHE` o `WALLET`? → A: El frontend presenta opciones amigables al usuario ("Tarjeta de crédito/débito" y "Billetera virtual") y la capa de servicio mapea internamente la selección al código técnico simulado requerido por el backend (`APRO` para tarjeta, `WALLET` para billetera). El usuario nunca ve ni tipea los códigos técnicos.
- Q: ¿Cómo debe mostrar el frontend el "plan activo" de un profesional que nunca contrató ningún plan pago, dado que el backend retorna `GET /api/v1/professionals/me/subscription` con un `planCode: "ESTANDAR"` pero potencialmente sin `endDate` ni `billingCycle`? → A: La tarjeta de Plan Estándar muestra únicamente el botón "Tu Plan Actual" (inactivo) sin sección de fechas ni ciclo de facturación. Los campos `endDate`, `billingCycle` y `nextBillingDate` son opcionales y se ocultan completamente de la UI cuando el backend los retorna como `null`.
- Q: ¿Qué debe mostrar el frontend en la pantalla de métricas (Plan Max) cuando el backend retorna un `403` con `error: "PLAN_UPGRADE_REQUIRED"` para un profesional sin suscripción Max activa? → A: La opción de acceso al panel de métricas se muestra en la UI a todos los profesionales. Al intentar acceder sin Plan Max, el frontend detecta el `403 PLAN_UPGRADE_REQUIRED` y renderiza una vista de "acceso bloqueado" con preview informativo de la funcionalidad y un CTA destacado hacia "Hacete Max". El `403` es la capa de seguridad real; la vista bloqueada es el mecanismo UX.
- Q: ¿Desde qué punto de la navegación del dashboard un profesional accede al menú "Corona" (Planes Premium), dado que el prototipo lo muestra como un ícono en la cabecera pero el layout de dashboard es independiente del Header/Footer público? → A: El ícono de corona se ubica en el layout del dashboard (barra de navegación interna para profesionales autenticados), no en el Header público. Requiere agregar la ruta `/planes` en `App.tsx` y el acceso en el componente de navegación del dashboard.

### Session 2026-11-17

- Q: ¿Cómo debe tratar el flujo de registro de profesional la selección de oficios, sabiendo que el backend valida contra Plan Estándar (máximo 2) y responde `409 SUBSCRIPTION_LIMIT_EXCEEDED`? → A: El registro limita preventivamente a 2 oficios en la UI (deshabilita el resto de las opciones del catálogo) con el aviso "El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max", sin CTA navegable a `/planes` porque el usuario todavía no tiene sesión.
- Q: ¿Cómo debe aplicar el frontend el límite de oficios en el perfil y el onboarding de un profesional ya autenticado, considerando que el backend expone `maxTrades` y `activeTradesCount` en `GET /api/v1/professionals/me/subscription`? → A: Bloqueo preventivo usando `maxTrades`/`activeTradesCount` de la suscripción (deshabilitar oficios al llegar al tope, aviso + CTA "Elegí tu Plan Premium" hacia `/planes`), y además manejo del `409 SUBSCRIPTION_LIMIT_EXCEEDED` como red de seguridad si el estado del plan cambió entre la carga y el guardado.
- Q: Cuando el backend responde `409` con `error: "SUBSCRIPTION_LIMIT_EXCEEDED"`, ¿qué texto debe mostrar el frontend? → A: Se muestra el `message` del backend tal cual, asociado al selector de oficios, con el CTA "Elegí tu Plan Premium" hacia `/planes` en contextos autenticados (perfil y onboarding) y sin CTA en el registro. No se reescribe el texto en el frontend.
- Q: ¿Cómo debe mostrar la pantalla de planes el límite de oficios de cada nivel, dado que el catálogo (`GET /api/v1/subscriptions/plans`) expone `maxTrades` por plan (2 para Estándar y `null` para Pro/Max) pero no devuelve una lista de beneficios en texto? → A: El bullet del límite se deriva de `maxTrades` ("Hasta 2 oficios activos" cuando es numérico, "Oficios ilimitados" cuando es `null`), igual que el resto de los beneficios derivados de los valores y flags del catálogo (`visitCommissionDiscountPct`, `searchPriorityWeight`, `hasEarlyAlerts`, `hasUrgentPriority`, `hasMetricsDashboard`).

**Input**: User description: "Nro: 30	Título: Plan premium.	Prioridad: media (MVP)	Estimación: XL. COMO Profesional registrado en la plataforma QUIERO suscribirme a un Plan Premium mensual mediante un pago recurrente PARA obtener mayor visibilidad frente a los clientes, recibir alertas anticipadas de nuevas solicitudes y acceder a beneficios comerciales que aumenten mis posibilidades de concretar trabajos. Criterios de Aceptación: Acceso y Visualización de Niveles en el Menú 'CORONA': El profesional accede desde el menú 'CORONA' a la pantalla de planes donde se comparan las 3 opciones disponibles: Plan Estándar (Gratis), Plan Pro y Plan Max, con opción de facturación mensual o anual. El sistema muestra claramente cuál es el plan activo actual del usuario. Límite de Oficios por Nivel de Plan: Plan Estándar (Gratis): El profesional puede tener activos hasta un máximo de 2 oficios en su perfil. Plan Pro y Plan Max: Se desbloquea la selección y gestión de oficios ilimitados dentro del perfil profesional. Notificaciones Anticipadas y Prioridad en Búsquedas: Plan Pro: El profesional recibe notificaciones anticipadas para enterarse antes de las nuevas solicitudes en su zona y obtiene la insignia distintiva 'Profesional PRO' en su perfil y cotizaciones. Plan Max: Además de los beneficios de Pro, obtiene máxima prioridad en los resultados de búsqueda de su zona y oficio, y recibe alertas prioritarias ante nuevas solicitudes (incluyendo urgencias). Esquema Diferenciado de Comisiones por Visita Técnica: Plan Estándar: Comisión estándar de la pagina sobre el cobro de visita técnica. Plan Pro: Comisión preferencial reducida a la mitad sobre el cobro de visita técnica. Plan Max: 0% de comisión en visitas técnicas (el profesional percibe el 100% del valor). Herramientas Exclusivas en Plan Max: Los suscriptores del Plan Max acceden a un panel de métricas e insights con estadísticas de precios promedio de su zona y verificación/soporte prioritario. Procesamiento de Pago y Cancelación de Suscripción: Al contratar o cambiar a un plan pago, el sistema procesa el pago mediante los medios habilitados (tarjeta o billetera virtual) y notifica el éxito o rechazo de la operación. El profesional puede cancelar la renovación automática de su suscripción en cualquier momento desde el menú 'CORONA'; al finalizar el período ya abonado, su cuenta regresa automáticamente al Plan Estándar (conservando hasta 2 oficios activos). Prototipo de referencia provisto en docs/ui-reference/planes.jpg."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Acceso y Comparación de Planes desde el Menú Corona (Priority: P1)

Como Profesional registrado en AlToque, quiero acceder a la pantalla de Planes Premium desde el menú principal identificado con el ícono de la corona, para comparar visualmente los beneficios, límites y tarifas de los niveles disponibles (Plan Estándar, Plan Pro y Plan Max) tanto en modalidad mensual como anual.

**Why this priority**: Es el punto de entrada y la vitrina comercial indispensable para que el profesional conozca la propuesta de valor y pueda decidir la contratación o gestión de su plan.

**Independent Test**: Iniciar sesión como profesional, hacer clic en el acceso "Planes Premium" con el ícono de corona en la barra de navegación, verificar la navegación a la vista `/planes` o modal correspondiente, y corroborar la presencia de las 3 tarjetas comparativas, el selector de facturación mensual/anual y el indicador del plan actualmente activo.

**Acceptance Scenarios**:

1. **Given** un profesional autenticado en la plataforma, **When** hace clic en el ícono de corona ubicado en la barra de navegación del dashboard (layout interno para profesionales), **Then** es dirigido a la vista comparativa de planes que exhibe el título "Elegí tu Plan Premium" y el subtítulo "Potenciá tu trabajo y conseguí más clientes".
2. **Given** la pantalla de planes desplegada, **When** el usuario observa las opciones disponibles, **Then** visualiza tres tarjetas comparativas con los precios retornados por el catálogo del backend: Plan Estándar ($0/mes), Plan Pro ($4.999/mes con badge "¡Más Popular!") y Plan Max ($9.999/mes con ícono dorado).
3. **Given** el profesional que actualmente cuenta con Plan Estándar, **When** visualiza la tarjeta de Plan Estándar, **Then** el botón de acción se muestra como "Tu Plan Actual" en estado inactivo/deshabilitado, mientras que Plan Pro muestra "Suscribirse" y Plan Max muestra "Hacete Max".
4. **Given** la vista de planes en modo "Mensual", **When** el usuario activa el alternador a "Anual (Ahorrá 20%)", **Then** los precios exhibidos se actualizan inmediatamente reflejando el descuento del 20% anualizado.
5. **Given** la pantalla de planes desplegada, **When** el usuario observa el límite de oficios de cada tarjeta, **Then** el Plan Estándar muestra "Hasta 2 oficios activos" y los planes Pro y Max muestran "Oficios ilimitados", ambos derivados del campo `maxTrades` del catálogo.

---

### User Story 2 - Suscripción y Procesamiento de Pago Recurrente (Priority: P1)

Como Profesional que desea potenciar su actividad comercial, quiero seleccionar el Plan Pro o Plan Max y pagar la suscripción mediante tarjeta o billetera virtual, para que mis nuevos beneficios y nivel premium se activen de inmediato.

**Why this priority**: Es el flujo transaccional crítico que permite la monetización y la actualización del estado de suscripción del usuario en la plataforma.

**Independent Test**: Desde la comparativa de planes, hacer clic en "Suscribirse" (Plan Pro) o "Hacete Max" (Plan Max), completar los datos del medio de pago en el formulario/modal de checkout y verificar que tras la confirmación exitosa el plan activo se actualice inmediatamente a Pro o Max en toda la aplicación.

**Acceptance Scenarios**:

1. **Given** un profesional en Plan Estándar, **When** presiona el botón de contratación de Plan Pro o Plan Max, **Then** se abre el flujo de pago que detalla el plan seleccionado, la frecuencia elegida (mensual o anual) y el importe exacto a abonar.
2. **Given** el formulario de pago abierto, **When** el profesional selecciona "Tarjeta de crédito/débito" o "Billetera virtual" como medio de pago y confirma la operación, **Then** el sistema mapea la selección al código técnico simulado correspondiente (`APRO` o `WALLET`), procesa la transacción contra el backend (`POST /api/v1/professionals/me/subscription/checkout`), muestra un mensaje de confirmación de éxito con la referencia de transacción y actualiza el plan del usuario a su nuevo nivel activo sin requerir reinicio de sesión.
3. **Given** una operación de pago donde la pasarela rechaza la tarjeta o saldo insuficiente, **When** se procesa la transacción, **Then** el sistema informa con claridad el motivo del rechazo, no modifica el plan actual y permite reintentar con otro medio de pago.

---

### User Story 3 - Límite y Desbloqueo de Oficios según Nivel de Plan (Priority: P1)

Como Profesional en la plataforma, quiero que las restricciones de cantidad de oficios activos en mi perfil se ajusten automáticamente según mi plan, disponiendo de hasta 2 oficios en Plan Estándar y oficios ilimitados en Plan Pro y Plan Max.

**Why this priority**: Es una regla de negocio estructural que diferencia directamente el servicio gratuito del premium e incentiva el pase a niveles de pago para profesionales multidisciplinarios.

**Independent Test**: En la gestión de perfil/oficios, intentar activar un 3er oficio bajo Plan Estándar y verificar el bloqueo con invitación a mejorar el plan; luego simular Plan Pro/Max y verificar que se puedan agregar 3 o más oficios sin limitación.

**Acceptance Scenarios**:

1. **Given** un profesional con Plan Estándar que ya tiene 2 oficios activos en su perfil, **When** intenta añadir o activar un tercer oficio, **Then** el sistema bloquea la acción e informa mediante un aviso visual que el Plan Estándar permite un máximo de 2 oficios activos, ofreciendo un enlace directo a "Elegí tu Plan Premium".
2. **Given** un profesional con Plan Pro o Plan Max, **When** accede a la gestión de oficios en su perfil, **Then** puede seleccionar, agregar y mantener activos 3 o más oficios sin ningún tope restrictivo.
3. **Given** un visitante en el paso de selección de oficios del registro de profesional, **When** selecciona 2 oficios, **Then** el resto de las opciones del catálogo se deshabilitan y se muestra el aviso "El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max".
4. **Given** un profesional autenticado con Plan Estándar y 2 oficios activos, **When** abre la gestión de oficios del perfil o del onboarding, **Then** el selector deshabilita los oficios adicionales, muestra el aviso del límite y el CTA "Elegí tu Plan Premium" hacia `/planes`.

---

### User Story 4 - Distintivos de Visibilidad e Insignia "Profesional PRO" (Priority: P2)

Como Profesional suscripto a Plan Pro o Plan Max, quiero exhibir la insignia distintiva "Profesional PRO" en mi perfil público y en las cotizaciones que envío a los clientes, para transmitir mayor confianza y destacar frente a otros prestadores.

**Why this priority**: Genera el valor de reputación y distinción visual buscado por los profesionales al pagar un plan superior.

**Independent Test**: Iniciar sesión como profesional con Plan Pro o Plan Max, consultar su propio perfil público y enviar una cotización de prueba, verificando la presencia visible de la insignia "Profesional PRO" y el trato prioritario en los listados.

**Acceptance Scenarios**:

1. **Given** un profesional con suscripción activa a Plan Pro o Plan Max, **When** un cliente visualiza su perfil público, su tarjeta de búsqueda o una cotización enviada por él, **Then** se exhibe de forma prominente la insignia "Profesional PRO".
2. **Given** un profesional con Plan Estándar, **When** se visualiza su perfil o cotización, **Then** no se exhibe ninguna insignia de distinción PRO.
3. **Given** búsquedas de profesionales en una zona y oficio, **When** se ordenan o ponderan los resultados, **Then** los profesionales con Plan Max obtienen la máxima prioridad de posicionamiento, seguidos por Plan Pro y luego Plan Estándar.

---

### User Story 5 - Esquema Diferenciado de Comisiones por Visita Técnica (Priority: P2)

Como Profesional que presupuesta visitas técnicas, quiero que la comisión retenida por la plataforma se calcule automáticamente en base a mi nivel de suscripción (10% en Estándar, 5% en Pro y 0% en Max), para percibir mayores ingresos netos por cada visita realizada.

**Why this priority**: Es el beneficio financiero directo más tangible para profesionales con alto volumen de visitas presupuestadas.

**Independent Test**: Crear una cotización que incluya visita técnica con costo desde cuentas con Plan Estándar, Plan Pro y Plan Max, corroborando que el desglose de comisión y el neto a percibir reflejen exactamente el 10%, 5% y 0% respectivamente.

**Acceptance Scenarios**:

1. **Given** un profesional con Plan Estándar que cotiza una visita técnica por $10.000, **When** el sistema calcula la comisión de plataforma, **Then** aplica la comisión estándar del 10% ($1.000 de retención, neto $9.000).
2. **Given** un profesional con Plan Pro que cotiza una visita técnica por $10.000, **When** el sistema calcula la comisión de plataforma, **Then** aplica la comisión reducida al 5% ($500 de retención, neto $9.500).
3. **Given** un profesional con Plan Max que cotiza una visita técnica por $10.000, **When** el sistema calcula la comisión de plataforma, **Then** aplica 0% de comisión (el profesional percibe el 100% del valor: $10.000).

---

### User Story 6 - Herramientas Exclusivas y Métricas para Plan Max (Priority: P2)

Como Profesional suscripto a Plan Max, quiero acceder a un panel exclusivo de métricas e insights de precios promedio de mi zona y contar con canal de soporte prioritario, para tomar decisiones comerciales informadas y resolver inquietudes con celeridad.

**Why this priority**: Agrega valor estratégico de alto nivel reservado para el tier superior de la plataforma.

**Independent Test**: Acceder con cuenta Plan Max y verificar la disponibilidad del panel de métricas de mercado (precios promedio por rubro/zona) y la opción de soporte prioritario; intentar ingresar con Plan Estándar o Pro y constatar que se muestre el bloqueo con invitación a "Hacete Max".

**Acceptance Scenarios**:

1. **Given** un profesional con Plan Max activo, **When** navega a su panel de control o a la sección de métricas, **Then** visualiza estadísticas de precios promedio de cotizaciones en su zona geográfica y oficio, junto con tendencias de demanda.
2. **Given** un profesional con Plan Max, **When** solicita asistencia o soporte técnico, **Then** su consulta es etiquetada y enrutada con prioridad máxima de atención.
3. **Given** un profesional con Plan Estándar o Pro, **When** intenta acceder al panel de métricas avanzadas, **Then** el frontend detecta el `403 PLAN_UPGRADE_REQUIRED` retornado por el backend y renderiza una vista de "acceso bloqueado" con preview informativo de la funcionalidad y CTA destacado "Hacete Max".

---

### User Story 7 - Cancelación de Renovación Automática y Reversión a Plan Estándar (Priority: P2)

Como Profesional suscripto a un plan pago (Pro o Max), quiero poder cancelar la renovación automática de mi suscripción en cualquier momento desde el menú Corona/Planes, manteniendo mis beneficios vigentes hasta que culmine el período abonado y retornando de forma segura a Plan Estándar conservando hasta 2 oficios activos.

**Why this priority**: Garantiza la transparencia, el control del usuario sobre sus finanzas y el cumplimiento de las buenas prácticas de contratación de servicios.

**Independent Test**: Desde la pantalla de planes con una suscripción Pro o Max activa, presionar "Cancelar renovación", confirmar la acción, verificar que se indique la fecha exacta de fin de ciclo manteniendo los beneficios hasta esa fecha, y comprobar la reversión a Plan Estándar una vez concluido el período.

**Acceptance Scenarios**:

1. **Given** un profesional con suscripción activa a Plan Pro o Plan Max, **When** accede a la gestión de su suscripción y elige "Cancelar renovación automática", **Then** el sistema solicita una confirmación clara detallando que mantendrá sus beneficios vigentes hasta el final del ciclo facturado.
2. **Given** la confirmación de cancelación de renovación, **When** el sistema registra la baja del cobro recurrente, **Then** el estado de la suscripción cambia a "Cancelada (Vigente hasta [Fecha])", impidiendo cobros futuros automáticos.
3. **Given** un profesional cuyo período pago ha finalizado y tenía más de 2 oficios activos, **When** la cuenta revierte automáticamente a Plan Estándar, **Then** el sistema mantiene como activos un máximo de 2 oficios (los dos principales o más antiguos) y deja en estado pausado los restantes, notificando al usuario para que pueda administrarlos.

---

### Edge Cases

- **Fallo en cobro de renovación recurrente**: Si el cargo automático mensual/anual fracasa al inicio de un nuevo ciclo, el sistema otorga un período de gracia configurable (ej. 48-72 hs) con aviso urgente al profesional antes de revertir su cuenta a Plan Estándar.
- **Intento de suscripción al plan ya activo**: El botón de la tarjeta del plan actual permanece siempre en estado "Tu Plan Actual" (deshabilitado), impidiendo transacciones redundantes.
- **Cambio de Plan Pro a Plan Max (Upgrade)**: Al mejorar de Pro a Max durante un ciclo vigente, el sistema calcula el prorrateo del tiempo restante o inicia el nuevo período ajustando el cobro según las reglas comerciales de la plataforma.
- **Cambio de Plan Max a Plan Pro (Downgrade)**: Al solicitar cambiar de Max a Pro, el cambio se programa para hacerse efectivo al término del período facturado de Max, evitando pérdidas de valor ya abonado.
- **Pérdida de conectividad durante el checkout**: Si se corta la conexión durante la confirmación del pago, el frontend implementa validación del estado de la transacción para evitar cobros dobles y muestra el estado real al reconectar.
- **Acceso por parte de un usuario con rol Cliente o Administrador**: Si un usuario no profesional ingresa a la ruta `/planes`, la aplicación muestra un mensaje contextual indicando que los Planes Premium son exclusivos para profesionales prestadores de servicios, con opción de postularse como profesional.
- **Plan Estándar sin fechas de facturación**: Cuando el backend retorna `billingCycle: null`, `endDate: null` y `nextBillingDate: null` para el Plan Estándar, la UI omite completamente la sección de fechas y no muestra textos de vencimiento ni ciclo. Es el estado normal esperado para un profesional que nunca contrató un plan pago.
- **Límite de oficios desactualizado en pantalla**: Si el plan del profesional cambió entre la carga de la pantalla de oficios y el guardado (por ejemplo, una degradación a Plan Estándar por fin de ciclo), el backend responde `409` con `error: "SUBSCRIPTION_LIMIT_EXCEEDED"`. La UI muestra el motivo junto al selector, conserva lo que el usuario había elegido y refresca el estado de la suscripción para reflejar el nuevo tope.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE proveer un punto de acceso directo a "Planes Premium" identificado con el ícono de corona en la barra de navegación del **layout de dashboard** (el layout interno para profesionales autenticados, independiente del Header/Footer público). La ruta correspondiente debe registrarse en `App.tsx` y el acceso debe ser visible exclusivamente para usuarios con rol `PROFESIONAL`.
- **FR-002**: La pantalla de planes DEBE obtener los datos del catálogo de planes (nombres, precios mensuales y anuales, y los valores/flags de beneficios) desde el endpoint `GET /api/v1/subscriptions/plans` del backend, mostrando los valores reales retornados (Plan Estándar $0/mes, Plan Pro $4.999/mes, Plan Max $9.999/mes). Los beneficios de cada tarjeta se derivan de los campos del catálogo (`maxTrades`, `visitCommissionDiscountPct`, `searchPriorityWeight`, `hasEarlyAlerts`, `hasUrgentPriority`, `hasMetricsDashboard`): el límite de oficios se muestra como "Hasta 2 oficios activos" cuando `maxTrades` es numérico y como "Oficios ilimitados" cuando es `null`. No se permiten precios ni listas de beneficios hardcodeadas en el frontend. La maquetación visual debe respetar el prototipo provisto (`docs/ui-reference/planes.jpg`).
- **FR-003**: La pantalla DEBE incluir un alternador interactivo entre facturación "Mensual" y "Anual (Ahorrá 20%)", recalculando dinámicamente los importes exhibidos con el descuento aplicado.
- **FR-004**: El sistema DEBE identificar e indicar inequívocamente cuál es el plan actualmente activo del profesional consultando `GET /api/v1/professionals/me/subscription`, mostrando el botón "Tu Plan Actual" inactivo en la tarjeta del plan activo. Para el Plan Estándar, los campos `endDate`, `billingCycle` y `nextBillingDate` pueden ser `null`; en ese caso la UI omite completamente la sección de fechas y ciclo de facturación.
- **FR-005**: El sistema DEBE permitir a los profesionales contratar o cambiar su suscripción a Plan Pro o Plan Max a través de un formulario de checkout que presenta las opciones de medio de pago en términos comprensibles para el usuario ("Tarjeta de crédito/débito" y "Billetera virtual"). La capa de servicio del frontend mapea internamente la selección al código técnico simulado requerido por el backend (`APRO` para tarjeta, `WALLET` para billetera) enviando `POST /api/v1/professionals/me/subscription/checkout`. La operación se completa con notificación inmediata de éxito (con referencia de transacción) o error (con motivo del rechazo).
- **FR-006**: En Plan Estándar, el sistema DEBE limitar la cantidad de oficios activos a un máximo de 2 tanto en el registro de profesional (`POST /api/v1/register/professional` y `POST /api/v1/register/professional/google`) como en la gestión posterior del perfil y el onboarding (`PUT /api/v1/professionals/me/trades`). En el registro, donde el backend valida siempre contra el Plan Estándar, la UI deshabilita las opciones restantes al alcanzar 2 oficios seleccionados y muestra el aviso "El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max", sin CTA navegable a `/planes` porque el usuario todavía no tiene sesión.
- **FR-007**: En Plan Pro y Plan Max, el sistema DEBE desbloquear la selección, carga y gestión ilimitada de oficios activos en el perfil profesional.
- **FR-008**: El sistema DEBE incorporar la insignia visual "Profesional PRO" en el perfil público, tarjeta de resultados y cotizaciones de los profesionales suscriptos a Plan Pro o Plan Max.
- **FR-009**: El sistema DEBE otorgar prioridad de visualización en los resultados de búsqueda de zona y oficio a los profesionales según su plan: máxima prioridad a Plan Max, seguido de Plan Pro sobre Plan Estándar.
- **FR-010**: El sistema DEBE calcular el esquema diferenciado de comisiones sobre visitas técnicas cotizadas: 10% para Plan Estándar, 5% para Plan Pro y 0% (sin comisión) para Plan Max, reflejando el neto correspondiente en las cotizaciones y liquidaciones.
- **FR-011**: Los profesionales suscriptores de Plan Max DEBEN tener acceso a un panel de métricas e insights de precios promedio de cotizaciones por zona y rubro (`GET /api/v1/professionals/me/metrics`), así como canal de atención/soporte prioritario. La opción de acceso al panel de métricas se muestra en la UI a todos los profesionales; al acceder sin Plan Max activo, el frontend interpreta el `403 PLAN_UPGRADE_REQUIRED` retornado por el backend y renderiza una vista de "acceso bloqueado" con preview informativo de la funcionalidad y CTA destacado "Hacete Max".
- **FR-012**: El sistema DEBE habilitar la cancelación de la renovación automática de la suscripción en cualquier momento a través de la gestión del menú Corona/Planes.
- **FR-013**: Al cancelarse la renovación automática, el sistema DEBE preservar los beneficios y nivel del plan hasta la finalización del período ya facturado.
- **FR-014**: Al finalizar el período pago sin renovación, el sistema DEBE revertir automáticamente la cuenta a Plan Estándar, conservando hasta un máximo de 2 oficios activos y pasando el resto a estado inactivo/pausado.
- **FR-015**: En la gestión de oficios del perfil y del onboarding (profesional autenticado), el sistema DEBE bloquear preventivamente la selección por encima de `maxTrades` usando los valores `maxTrades` y `activeTradesCount` de `GET /api/v1/professionals/me/subscription`, deshabilitando los oficios restantes y mostrando el aviso del límite junto con el CTA "Elegí tu Plan Premium" hacia `/planes`. Las superficies alcanzadas son el formulario de edición de perfil (`ProfessionalProfileEditForm`), el onboarding (`OnboardingFlow`) y el registro de profesional (`ProfessionalRegistrationFlow`, con el tope fijo de 2 del Plan Estándar y sin CTA). El límite aplica también cuando el cambio de oficios exige firmar una nueva declaración jurada: la validación de la declaración y el tope del plan se evalúan antes de persistir, de modo que un rechazo no modifica los oficios ni registra la nueva firma. Además DEBE manejar el `409` con `error: "SUBSCRIPTION_LIMIT_EXCEEDED"` como red de seguridad cuando el estado del plan cambió entre la carga de la pantalla y el guardado, mostrando el campo `message` retornado por el backend tal cual (sin reescribirlo) asociado al selector de oficios, conservando la selección realizada para que el usuario pueda corregirla y refrescando el estado de la suscripción. El CTA "Elegí tu Plan Premium" hacia `/planes` se muestra solo en contextos autenticados (perfil y onboarding); en el registro el error se muestra asociado al campo de oficios sin CTA.

### Key Entities *(include if feature involves data)*

- **SubscriptionPlan**: Representa la definición de un nivel de plan. Atributos: `id` (STANDARD, PRO, MAX), `nombre`, `precioMensual`, `precioAnual`, `descuentoAnualPorcentaje`, `limiteOficios` (numérico o ilimitado), `comisionVisitaPorcentaje` (10%, 5%, 0%), `insigniaPro` (booleano), `prioridadBusqueda` (básica, media, máxima), `accesoMetricas` (booleano), `soportePrioritario` (booleano).
- **ProfessionalSubscription**: Representa la suscripción activa o histórica del profesional. Atributos: `id`, `profesionalId`, `planId`, `modalidadFacturacion` (MENSUAL, ANUAL), `estado` (ACTIVA, CANCELADA_PENDIENTE_EXPIRACION, EXPIRADA), `fechaInicio`, `fechaProximaFacturacion`, `fechaExpiracion`, `renovacionAutomatica` (booleano), `medioPagoRegistrado`.
- **MarketInsights**: Representa las estadísticas y métricas accesibles para Plan Max. Atributos: `oficioId`, `zonaId`, `precioPromedioVisita`, `precioPromedioCotizacion`, `volumenSolicitudesMes`, `rangoPrecios` (mínimo, medio, máximo).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de los profesionales pueden consultar la comparativa de planes desde el menú Corona y comprender su plan actual en menos de 5 segundos tras la carga de la vista.
- **SC-002**: El cambio entre modalidad de facturación mensual y anual actualiza los importes instantáneamente (en menos de 100 ms) sin recargar la página.
- **SC-003**: El proceso de selección de plan y confirmación de pago se completa en un máximo de 3 pasos claros (selección de plan/modalidad, selección/carga de medio de pago, confirmación).
- **SC-004**: La restricción de 2 oficios en Plan Estándar y el desbloqueo ilimitado en Plan Pro/Max se aplican de forma inmediata sin inconsistencias en el 100% de los perfiles.
- **SC-005**: El cálculo de comisión en cotizaciones con visita técnica refleja con exactitud matemática el 10% (Estándar), 5% (Pro) o 0% (Max) en el 100% de los presupuestos emitidos.
- **SC-006**: La cancelación de la renovación automática se realiza en 2 clics con notificación clara de la fecha de caducidad de los beneficios vigentes.

## Assumptions

- Los precios de los planes se obtienen dinámicamente del backend (`GET /api/v1/subscriptions/plans`). Los valores de referencia son: Plan Estándar $0/mes, Plan Pro $4.999/mes ($49.990/anual), Plan Max $9.999/mes ($99.990/anual). El prototipo visual (`planes.jpg`) define únicamente la maquetación y estructura visual, no los valores finales de precio.
- Las pasarelas de pago y billeteras virtuales admiten pagos recurrentes o suscripciones con tokenización de medios de pago.
- En caso de degradación a Plan Estándar con más de 2 oficios activos, se preservan como activos los 2 primeros oficios registrados o de mayor antigüedad/actividad, quedando los restantes en estado inactivo hasta que el usuario decida modificarlos o suscribirse nuevamente.
- La insignia "Profesional PRO" es visible para los clientes en todas las superficies de contacto (perfil público, resultados de búsqueda y cotizaciones).
- El acceso a las funcionalidades y rutas de suscripción premium está estrictamente reservado a usuarios con rol `PROFESIONAL`.
- El ícono de corona (acceso a Planes Premium) se integra en el layout del dashboard (navegación interna para profesionales autenticados), no en el Header/Footer público. La ruta se registra en `App.tsx` bajo el layout de dashboard con `allowedRoles: ['PROFESIONAL']`.
- El backend es la capa de seguridad real del límite de oficios: `POST /api/v1/register/professional`, `POST /api/v1/register/professional/google` y `PUT /api/v1/professionals/me/trades` validan el tope del plan y responden `409 Conflict` con body `{ "error": "SUBSCRIPTION_LIMIT_EXCEEDED", "message": "El <Plan> permite un máximo de <N> oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados." }`. En el registro el plan evaluado es siempre el Plan Estándar (máximo 2 oficios), porque el usuario todavía no tiene suscripción. El bloqueo preventivo en la UI es el mecanismo UX, no el control de seguridad.
