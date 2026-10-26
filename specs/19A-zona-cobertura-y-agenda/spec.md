# Feature Specification: US 19A — Zona de Cobertura, Agenda Semanal del Profesional y Distancia en Solicitudes

**Feature Branch**: `feature/us-19-configuracion-de-zonas-de-cobertura-y-agenda-del-profesional`  
**Created**: 2026-10-26  
**Status**: Draft  
**Target Repositories**: `altoque_backend` / `altoque_frontend`  

---

## Contexto y Análisis del Estado del Código

A partir de la inspección de solo lectura del backend (`altoque_backend`):
1. **Columnas de Georreferenciación Existentes (Flyway V107)**:
   - `professionals`: `coverage_latitude` (`DOUBLE PRECISION`), `coverage_longitude` (`DOUBLE PRECISION`), `coverage_radius_km` (`DOUBLE PRECISION`). Mapeadas en `Professional.java`.
   - `service_requests`: `service_latitude` (`DOUBLE PRECISION`), `service_longitude` (`DOUBLE PRECISION`). Mapeadas en `ServiceRequest.java`.
2. **Flags de Urgencia**:
   - `professionals.accepts_urgent` (`BOOLEAN NOT NULL DEFAULT FALSE` creado en V106, presente en `Professional.java` y expuesto en `UpdateProfessionalProfileRequest.java`).
   - `service_requests`: actualmente no posee columna `is_urgent`. Se requiere incorporar `is_urgent BOOLEAN NOT NULL DEFAULT FALSE` en la entidad y esquema de base de datos para distinguir solicitudes urgentes.
3. **Zona Descriptiva**:
   - Coexiste en `professionals.address` (expuesta como `coverage_zone` en DTOs y mapeada en `ProfessionalProfileServiceImpl.java`).
4. **Cálculo de Distancia y Feed Actual (US-4A)**:
   - `ProfessionalServiceRequestServiceImpl.java` y `ServiceRequestRepository.java` ya calculan la distancia geodésica mediante Haversine en la base de datos para solicitudes con `status IN ('OPEN', 'IN_QUOTATION')`. La fórmula Haversine en Java debe complementar esta lógica para casos de cálculo en servicio y notificaciones.
5. **Servicio de Correo**:
   - `EmailService.java` hoy solo expone `sendVerificationEmail(...)`. Requiere extenderse con un método para el envío de notificaciones de solicitudes urgentes compatibles (`sendUrgentRequestNotification(...)`).

---

## User Scenarios & Testing

### User Story 1 - Configuración de Ubicación Central y Radio de Cobertura (Priority: P1)

Como Profesional autenticado, quiero capturar mi ubicación geográfica actual desde el navegador y opcionalmente definir un radio de atención en kilómetros, junto con una descripción textual de mi zona, para delimitar geográficamente las solicitudes que recibo.

**Why this priority**: Es la base logística indispensable para el cálculo de distancia y filtrado territorial del feed.

**Independent Test**: Modificar el perfil profesional enviando coordenadas geográficas válidas y un radio numérico, verificando la persistencia y la respuesta consolidada en `GET /api/professionals/{id}` y en el perfil propio.

**Acceptance Scenarios**:
1. **Given** un Profesional autenticado en el frontend, **When** presiona el botón "Obtener mi ubicación actual" y autoriza el permiso del navegador, **Then** la Geolocation API obtiene latitud y longitud, el frontend las bloquea contra edición manual y las envía al backend en el payload de actualización.
2. **Given** un Profesional que envía `coverage_latitude` y `coverage_longitude` válidas y un `coverage_radius_km` de 15.0, **When** se procesa la solicitud, **Then** el sistema actualiza las columnas correspondientes en `professionals`, manteniendo la zona descriptiva de texto (`coverage_zone`).
3. **Given** un Profesional que envía un radio numérico (`coverage_radius_km > 0`) pero omite las coordenadas geográficas (o son nulas), **When** se envía la solicitud, **Then** el backend responde `400 Bad Request` indicando que un radio de cobertura requiere obligatoriamente una ubicación central definida.
4. **Given** un Profesional que envía coordenadas válidas pero define `coverage_radius_km = null`, **When** se guarda la configuración, **Then** el backend persiste las coordenadas sin radio, lo que desactiva el filtro restrictivo de radio (atiende sin límite geográfico estricto, pero calcula y muestra la distancia relativa).
5. **Given** un Profesional que ingresa valores inválidos (latitud fuera de [-90, 90], longitud fuera de [-180, 180], o radio `<= 0`), **When** se envía la petición, **Then** el backend rechaza la actualización con `400 Bad Request`.

