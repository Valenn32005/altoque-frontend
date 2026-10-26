# Implementation Plan: US 19A — Zona de Cobertura, Agenda Semanal del Profesional y Distancia en Solicitudes

**Branch**: `feature/us-19-configuracion-de-zonas-de-cobertura-y-agenda-del-profesional`  
**Date**: 2026-10-26  
**Spec**: [spec.md](./spec.md)  
**Status**: Ready for Tasks  

---

## 1. Summary

Implementar la captura y persistencia de la ubicación central del profesional (geolocalización del navegador) y su radio de cobertura opcional en kilómetros, la estructura y validación de su agenda semanal de atención (días y franjas horarias no superpuestas), la integración y visualización de distancias calculadas mediante Haversine en el feed de solicitudes, y el envío asíncrono de notificaciones por email para solicitudes marcadas como urgentes dentro del radio y horario operativo del profesional.

---

## 2. Technical Context & Baseline Architecture

*   **Lenguajes / Frameworks**:
    *   **Backend**: Java 17, Spring Boot 3.3.4, Spring Data JPA, Spring Security (JWT con Nimbus), Bean Validation, Flyway.
    *   **Frontend**: TypeScript, React 18, Vite, Tailwind CSS, React Hook Form / Zod, Lucide Icons.
*   **Base de Datos & Migraciones**:
    *   PostgreSQL 16 en producción/desarrollo; H2 (`MODE=PostgreSQL`) en tests de integración.
    *   Migración más reciente en `altoque_backend`: `V107__add_geolocation_stub_columns.sql`.
    *   **Próxima migración disponible**: `V108__schedule_and_urgent_request.sql`.
*   **Componentes Preexistentes Identificados**:
    *   Columnas existentes en `professionals` (V107): `coverage_latitude`, `coverage_longitude`, `coverage_radius_km`.
    *   Columnas existentes en `service_requests` (V107): `service_latitude`, `service_longitude`.
    *   Flag preexistente en `professionals` (V106): `accepts_urgent`.
    *   Endpoint y servicio de perfil: `PATCH /api/v1/professionals/me/profile`, `ProfessionalProfileServiceImpl.java`.
    *   Feed existente para profesionales: `GET /api/v1/professionals/me/service-requests`, `ProfessionalServiceRequestServiceImpl.java`.
    *   Servicio de email: `EmailService.java`.

---

## 3. Architecture & Data Model Changes

### 3.1. Migración de Base de Datos: `V108__schedule_and_urgent_request.sql`
1.  **Solicitudes Urgentes**:
    *   `ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN NOT NULL DEFAULT FALSE;`
    *   `CREATE INDEX IF NOT EXISTS idx_service_requests_urgent ON service_requests(is_urgent) WHERE is_urgent = true;`
2.  **Agenda Semanal del Profesional**:
    *   Crear tabla `professional_schedules`:
        ```sql
        CREATE TABLE IF NOT EXISTS professional_schedules (
            id BIGSERIAL PRIMARY KEY,
            professional_id BIGINT NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
            day_of_week VARCHAR(15) NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT now(),
            updated_at TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT chk_schedule_time_order CHECK (start_time < end_time),
            CONSTRAINT chk_schedule_day CHECK (day_of_week IN ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'))
        );
        CREATE INDEX IF NOT EXISTS idx_professional_schedules_prof ON professional_schedules(professional_id);
        ```

### 3.2. Entidades JPA
*   `ServiceRequest.java`: Agregar `@Column(name = "is_urgent", nullable = false) private boolean isUrgent = false;`.
*   `ProfessionalSchedule.java`: Nueva entidad JPA mapeando `professional_schedules`, con `DayOfWeek` (Java `java.time.DayOfWeek`), `LocalTime startTime`, `LocalTime endTime`.
*   `Professional.java`: Vínculo `@OneToMany(mappedBy = "professional", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfessionalSchedule> schedules = new ArrayList<>();`.

