# Implementation Plan: US 19B — Geolocalización de Solicitudes y Búsqueda de Profesionales por Proximidad

**Branch**: `feature/us-19b-geolocalizacion-y-busqueda-proximidad`  
**Date**: 2026-10-26  
**Spec**: [spec.md](./spec.md)  
**Status**: Ready for Tasks  

---

## 1. Summary

Implementar la geolocalización automática del cliente al crear solicitudes de servicio, el tracking de última ubicación conocida del profesional junto con su regla de obsolescencia (15 minutos), y la búsqueda de profesionales por proximidad (cálculo de distancia mediante Haversine en backend, filtro por radio en km y exposición amigable sin revelar coordenadas exactas).

---

## 2. Technical Context & Baseline Architecture

*   **Lenguajes / Frameworks**:
    *   **Backend**: Java 17, Spring Boot 3.3.4, Spring Data JPA, Spring Security (JWT), Flyway, Bean Validation.
    *   **Frontend**: TypeScript, React 18, Vite, Tailwind CSS, React Router, Axios.
*   **Base de Datos & Migraciones**:
    *   PostgreSQL 16 en producción/desarrollo; H2 en tests de integración.
    *   Última migración existente: `V108__schedule_and_urgent_request.sql`.
    *   **Nueva migración para US 19B**: `V109__professional_last_location_tracking.sql`.
*   **Componentes Preexistentes Clave**:
    *   `ServiceRequest`: Columnas `service_latitude` y `service_longitude` ya existentes (Flyway V107).
    *   `ServiceRequestController` y `ServiceRequestServiceImpl`: Ya admiten `service_latitude` y `service_longitude` opcionales en `POST /api/v1/clients/me/service-requests`.
    *   `HaversineCalculator`: Utilidad matemática probada para cálculo de distancia geodésica y redondeo a 1 decimal.
    *   `ProfessionalSearchController`, `ProfessionalSearchService` y `ProfessionalRepository`: Búsqueda existente por oficio, costo y rating (US 10).
    *   `SolicitudForm.tsx`, `NewSolicitudPage.tsx`, `solicitudService.ts`: Publicación de solicitudes.
    *   `SearchPage.tsx`, `SearchFiltersPanel.tsx`, `ProfessionalSearchCard.tsx`, `searchService.ts`: Búsqueda en frontend.

---

## 3. Architecture & Data Model Changes

### 3.1. Migración de Base de Datos: `V109__professional_last_location_tracking.sql`
*   Agregar columnas de tracking a la tabla `professionals`:
    ```sql
    ALTER TABLE professionals
        ADD COLUMN last_latitude DOUBLE PRECISION NULL,
        ADD COLUMN last_longitude DOUBLE PRECISION NULL,
        ADD COLUMN last_location_updated_at TIMESTAMP WITH TIME ZONE NULL;

    CREATE INDEX idx_professionals_location_updated_at
        ON professionals (last_location_updated_at)
        WHERE last_location_updated_at IS NOT NULL;
    ```

### 3.2. Modelo de Entidades JPA
*   `Professional.java`:
    *   `@Column(name = "last_latitude") private Double lastLatitude;`
    *   `@Column(name = "last_longitude") private Double lastLongitude;`
    *   `@Column(name = "last_location_updated_at") private Instant lastLocationUpdatedAt;`
    *   Método helper de dominio: `boolean isLocationFresh(Instant now, Duration threshold)` o validación de vigencia de 15 minutos.

---

## 4. API Endpoints & Contracts

### 4.1. Publicación de Solicitud (Cliente)
*   `POST /api/v1/clients/me/service-requests` (multipart/form-data):
    *   Parámetros: `service_latitude` (Double), `service_longitude` (Double).
    *   Validaciones Bean Validation / Service:
        *   Si se envía una coordenada, la otra es obligatoria.
        *   `-90.0 <= serviceLatitude <= 90.0` y `-180.0 <= serviceLongitude <= 180.0`.
        *   Si alguna coordenada está fuera de rango, responder `400 Bad Request`.

### 4.2. Tracking de Ubicación del Profesional
*   `POST /api/v1/professionals/me/location`:
    *   Seguridad: `@PreAuthorize("hasRole('PROFESSIONAL')")`.
    *   Payload:
        ```json
        {
          "latitude": -34.6037,
          "longitude": -58.3816
        }
        ```
    *   Validación: Coordenadas no nulas y dentro de rangos válidos $[-90, 90]$ y $[-180, 180]$.
    *   Acción: Actualiza `lastLatitude`, `lastLongitude` y `lastLocationUpdatedAt = Instant.now()`.
    *   Respuesta: `204 No Content`.

