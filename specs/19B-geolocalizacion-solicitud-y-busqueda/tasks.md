# Tasks: US 19B — Geolocalización de Solicitudes y Búsqueda de Profesionales por Proximidad

**Branch**: `feature/us-19b-geolocalizacion-y-busqueda-proximidad`  
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)  

## Guidelines de Implementación
- Reutilizar columnas existentes en `service_requests` (`service_latitude`, `service_longitude`) de V107.
- Reutilizar utilidad matemática probada [`HaversineCalculator`](altoque_backend/src/main/java/com/altoque/backend/service/util/HaversineCalculator.java) sin introducir PostGIS ni dependencias de mapas.
- No revelar nunca las coordenadas del profesional al cliente; exponer solo la distancia relativa aproximada (`distanceKm`).
- Regla de obsolescencia: descartar ubicaciones de profesionales con más de 15 minutos en búsquedas por proximidad.
- Mantener la retrocompatibilidad: búsquedas sin radio conservan el comportamiento previo.

---

## Phase 1: Base de Datos y Modelo de Entidades (Backend)

- [x] **T001** Crear migración Flyway `V109__professional_last_location_tracking.sql` en `altoque_backend/src/main/resources/db/migration/`:
  - Agregar a la tabla `professionals`: `last_latitude DOUBLE PRECISION NULL`, `last_longitude DOUBLE PRECISION NULL`, `last_location_updated_at TIMESTAMP WITH TIME ZONE NULL`.
  - Crear índice condicional `idx_professionals_location_updated_at` sobre `last_location_updated_at WHERE last_location_updated_at IS NOT NULL`.
- [x] **T002** [P] Actualizar la entidad JPA `Professional` en `altoque_backend/src/main/java/com/altoque/backend/entity/Professional.java` agregando `lastLatitude`, `lastLongitude`, `lastLocationUpdatedAt` y método helper de vigencia de ubicación (`isLocationFresh`).
- [x] **T003** [P] Actualizar validaciones de coordenadas en `ServiceRequestServiceImpl` y `ServiceRequestController` en `altoque_backend/src/main/java/com/altoque/backend/service/impl/ServiceRequestServiceImpl.java`:
  - Validar que si se envía `service_latitude`, `service_longitude` sea obligatorio (y viceversa).
  - Validar rangos: latitud $\in [-90, 90]$ y longitud $\in [-180, 180]$. Rechazar con `400 Bad Request` si son inválidos.

---

## Phase 2: Tracking y Actualización de Ubicación del Profesional (Backend)

- [x] **T004** [P] Crear el DTO de request `UpdateLocationRequest` en `altoque_backend/src/main/java/com/altoque/backend/dto/request/UpdateLocationRequest.java` con campos validados `@NotNull @Min(-90) @Max(90) Double latitude` y `@NotNull @Min(-180) @Max(180) Double longitude`.
- [x] **T005** [P] Crear el servicio e interfaz de tracking de ubicación `ProfessionalLocationService` / `ProfessionalLocationServiceImpl` en `altoque_backend/src/main/java/com/altoque/backend/service/`:
  - Método `updateLastLocation(Long userId, UpdateLocationRequest request)`.
  - Resuelve el profesional por `userId`, valida coordenadas, actualiza `lastLatitude`, `lastLongitude` y `lastLocationUpdatedAt = Instant.now()`.
- [x] **T006** Exponer el endpoint `POST /api/v1/professionals/me/location` en `ProfessionalController.java` (o un controlador dedicado `ProfessionalLocationController.java`), asegurado con `@PreAuthorize("hasRole('PROFESSIONAL')")`, respondiendo `204 No Content` ante éxito y `400 Bad Request` si las coordenadas son inválidas.

---

## Phase 3: Búsqueda de Profesionales por Proximidad y Distancia (Backend)

- [x] **T007** [P] Extender el DTO `ProfessionalSearchCriteria` en `altoque_backend/src/main/java/com/altoque/backend/dto/request/ProfessionalSearchCriteria.java` para admitir `clientLatitude`, `clientLongitude` y `maxDistanceKm`.
- [x] **T008** [P] Extender el DTO de respuesta `ProfessionalSummaryResponse` en `altoque_backend/src/main/java/com/altoque/backend/dto/response/ProfessionalSummaryResponse.java` para incluir el campo `Double distanceKm` (redondeado a 1 decimal). Asegurar que las coordenadas del profesional nunca se expongan.
- [x] **T009** Actualizar `ProfessionalController.searchProfessionals` en `altoque_backend/src/main/java/com/altoque/backend/controller/ProfessionalController.java`:
  - Mapear query parameters: `@RequestParam(value = "clientLatitude", required = false) Double clientLatitude`, `@RequestParam(value = "clientLongitude", required = false) Double clientLongitude`, `@RequestParam(value = "maxDistanceKm", required = false) Double maxDistanceKm`.
  - Validar que si `maxDistanceKm != null`, `clientLatitude` y `clientLongitude` sean obligatorios; validar que `maxDistanceKm > 0` y `maxDistanceKm <= 200`. Retornar `400 Bad Request` si no cumplen.