### 3.3. DTOs y Validación
*   Modificar `UpdateProfessionalProfileRequest.java`:
    *   Incorporar `coverage_latitude` (Double), `coverage_longitude` (Double), `coverage_radius_km` (Double).
    *   Validaciones Bean Validation: `@DecimalMin("-90.0") @DecimalMax("90.0") Double coverageLatitude`, `@DecimalMin("-180.0") @DecimalMax("180.0") Double coverageLongitude`, `@Positive Double coverageRadiusKm`.
*   Crear DTOs para la agenda:
    *   `ScheduleSlotDTO(DayOfWeek dayOfWeek, LocalTime startTime, LocalTime endTime)` con formato `@JsonFormat(pattern = "HH:mm")`.
    *   `UpdateScheduleRequest(List<ScheduleSlotDTO> slots)`.
    *   `ScheduleResponseDTO(List<ScheduleSlotDTO> slots)`.
*   Validador de Agenda (`ScheduleValidator`):
    *   Verifica que `startTime.isBefore(endTime)`.
    *   Agrupa por `dayOfWeek`, ordena por `startTime` y detecta solapamientos (`slot[i].endTime.isAfter(slot[i+1].startTime)`).

---

## 4. API Endpoints & Contracts

### 4.1. Cobertura Geográfica
*   Se canaliza a través de: `PATCH /api/v1/professionals/me/profile`.
    *   Valida: Si `coverage_radius_km` != null, `coverage_latitude` y `coverage_longitude` deben ser no nulos.
    *   Respuesta: `ProfessionalProfileResponse` enriquecido con `coverageLatitude`, `coverageLongitude`, `coverageRadiusKm`.

### 4.2. Agenda Semanal del Profesional
*   `GET /api/v1/professionals/me/schedule`: Retorna `List<ScheduleSlotDTO>` (200 OK). Si está vacía, representa disponibilidad total por defecto.
*   `PUT /api/v1/professionals/me/schedule`: Recibe `@Valid @RequestBody UpdateScheduleRequest`.
    *   Reemplaza atómicamente la lista de franjas horarias del profesional (`orphanRemoval = true`).
    *   Retorna `200 OK` con la lista actualizada y validada.
    *   Retorna `400 Bad Request` en caso de horas invertidas o intervalos solapados para un mismo día.

### 4.3. Feed de Solicitudes y Exposición de Distancia
*   `GET /api/v1/professionals/me/service-requests`:
    *   Ajustar el servicio `ProfessionalServiceRequestServiceImpl.java`:
        *   Si `coverageRadiusKm == null`, no restringir la query por radio (usar variante sin filtro de radio o radio infinito en SQL nativo).
        *   Mapear la distancia calculada `distanceKm` (Haversine) redondeada a un decimal en `ProfessionalServiceRequestSummaryDTO` y `ProfessionalServiceRequestDetailDTO`.
        *   Si la solicitud no tiene coordenadas, retornar `distanceKm: null`.

### 4.4. Notificación de Solicitudes Urgentes
*   Extender `EmailService.java` y `EmailServiceImpl.java`:
    *   `void sendUrgentRequestNotification(String to, String professionalName, String requestTitle, String tradeName, String location, Double distanceKm);`
*   Evento o Listener de Creación de Solicitudes:
    *   Al crearse una solicitud (`ServiceRequestService.create`), si `is_urgent == true`:
        *   Buscar profesionales con oficio coincidente, activos, con `accepts_urgent = true`.
        *   Evaluar filtro de radio (si tienen radio definido).
        *   Evaluar agenda semanal contra el `DayOfWeek` y `LocalTime` actuales de la solicitud (si tienen agenda configurada).
        *   Publicar evento Spring `UrgentServiceRequestCreatedEvent` manejado de forma `@Async` para enviar los emails sin demorar el retorno HTTP 201 al cliente.

---

## 5. Frontend Plan (`altoque_frontend`)