---

### User Story 2 - Configuración y Validación de Agenda Semanal (Priority: P1)

Como Profesional autenticado, quiero configurar mis días de atención y los rangos horarios en que estoy disponible, para que los clientes y el sistema conozcan mi ventana operativa y solo me alerten cuando estoy en servicio.

**Why this priority**: Evita que el profesional reciba alertas o solicitudes cuando se encuentra fuera de servicio y formaliza su disponibilidad semanal.

**Independent Test**: Configurar una agenda para múltiples días de la semana con múltiples franjas horarias por día; verificar persistencia, detección y rechazo de solapamientos horarios o rangos invertidos.

**Acceptance Scenarios**:
1. **Given** un Profesional autenticado, **When** define para el día "LUNES" dos franjas: 08:00 a 12:00 y 14:00 a 18:00, **Then** el sistema valida que inicio < fin y que no hay solapamiento, persistiendo la agenda asociada al profesional.
2. **Given** un Profesional que intenta cargar una franja horaria donde la hora de inicio es igual o posterior a la hora de fin (ej. 15:00 a 14:00 o 10:00 a 10:00), **When** envía la configuración, **Then** el backend responde `400 Bad Request` indicando "La hora de inicio debe ser anterior a la hora de fin".
3. **Given** un Profesional que intenta cargar dos franjas que se solapan para el mismo día (ej. 09:00 a 13:00 y 12:00 a 16:00), **When** envía la configuración, **Then** el backend responde `400 Bad Request` indicando "Existen franjas horarias superpuestas para el día especificado".
4. **Given** un Profesional que elimina todas sus franjas horarias o no configura ninguna, **When** se consulta su disponibilidad o se procesa una solicitud, **Then** el sistema asume "disponibilidad total por defecto" (24/7).
5. **Given** un Profesional que envía un día de la semana no válido (fuera de MONDAY..SUNDAY), **When** envía el payload, **Then** el sistema rechaza la solicitud con `400 Bad Request`.

---

### User Story 3 - Visualización de Distancia en el Feed de Solicitudes (Priority: P2)

Como Profesional en su panel de solicitudes, quiero ver la distancia exacta en kilómetros en línea recta hasta la ubicación de cada solicitud de trabajo, para evaluar rápidamente los costos de traslado y conveniencia.

**Why this priority**: Optimiza la toma de decisiones del profesional sin obligarlo a calcular manualmente distancias o buscar direcciones externas.

**Independent Test**: Publicar solicitudes con distintas coordenadas geográficas; verificar que el listado del profesional expone el valor `distance_km` redondeado a un decimal y formateado (ej. "a 4.5 km").

**Acceptance Scenarios**:
1. **Given** un Profesional con ubicación central (-34.6037, -58.3816) y una solicitud activa con coordenadas (-34.6200, -58.3900), **When** el profesional consulta su feed (`GET /api/v1/professionals/me/service-requests`), **Then** la solicitud incluye el campo `distance_km: 2.0` (calculado mediante Haversine y redondeado a un decimal).
2. **Given** un Profesional con radio configurado de 5 km y dos solicitudes compatibles con su oficio (una a 3.2 km y otra a 7.8 km), **When** consulta el feed, **Then** solo aparece listada la solicitud ubicada a 3.2 km.
3. **Given** un Profesional sin radio de cobertura (`coverage_radius_km == null`), **When** consulta su feed, **Then** visualiza todas las solicitudes activas de sus oficios independientemente de la distancia, y cada una con su distancia en km calculada respecto a su centro.
4. **Given** una solicitud que no posee coordenadas registradas (`service_latitude == null`), **When** se lista para un profesional con radio nulo, **Then** el campo de distancia retorna `null` y el frontend muestra la zona textual (`service_location`) sin kilometraje.

---

### User Story 4 - Alerta Automática por Correo de Solicitudes Urgentes (Priority: P2)

