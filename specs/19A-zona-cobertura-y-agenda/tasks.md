# Tasks: US 19A — Zona de Cobertura, Agenda Semanal del Profesional y Distancia en Solicitudes

**Branch**: `feature/us-19-configuracion-de-zonas-de-cobertura-y-agenda-del-profesional`  
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)  

## Guidelines de Implementación
- Reutilizar columnas preexistentes: `coverage_latitude`, `coverage_longitude`, `coverage_radius_km` en `professionals`, y `service_latitude`, `service_longitude` en `service_requests`.
- Reutilizar flags existentes: `accepts_urgent` en `professionals` y migrar `is_urgent` en `service_requests`.
- No modificar código ni ejecutar comandos destructivos fuera de las tareas asignadas.

---

## Phase 1: Base de Datos y Modelo de Entidades (Backend)

- [x] **T001** Crear migración Flyway `V108__schedule_and_urgent_request.sql` en `altoque_backend/src/main/resources/db/migration/`:
  - Agregar columna `is_urgent BOOLEAN NOT NULL DEFAULT FALSE` e índice condicional sobre `service_requests`.
  - Crear tabla `professional_schedules` con columnas (`id`, `professional_id`, `day_of_week`, `start_time`, `end_time`, `created_at`, `updated_at`), FK hacia `professionals`, y checks de validación (`start_time < end_time` y valores permitidos para `day_of_week`).
- [x] **T002** [P] Crear la entidad JPA `ProfessionalSchedule` en `altoque_backend/src/main/java/com/altoque/backend/entity/ProfessionalSchedule.java` mapeando campos `DayOfWeek`, `LocalTime startTime`, `LocalTime endTime` y relación `@ManyToOne` hacia `Professional`.
- [x] **T003** [P] Actualizar la entidad `Professional` en `altoque_backend/src/main/java/com/altoque/backend/entity/Professional.java` agregando la colección `@OneToMany(mappedBy = "professional", cascade = CascadeType.ALL, orphanRemoval = true)` para `schedules`.
- [x] **T004** [P] Actualizar la entidad `ServiceRequest` en `altoque_backend/src/main/java/com/altoque/backend/entity/ServiceRequest.java` agregando el atributo `isUrgent` (boolean).
- [x] **T005** Crear el repositorio Spring Data JPA `ProfessionalScheduleRepository` en `altoque_backend/src/main/java/com/altoque/backend/repository/ProfessionalScheduleRepository.java`.

---

## Phase 2: Cobertura Geográfica y Agenda Semanal (Backend)

- [x] **T006** [P] Extender el DTO `UpdateProfessionalProfileRequest` en `altoque_backend/src/main/java/com/altoque/backend/dto/request/UpdateProfessionalProfileRequest.java` incorporando `coverage_latitude`, `coverage_longitude` y `coverage_radius_km` con validaciones de rango.
- [x] **T007** [P] Extender `ProfessionalProfileResponse` en `altoque_backend/src/main/java/com/altoque/backend/dto/response/ProfessionalProfileResponse.java` para exponer `coverageLatitude`, `coverageLongitude` y `coverageRadiusKm`.
- [x] **T008** Actualizar `ProfessionalProfileServiceImpl` en `altoque_backend/src/main/java/com/altoque/backend/service/impl/ProfessionalProfileServiceImpl.java`:
  - Validar que si `coverage_radius_km` no es nulo, `coverage_latitude` y `coverage_longitude` sean obligatorios.
  - Persistir las coordenadas y el radio en el perfil del profesional.
- [x] **T009** [P] Crear DTOs para la agenda en `altoque_backend/src/main/java/com/altoque/backend/dto/`:
  - `ScheduleSlotDTO` con `dayOfWeek`, `startTime` y `endTime`.
  - `UpdateScheduleRequest` con lista de `ScheduleSlotDTO`.
  - `ScheduleResponseDTO` para la respuesta estructurada.
- [x] **T010** [P] Implementar la utilidad de validación `ScheduleValidator` en `altoque_backend/src/main/java/com/altoque/backend/service/util/ScheduleValidator.java` para validar que `startTime < endTime` y que no existan intervalos solapados para el mismo día de la semana.
- [x] **T011** Crear servicio `ProfessionalScheduleService` e implementación `ProfessionalScheduleServiceImpl` en `altoque_backend/src/main/java/com/altoque/backend/service/impl/ProfessionalScheduleServiceImpl.java` para consultar y reemplazar atómicamente los slots de la agenda del profesional autenticado.
- [x] **T012** Implementar el controlador `ProfessionalScheduleController` en `altoque_backend/src/main/java/com/altoque/backend/controller/ProfessionalScheduleController.java` con endpoints `GET` y `PUT` bajo `/api/v1/professionals/me/schedule` con autorización por rol `PROFESSIONAL`.

---

## Phase 3: Feed con Distancia y Alertas de Solicitudes Urgentes (Backend)