1.  **Captura de Georreferenciación (Perfil Profesional)**:
    *   En la sección de perfil/disponibilidad: botón *"Obtener mi ubicación actual"*.
    *   Utiliza `navigator.geolocation.getCurrentPosition`.
    *   Inputs de latitud y longitud en modo solo lectura (`readOnly` / `disabled`) que muestran las coordenadas obtenidas.
    *   Input opcional para el radio en kilómetros (`coverage_radius_km`).
    *   Campo de texto libre para zona descriptiva (`coverage_zone`).
2.  **Configuración de Agenda Semanal**:
    *   Componente visual selector de días (Lunes a Domingo) con posibilidad de agregar/quitar franjas (Hora Inicio - Hora Fin con `<input type="time">`).
    *   Validaciones cliente instantáneas (inicio < fin y sin superposición).
    *   Toggle para "Disponibilidad 24/7 (sin restricciones)".
3.  **Feed de Solicitudes con Distancia**:
    *   En las tarjetas de solicitud del panel del profesional, renderizar badge de distancia: ej. `"A 4.5 km"` o icono de mapa con la distancia.
    *   Distinguir visualmente solicitudes urgentes con badge destacado `"URGENTE"`.

---

## 6. Implementation Phases

```mermaid
flowchart TD
    subgraph Fase 1 - Base de Datos y Modelo
        A1[Migración V108: is_urgent y professional_schedules] --> A2[Entidad ProfessionalSchedule y actualización de Professional y ServiceRequest]
        A2 --> A3[Repositories: ProfessionalScheduleRepository y ajustes de queries]
    end

    subgraph Fase 2 - Lógica de Cobertura y Agenda
        B1[DTOs y ScheduleValidator] --> B2[Servicio y Endpoints de Schedule]
        B2 --> B3[Ajuste de UpdateProfessionalProfile con coordenadas y radio opcional]
    end

    subgraph Fase 3 - Feed con Distancia y Notificaciones Urgentes
        C1[Ajuste de ProfessionalServiceRequestServiceImpl para radio null y Haversine] --> C2[EmailService: template y método sendUrgentRequestNotification]
        C2 --> C3[Evento y Listener Asíncrono para Alertas Urgentes]
    end

    subgraph Fase 4 - Frontend
        D1[Geolocation API y componentes de Cobertura] --> D2[Editor de Agenda Semanal y validaciones en UI]
        D2 --> D3[Visualización de Distancia y Badge Urgente en Panel]
    end

    Fase 1 --> Fase 2
    Fase 2 --> Fase 3
    Fase 3 --> Fase 4
```

---

## 7. Test Strategy & Verification Plan

1.  **Tests Unitarios**:
    *   `ScheduleValidatorTest`: Casos de franjas válidas contiguas, horas invertidas, y solapamientos parciales y totales para el mismo día.
    *   `HaversineCalculatorTest`: Verificación matemática del cálculo de distancias y redondeo a 1 decimal.
2.  **Tests de Integración Backend (`@SpringBootTest`, MockMvc, H2)**:
    *   Actualizar perfil con coordenadas válidas y radio opcional.
    *   Rechazar actualización cuando hay radio sin coordenadas (`400 Bad Request`).
    *   CRUD de agenda semanal y validación de errores 400.
    *   Feed de profesional: verificar exclusión de solicitudes fuera del radio e inclusión cuando el radio es nulo, con el valor `distance_km` presente.
    *   Publicación de solicitud urgente: verificar que solo los profesionales que cumplen oficio, radio, `accepts_urgent = true` y horario en agenda reciben el correo simulado vía Mock.
3.  **Pruebas Frontend (Vitest & Testing Library)**:
    *   Mock de `navigator.geolocation` para validar captura y deshabilitación de inputs manuales.
    *   Renderizado de franjas y validación en formulario de agenda.
    *   Formateo del badge de distancia en las tarjetas del feed.