Como Profesional que acepta urgencias y tiene agenda activa, quiero recibir un correo electrónico inmediato cuando un cliente publique una solicitud urgente dentro de mi zona y durante mi horario de atención, para postularme o responder rápidamente.

**Why this priority**: Los trabajos urgentes demandan atención inmediata; la notificación proactiva por email asegura que el profesional se entere al instante sin tener el feed abierto constantemente.

**Independent Test**: Publicar una solicitud con `is_urgent = true`; simular horas dentro y fuera de la agenda del profesional y verificar el disparo o supresión del correo electrónico.

**Acceptance Scenarios**:
1. **Given** un Profesional con `accepts_urgent = true`, ubicación central y radio de 10 km, con agenda configurada para el día actual y hora actual activa, **When** un cliente publica una solicitud con `is_urgent = true` a 4 km de distancia correspondiente al oficio del profesional, **Then** el sistema envía de forma asíncrona un correo de alerta mediante `EmailService` detallando título, oficio, zona y distancia.
2. **Given** el mismo Profesional del escenario anterior, **When** la solicitud urgente se publica en un horario fuera de sus franjas de atención de la agenda semanal, **Then** el sistema NO envía notificación por correo.
3. **Given** un Profesional con `accepts_urgent = false`, **When** se publica una solicitud urgente dentro de su zona y horario, **Then** el sistema NO le envía notificación.
4. **Given** un Profesional que no configuró agenda semanal (disponibilidad total por defecto), con `accepts_urgent = true` y dentro del radio, **When** ingresa una solicitud urgente, **Then** recibe la notificación por correo a cualquier hora.
5. **Given** un Profesional cuya distancia a la solicitud supera su radio configurado, **When** ingresa una solicitud urgente, **Then** el sistema NO le envía correo.

---

## Edge Cases

- **Pérdida o denegación de geolocalización en frontend**: Si el profesional niega el permiso del navegador, el frontend muestra un mensaje explicativo y no puede fijar nuevas coordenadas numéricas; las coordenadas previamente guardadas se mantienen inalteradas.
- **Coordenadas polares o extremas**: Latitudes de exactamente ±90.0 o longitudes de ±180.0 deben ser aceptadas y procesadas correctamente por la función trigonométrica de Haversine sin división por cero ni overflow.
- **Franjas consecutivas contiguas**: Si un profesional carga una franja de 08:00 a 12:00 y otra de 12:00 a 16:00, se considera válido (el fin de una coincide con el inicio de la siguiente sin solapamiento interior).
- **Cambio de huso horario**: La comparación de la agenda semanal para alertas de urgencia se evalúa contra la zona horaria del sistema de la aplicación (`America/Argentina/Buenos_Aires` o el reloj UTC configurado).

---

## Requirements

### Functional Requirements

- **FR-001**: El sistema DEBE permitir al Profesional autenticado actualizar su ubicación central (`coverage_latitude`, `coverage_longitude`), su radio de cobertura (`coverage_radius_km`) y su zona textual descriptiva (`coverage_zone`).
- **FR-002**: Si `coverage_radius_km` tiene un valor numérico, el sistema DEBE exigir que `coverage_latitude` y `coverage_longitude` no sean nulos.
- **FR-003**: El sistema DEBE validar que `coverage_latitude` esté en el rango [-90.0, 90.0], `coverage_longitude` en [-180.0, 180.0], y `coverage_radius_km > 0` (o nulo).
- **FR-004**: El sistema DEBE proveer endpoints para consultar y actualizar la agenda semanal del profesional, modelada como una lista de franjas horarias con: día de la semana (`day_of_week`), hora de inicio (`start_time`, formato `HH:mm`) y hora de fin (`end_time`, formato `HH:mm`).
- **FR-005**: El sistema DEBE validar que para cada franja `start_time < end_time` y que no existan intervalos solapados para el mismo día de la semana.
- **FR-006**: Si un profesional no tiene franjas horarias asociadas en su agenda, el sistema DEBE tratar su disponibilidad operativa como ininterrumpida (24/7).
- **FR-007**: El sistema DEBE incorporar el atributo `is_urgent` (booleano, por defecto `false`) en las solicitudes de servicio (`service_requests`).
- **FR-008**: Al listar solicitudes visibles en el feed del profesional (`GET /api/v1/professionals/me/service-requests`), si el profesional tiene `coverage_radius_km` definido, el sistema DEBE filtrar excluyendo toda solicitud cuya distancia geodésica sea mayor al radio.
- **FR-009**: Si el profesional NO tiene `coverage_radius_km` definido (`null`), el sistema NO DEBE filtrar por distancia máxima, mostrando todas las solicitudes activas de sus oficios declarados.
- **FR-010**: El feed y el detalle de solicitudes para el profesional DEBEN exponer el campo `distance_km` con la distancia en línea recta calculada entre la ubicación del profesional y la de la solicitud, redondeada a un decimal (ej. `4.5`). Si la solicitud no tiene coordenadas, `distance_km` debe ser `null`.
- **FR-011**: Al crearse una solicitud con `is_urgent = true`, el sistema DEBE identificar a todos los profesionales que:
  1. Estén activos y verificados.
  2. Tengan declarado el oficio (`trade`) de la solicitud.
  3. Tengan `accepts_urgent = true`.
  4. Si tienen radio de cobertura, la distancia a la solicitud sea menor o igual a dicho radio.
  5. Si tienen agenda configurada, el momento actual de creación coincida con una franja de disponibilidad de su agenda para el día actual.