### 4.3. Búsqueda de Profesionales por Proximidad
*   `GET /api/v1/professionals/search`:
    *   Nuevos query parameters opcionales:
        *   `clientLatitude` (Double): Latitud actual del cliente.
        *   `clientLongitude` (Double): Longitud actual del cliente.
        *   `maxDistanceKm` (Double): Radio máximo en km (ej. 5.0, 10.0, 25.0).
    *   Validaciones:
        *   Si `maxDistanceKm != null`, `clientLatitude` y `clientLongitude` son obligatorios (si faltan -> `400 Bad Request`).
        *   `maxDistanceKm` debe ser mayor a 0 y menor o igual a 200 km.
    *   Lógica de Filtrado y Enriquecimiento:
        *   Filtro por obsolescencia: descartar profesionales con `lastLocationUpdatedAt < now - 15 minutes` o con ubicación nula cuando `maxDistanceKm` está presente.
        *   Cálculo de distancia usando `HaversineCalculator.distanceKm(...)`.
        *   Filtro `distancia <= maxDistanceKm`.
        *   Si `sortBy = "distance"`, ordenar los resultados por distancia ascendente.
    *   Respuesta: `ProfessionalSummaryResponse` enriquecido con `Double distanceKm` (redondeado a 1 decimal). Las coordenadas exactas del profesional **nunca** se devuelven en la respuesta.

---

## 5. Frontend Architecture & Flow

### 5.1. Módulo de Geolocalización (`altoque_frontend`)
*   `useCurrentLocation.ts`: Hook reutilizable para consultar `navigator.geolocation.getCurrentPosition`.
    *   Retorna `{ latitude, longitude, status: 'idle' | 'loading' | 'success' | 'error' | 'denied', errorMessage, requestLocation }`.
    *   Timeout seguro (10s) y `enableHighAccuracy: true`.

### 5.2. Formulario de Publicación (`NewSolicitudPage.tsx` y `SolicitudForm.tsx`)
*   Al montar la página o antes de publicar, invocar la geolocalización.
*   Mostrar indicador visual del estado de geolocalización:
    *   Cargando / Obteniendo ubicación...
    *   Éxito: "Ubicación detectada automáticamente" (con icono de check/pin).
    *   Fallo / Permiso denegado: Mensaje explicativo y botón "Reintentar detección".
*   Bloquear el botón "Publicar solicitud" si la geolocalización no se obtuvo o fue rechazada.
*   Modificar `solicitudService.ts`: enviar `service_latitude` y `service_longitude` en `FormData`.

### 5.3. Tracking Pasivo del Profesional
*   `useProfessionalLocationSync.ts`:
    *   Se ejecuta cuando un usuario con rol `PROFESSIONAL` ingresa al dashboard o navega por solicitudes.
    *   Obtiene la ubicación y envía `POST /api/v1/professionals/me/location` respetando un debounce/throttle para no saturar.

### 5.4. Búsqueda por Proximidad (`SearchPage.tsx`, `SearchFiltersPanel.tsx`, `ProfessionalSearchCard.tsx`)
*   `SearchFiltersPanel.tsx`:
    *   Agregar sección "Cercanía y Ubicación":
        *   Botón / switch "Buscar cerca de mí".
        *   Selector de radio: "5 km", "10 km", "15 km", "25 km", "50 km".
        *   Opciones de ordenamiento: agregar "Más cercanos" (`sortBy=distance`).
*   `ProfessionalSearchCard.tsx`:
    *   Si `professional.distanceKm != null`, mostrar badge `"A ${professional.distanceKm} km"` con icono `MapPin`.

---

## 6. Testing Strategy

### 6.1. Backend Unit & Integration Tests
*   `ProfessionalLocationTest`: Test unitario de actualización de ubicación y validación de rangos.
*   `ProfessionalLocationStalenessTest`: Test de la regla de 15 minutos (ubicaciones con 14 min son aceptadas; ubicaciones con 16 min son excluidas).
*   `ProfessionalSearchProximityIntegrationTest`:
    *   Búsqueda dentro del radio: profesional dentro del radio y con ubicación fresca aparece en resultados.
    *   Búsqueda fuera del radio: profesional fuera del radio es excluido.
    *   Profesional sin ubicación o con ubicación obsoleta es excluido en búsqueda por radio.
    *   Búsqueda tradicional sin radio: todos los profesionales aparecen (incluso con ubicación nula u obsoleta).
    *   Validación de privacidad: verificar que el JSON devuelto no contenga `lastLatitude` ni `lastLongitude`.
*   `ServiceRequestGeolocationTest`: Creación de solicitud con coordenadas válidas y rechazo con coordenadas maliciosas o fuera de rango.

### 6.2. Frontend Tests (Vitest & Testing Library)
*   `SolicitudForm.test.tsx` / `NewSolicitudPage.test.tsx`:
    *   Simular Geolocation API exitosa y verificar que las coordenadas se envían en el formulario.
    *   Simular denegación de permisos y verificar que se muestra el error y se bloquea la publicación.
*   `SearchFiltersPanel.test.tsx`:
    *   Selección de radio máximo y envío de coordenadas en la búsqueda.
*   `ProfessionalSearchCard.test.tsx`:
    *   Renderizado de la distancia formateada (ej. "A 3.1 km") cuando `distanceKm` está presente.