- [x] **T010** Actualizar la lógica de búsqueda en `ProfessionalSearchServiceImpl` en `altoque_backend/src/main/java/com/altoque/backend/service/impl/ProfessionalSearchServiceImpl.java`:
  - Aplicar regla de obsolescencia de 15 minutos: si `maxDistanceKm` está presente, filtrar solo profesionales con `lastLocationUpdatedAt >= now - 15 minutes`.
  - Calcular la distancia relativa con `HaversineCalculator.distanceKm(...)` entre el cliente y el profesional.
  - Filtrar por `distancia <= maxDistanceKm`.
  - Enriquecer `ProfessionalSummaryResponse` con `distanceKm`.
  - Soportar ordenamiento por proximidad cuando `sortBy = "distance"` (ascendente).
  - Mantener comportamiento previo cuando `maxDistanceKm` no se envía (búsqueda tradicional sin filtro de antigüedad).

---

## Phase 4: Geolocalización en Publicación de Solicitudes (Frontend)

- [x] **T011** [P] Crear el hook reutilizable `useCurrentLocation` en `altoque_frontend/src/hooks/useCurrentLocation.ts`:
  - Invocar `navigator.geolocation.getCurrentPosition` con `enableHighAccuracy: true` y timeout de 10s.
  - Retornar estados: `status` ('idle' | 'loading' | 'ready' | 'denied' | 'error'), `latitude`, `longitude`, `errorMessage` y función `requestLocation()`.
- [x] **T012** Actualizar `SolicitudForm.tsx` y `NewSolicitudPage.tsx` en `altoque_frontend/src/`:
  - Solicitar la geolocalización al montar la pantalla o previo a la publicación.
  - Mostrar feedback visual claro del estado de ubicación:
    - Éxito: "Ubicación detectada automáticamente" con indicador visual.
    - Error / Denegado: Alerta explicativa indicando que la geolocalización es obligatoria para publicar la solicitud y botón para reintentar.
  - Bloquear el envío del formulario si no se obtuvo una ubicación válida.
- [x] **T013** Actualizar `solicitudService.ts` en `altoque_frontend/src/services/solicitudService.ts` y tipos en `solicitud.ts`:
  - Incluir `service_latitude` y `service_longitude` en `CreateServiceRequestRequest`.
  - Adjuntar los valores numéricos al `FormData` antes de enviar `POST /api/v1/clients/me/service-requests`.

---

## Phase 5: Tracking Pasivo y Búsqueda por Proximidad (Frontend)

- [x] **T014** [P] Crear el servicio de tracking y hook `useProfessionalLocationSync` en `altoque_frontend/src/hooks/useProfessionalLocationSync.ts`:
  - Cuando el usuario autenticado tiene rol `PROFESSIONAL`, obtener ubicación actual y enviarla a `POST /api/v1/professionals/me/location`.
  - Implementar throttle/debounce (ej. no enviar más de una vez cada 5 minutos o solo ante eventos clave) para evitar sobrecarga.
- [x] **T015** Actualizar los tipos de búsqueda en `altoque_frontend/src/types/search.ts`:
  - Incorporar en `ProfessionalSearchFilters`: `clientLatitude?: number`, `clientLongitude?: number`, `maxDistanceKm?: number`.
  - Incorporar en `ProfessionalSummaryItem`: `distanceKm?: number | null`.
- [x] **T016** Actualizar `searchService.ts` en `altoque_frontend/src/services/searchService.ts`:
  - Serializar `clientLatitude`, `clientLongitude`, `maxDistanceKm` en los parámetros de búsqueda hacia `GET /api/v1/professionals/search`.
- [x] **T017** Actualizar el panel de filtros `SearchFiltersPanel.tsx` en `altoque_frontend/src/components/search/`:
  - Agregar control para filtrar por proximidad: botón "Buscar cerca de mí" y selector de radio máximo (5, 10, 15, 25, 50 km).
  - Agregar opción de ordenamiento por cercanía ("Más cercanos", `sortBy='distance'`).
- [x] **T018** Actualizar `ProfessionalSearchCard.tsx` en `altoque_frontend/src/components/search/`:
  - Si `professional.distanceKm != null`, mostrar badge estilizado con la distancia (ej. "A 3.1 km") usando icono de ubicación.
  - Verificar que no se intente mostrar ninguna coordenada absoluta.

---

## Phase 6: Testing Automatizado y Verificación

- [x] **T019** [P] Crear tests unitarios para `ProfessionalLocationService` y validaciones en `altoque_backend/src/test/java/com/altoque/backend/service/ProfessionalLocationServiceTest.java`.
- [x] **T020** [P] Crear test de integración WebMvc para el endpoint de ubicación `POST /api/v1/professionals/me/location` en `altoque_backend/src/test/java/com/altoque/backend/controller/ProfessionalLocationControllerTest.java`.
- [x] **T021** Crear test de integración para la búsqueda por proximidad en `altoque_backend/src/test/java/com/altoque/backend/service/ProfessionalSearchProximityTest.java`:
  - Verificar filtrado por radio con Haversine.
  - Verificar regla de obsolescencia de 15 minutos (ubicaciones con 14 min vigentes, 16 min excluidas).
  - Verificar que búsquedas sin radio incluyan a todos los profesionales.
  - Verificar que la respuesta contenga `distanceKm` y omita coordenadas directas.
- [x] **T022** [P] Crear tests unitarios en frontend con Vitest para `useCurrentLocation` y `useProfessionalLocationSync` en `altoque_frontend/src/hooks/`.
- [x] **T023** [P] Crear tests de integración de componentes en frontend para `SolicitudForm` (manejo de geolocalización y bloqueo por permisos denegados) y `ProfessionalSearchCard` (renderizado de distancia formateada).