- **FR-012**: Para cada profesional que cumpla los criterios del requisito anterior, el sistema DEBE disparar de forma asíncrona un correo electrónico de alerta utilizando el servicio de email del sistema.

### Key Entities & Contracts

- **Professional (`professionals`)**:
  - Reutiliza: `coverage_latitude` (Double), `coverage_longitude` (Double), `coverage_radius_km` (Double), `accepts_urgent` (Boolean), `address` / `coverage_zone` (String).
- **ProfessionalSchedule (`professional_schedules`)**:
  - Nueva entidad y tabla: `id` (BIGSERIAL), `professional_id` (FK a professionals), `day_of_week` (VARCHAR(15) o ENUM: MONDAY a SUNDAY), `start_time` (TIME NOT NULL), `end_time` (TIME NOT NULL).
- **ServiceRequest (`service_requests`)**:
  - Reutiliza: `service_latitude` (Double), `service_longitude` (Double).
  - Nuevo campo: `is_urgent` (BOOLEAN NOT NULL DEFAULT FALSE).

### Formula de Cálculo de Distancia (Haversine)
$$d = 2 R \cdot \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1) \cos(\phi_2) \sin^2\left(\frac{\Delta \lambda}{2}\right)}\right)$$
Donde $R = 6371\text{ km}$, $\phi$ es la latitud en radianes y $\lambda$ es la longitud en radianes.

---

## Success Criteria

### Measurable Outcomes

- **SC-001**: El 100% de las coordenadas capturadas en el frontend provienen de la Geolocation API con consentimiento del usuario sin manipulación de inputs manuales de texto para lat/lng.
- **SC-002**: El cálculo de distancia geodésica entre coordenadas coincide con la fórmula de Haversine con un margen de error menor al 0.5% atribuible al redondeo esférico terrestre.
- **SC-003**: Cero (0) franjas horarias superpuestas o invertidas pueden ser persistidas en la agenda semanal de un profesional.
- **SC-004**: Los profesionales que configuran un radio de cobertura no reciben ni visualizan solicitudes fuera de dicho radio en su feed de oportunidades.
- **SC-005**: El 100% de las solicitudes marcadas como urgentes notifican por correo a los profesionales elegibles dentro del radio y horario operativo en menos de 5 segundos tras su publicación.

---

## Assumptions & Boundaries

- **Consentimiento del navegador**: El profesional debe autorizar el acceso a la ubicación en su navegador. Si se niega, no se pueden actualizar las coordenadas numéricas de cobertura.
- **Sin Geocodificación Inversa ni Mapas**: No se integran proveedores externos (Google Maps API, Mapbox, OpenStreetMap) para geocodificar direcciones a coordenadas ni mostrar mapas interactivos; la coordenada se toma directamente del dispositivo.
- **Sin PostGIS**: Las consultas espaciales y cálculos continúan resolviéndose mediante funciones trigonométricas estándar en SQL y Java sobre PostgreSQL nativo.
- **Disponibilidad por defecto**: La ausencia de registros en `professional_schedules` representa disponibilidad abierta (24 horas, todos los días).