- [x] **T013** Implementar clase de utilidad `HaversineCalculator` en `altoque_backend/src/main/java/com/altoque/backend/service/util/HaversineCalculator.java` para el cálculo en Java de distancias geodésicas y redondeo a un decimal.
- [x] **T014** Actualizar `ServiceRequestRepository` en `altoque_backend/src/main/java/com/altoque/backend/repository/ServiceRequestRepository.java` adaptando las consultas nativas de visibilidad (`findVisibleForProfessional`):
  - Permitir que cuando `coverage_radius_km` sea nulo, la condición de radio máximo se omita o no restrinja los resultados, calculando de todas formas `distanceKm`.
- [x] **T015** Actualizar `ProfessionalServiceRequestServiceImpl` en `altoque_backend/src/main/java/com/altoque/backend/service/impl/ProfessionalServiceRequestServiceImpl.java`:
  - Ajustar `requireValidCoverage` para admitir `radiusKm == null` (modo sin filtro estricto de distancia).
  - Asegurar la exposición de `distanceKm` formateado a un decimal en los DTOs de salida.
- [x] **T016** Extender la interfaz `EmailService` en `altoque_backend/src/main/java/com/altoque/backend/service/EmailService.java` y su implementación `EmailServiceImpl` con el método `sendUrgentRequestNotification(...)`.
- [x] **T017** Crear el evento de aplicación `UrgentServiceRequestCreatedEvent` en `altoque_backend/src/main/java/com/altoque/backend/event/` y su listener asíncrono `UrgentServiceRequestListener` en `altoque_backend/src/main/java/com/altoque/backend/listener/`:
  - Evaluar profesionales candidatos (activos, oficio declarado, `accepts_urgent = true`, dentro del radio si existe, y dentro del horario de atención según `professional_schedules`).
  - Disparar el envío de correos vía `EmailService`.
- [x] **T018** Actualizar la creación de solicitudes en `ServiceRequestServiceImpl` (`altoque_backend/src/main/java/com/altoque/backend/service/impl/ServiceRequestServiceImpl.java`) para soportar `is_urgent` en el request y publicar el evento `UrgentServiceRequestCreatedEvent` cuando corresponda.

---

## Phase 4: UI de Cobertura, Agenda y Feed con Distancia (Frontend)

- [x] **T019** Crear el hook reutilizable `useGeolocation` en `altoque_frontend/src/hooks/useGeolocation.ts` para invocar la Geolocation API del navegador, gestionar estados de carga/permiso y devolver `latitude`, `longitude` o error.
- [x] **T020** Actualizar la sección de configuración de perfil del profesional en `altoque_frontend/src/pages/` o `altoque_frontend/src/components/profile/`:
  - Añadir botón "Obtener mi ubicación actual" que capture coordenadas con `useGeolocation`.
  - Desplegar coordenadas numéricas en modo solo lectura.
  - Añadir input para radio en kilómetros opcional y descripción textual de zona (`coverage_zone`).
- [x] **T021** Crear componente `WeeklyScheduleEditor` en `altoque_frontend/src/components/profile/WeeklyScheduleEditor.tsx` para configurar días de la semana y rangos horarios:
  - Inputs de hora de inicio y fin (`<input type="time">`).
  - Validación en cliente de solapamientos e intervalos invertidos.
  - Switch/toggle de "Disponibilidad 24/7 (sin restricciones)".
- [x] **T022** Actualizar el servicio de API `professionalService.ts` en `altoque_frontend/src/services/` para interactuar con los endpoints de cobertura y de agenda (`GET`/`PUT` `/api/v1/professionals/me/schedule`).
- [x] **T023** Actualizar el panel/feed de solicitudes del profesional en `altoque_frontend/src/pages/` / componentes de solicitudes:
  - Renderizar badge de distancia (ej. "A 4.5 km") en cada tarjeta de solicitud.
  - Destacar visualmente las solicitudes urgentes con badge "URGENTE".

---

## Phase 5: Testing y Verificación Automatizada

- [x] **T024** [P] Crear tests unitarios en `altoque_backend/src/test/java/com/altoque/backend/service/util/ScheduleValidatorTest.java` verificando casos válidos, horas invertidas y solapamientos.
- [x] **T025** [P] Crear tests unitarios en `altoque_backend/src/test/java/com/altoque/backend/service/util/HaversineCalculatorTest.java` para validar el cálculo numérico y redondeo de distancias.
- [x] **T026** [P] Crear test de integración WebMvc `ProfessionalScheduleControllerTest` en `altoque_backend/src/test/java/com/altoque/backend/controller/` verificando control de acceso y respuestas 200/400.
- [x] **T027** Crear test de integración completo `UrgentRequestNotificationIT` en `altoque_backend/src/test/java/com/altoque/backend/integration/` comprobando el flujo completo de publicación de solicitud urgente, filtrado de agenda y simulación de envío de correo.
- [x] **T028** [P] Crear tests unitarios en frontend con Vitest para `useGeolocation` y `WeeklyScheduleEditor` en `altoque_frontend/src/`.
