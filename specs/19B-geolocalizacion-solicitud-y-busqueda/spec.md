# Feature Specification: US 19B — Geolocalización de Solicitudes y Búsqueda de Profesionales por Proximidad

**Feature Branch**: `feature/us-19b-geolocalizacion-y-busqueda-por-proximidad`  
**Created**: 2026-10-26  
**Status**: Draft  
**Target Repositories**: `altoque_backend` / `altoque_frontend`  

---

## 1. Contexto y Análisis del Estado del Código

A partir de la inspección exhaustiva de la base de código real:

1. **Estado de Base de Datos y Entidades**:
   - **Migración V107 (`V107__add_geolocation_stub_columns.sql`)**: Creó las columnas `service_latitude` y `service_longitude` (`DOUBLE PRECISION NULL`) en la tabla `service_requests`, y `coverage_latitude`, `coverage_longitude`, `coverage_radius_km` en `professionals`.
   - **Entidad `ServiceRequest`**: Ya posee los campos `@Column(name = "service_latitude") private Double serviceLatitude;` y `@Column(name = "service_longitude") private Double serviceLongitude;`. El endpoint multipart `POST /api/v1/clients/me/service-requests` en `ServiceRequestController.java` y `ServiceRequestServiceImpl.java` ya acepta los parámetros `service_latitude` y `service_longitude`.
   - **Entidad `Professional`**: Posee campos de zona de cobertura (`coverageLatitude`, `coverageLongitude`, `coverageRadiusKm`), pero **no** posee aún las columnas de tracking de última ubicación conocida ni de timestamp de actualización.
   - **Migración requerida para US 19B**: Nueva migración Flyway (`V109__professional_last_location_tracking.sql`) para agregar a `professionals`:
     - `last_latitude DOUBLE PRECISION NULL`
     - `last_longitude DOUBLE PRECISION NULL`
     - `last_location_updated_at TIMESTAMP WITH TIME ZONE NULL` (o `TIMESTAMP NULL` consistente con el esquema existente).

2. **Cálculo Geodésico Existente**:
   - Ya existe la utilidad `HaversineCalculator.java` en `com.altoque.backend.service.util`, probada exhaustivamente con radio terrestre de 6371.0 km, redondeo a un decimal (`RoundingMode.HALF_UP`) y manejo seguro de nulos.
   - Existe soporte en repositorio (`ServiceRequestRepository.java`) de cálculo SQL mediante fórmula esférica/Haversine sin PostGIS.

3. **Búsqueda de Profesionales Existente (US 10)**:
   - Endpoint: `GET /api/v1/professionals/search` consumido por `ProfessionalSearchService` y `ProfessionalRepository`.
   - Actualmente soporta: `tradeCode`, `minVisitCost`, `maxVisitCost`, `hasDocument`, `isVerified`, `sortBy` ("rating" o "visitCost"), `sortOrder`, `page`, `size`.
   - No contempla parámetros geográficos de búsqueda por proximidad (`clientLatitude`, `clientLongitude`, `maxRadiusKm`), ni ordenamiento por cercanía, ni enriquecimiento de distancia aproximada en `ProfessionalSummaryResponse`.

4. **Frontend Existente**:
   - Formulario de solicitud (`SolicitudForm.tsx` y `NewSolicitudPage.tsx` / `solicitudService.ts`): Captura datos textuales (`serviceLocation`, `availability`, etc.), pero todavía no invoca la Geolocation API del navegador ni envía `service_latitude` / `service_longitude` en `FormData`.
   - Pantalla de Búsqueda (`SearchPage.tsx`, `SearchFiltersPanel.tsx`, `useProfessionalSearch.ts`, `searchService.ts`): No posee filtro por radio ni captura de coordenadas para proximidad, ni muestra distancia en `ProfessionalSearchCard.tsx`.

---

## 2. Definición del Dominio y Reglas de Negocio

### 2.1. Umbral de Obsolescencia de Ubicación
- **Valor por defecto**: 15 minutos (`LOCATION_STALENESS_THRESHOLD_MINUTES = 15`).
- **Condición de Vigencia**: Una ubicación de profesional es válida y activa para búsquedas por proximidad si y solo si:
  1. `last_latitude IS NOT NULL` y `last_longitude IS NOT NULL`.
  2. Sus coordenadas están en los rangos válidos: latitud $\in [-90.0, 90.0]$ y longitud $\in [-180.0, 180.0]$.
  3. `last_location_updated_at IS NOT NULL` y $(t_{\text{actual}} - \text{last\_location\_updated\_at}) \le 15 \text{ minutos}$.
- Si la diferencia es mayor a 15 minutos o no tiene registro de ubicación, la posición se considera **obsoleta/no disponible**.

### 2.2. Privacidad de Coordenadas
- **Principio de Mínima Exposición**: Las coordenadas numéricas exactas (`last_latitude`, `last_longitude`) del profesional **NUNCA** se exponen al cliente ni en DTOs públicos/resumen (`ProfessionalSummaryResponse`).
- Solo se calcula y expone la distancia geodésica relativa aproximada en kilómetros (`distanceKm: Double`), formateada en el frontend como (ej. `"A 3.1 km"`).

### 2.3. Dualidad de Búsqueda (Con Proximidad vs. Tradicional)
- **Búsqueda con Filtro de Proximidad**:
  - Se activa cuando el cliente envía `clientLatitude`, `clientLongitude` y `maxDistanceKm`.
  - El backend calcula la distancia mediante la fórmula de Haversine entre $(clientLat, clientLon)$ y $(lastLat, lastLon)$ de cada profesional activo.
  - **Exclusión obligatoria**: Se descartan todos los profesionales cuya ubicación sea nula o tenga una antigüedad mayor a 15 minutos, y aquellos cuya distancia calculada supere `maxDistanceKm`.
  - Los resultados dentro del radio se pueden ordenar por distancia ascendente (`sortBy=distance`) o mantener el ordenamiento estándar.
- **Búsqueda sin Filtro de Proximidad (Tradicional)**:
  - Cuando `maxDistanceKm` no se envía (o `clientLatitude` / `clientLongitude` no están presentes), la búsqueda conserva intacto el comportamiento previo:
  - No se excluye a ningún profesional por falta o antigüedad de ubicación.
  - Si el cliente envía sus coordenadas opcionalmente pero sin restringir radio, se enriquece `distanceKm` para aquellos profesionales con ubicación vigente (siendo `null` para los que no la tengan).

### 2.4. Tracking Pasivo de la Ubicación del Profesional
- No se implementa tracking continuo en segundo plano (sin websockets constantes ni workers en background invasivos que drenen batería).
- La actualización de `last_latitude`, `last_longitude` y `last_location_updated_at` ocurre mediante:
  1. Un endpoint ligero autenticado (`POST /api/v1/professionals/me/location` o header/parámetro contextual al operar).
  2. Interacciones periódicas o eventos del profesional en el frontend (ej. al abrir el panel, realizar búsquedas o interactuar con solicitudes), enviando sus coordenadas actuales si el navegador lo autoriza.

### 2.5. Publicación de Solicitud Geolocalizada (Cliente)
- Al momento de publicar la solicitud (`NewSolicitudPage`), el frontend solicita la ubicación actual del cliente vía `navigator.geolocation.getCurrentPosition`.
- **Modo sin intervención manual**: El usuario no ingresa ni edita coordenadas numéricas a mano ni interactúa con mapas interactivos complejos.
- **Manejo de Permisos/Fallas**:
  - Si el usuario deniega el permiso de geolocalización o la API falla (ej. timeout o servicio no disponible):
    - Se informa claramente el error en la interfaz.
    - Se impide publicar la solicitud como geolocalizada.
    - El formulario ofrece reintentar la obtención de ubicación o advertir al usuario sobre la necesidad de permitir la geolocalización para que los profesionales de su zona puedan encontrar la solicitud.

---

## 3. User Scenarios & Acceptance Criteria

### User Story 1 - Captura de Geolocalización al Publicar Solicitud (Prioridad: P1)
Como cliente que publica una necesidad de servicio,  
quiero que el sistema capture automáticamente mi ubicación geográfica actual,  
para que los profesionales cercanos puedan ver la distancia real hasta mi domicilio.

#### Escenarios de Aceptación:
1. **Given** un cliente en la pantalla de "Nueva solicitud" (`/solicitudes/nueva`),  
   **When** el navegador solicita acceso a la ubicación y el cliente lo aprueba,  
   **Then** se obtienen las coordenadas precisas (`latitude`, `longitude`), se marca visualmente el estado como "Ubicación detectada" (mostrando un indicador de precisión o confirmación) y al presionar "Publicar solicitud" se envían `service_latitude` y `service_longitude` en el `FormData`.
2. **Given** un cliente que rechaza los permisos de geolocalización en su navegador o cuyo dispositivo no cuenta con geolocalización habilitada,  
   **When** intenta publicar la solicitud,  
   **Then** el frontend muestra un mensaje explicativo claro indicando que no se pudo obtener la geolocalización y bloquea el envío de la solicitud sin coordenadas.
3. **Given** una solicitud enviada al backend con `service_latitude` y `service_longitude` válidos,  
   **When** el backend procesa `POST /api/v1/clients/me/service-requests`,  
   **Then** valida que $-90.0 \le serviceLatitude \le 90.0$ y $-180.0 \le serviceLongitude \le 180.0$, persistiendo las coordenadas en la tabla `service_requests`.
4. **Given** un payload malicioso o anómalo que envía `service_latitude` sin `service_longitude` (o valores fuera de rango),  
   **When** el backend recibe la petición,  
   **Then** responde `400 Bad Request` indicando el error de validación de coordenadas.

---

### User Story 2 - Tracking y Obsolescencia de Ubicación del Profesional (Prioridad: P1)
Como profesional en la plataforma,  
quiero que mi última posición conocida se registre y actualice de forma segura al usar la aplicación,  
para aparecer en las búsquedas por proximidad de clientes que necesiten servicios en mi radio.

#### Escenarios de Aceptación:
1. **Given** un profesional autenticado en la plataforma,  
   **When** el frontend obtiene su geolocalización y envía `POST /api/v1/professionals/me/location` con `{ "latitude": -34.6037, "longitude": -58.3816 }`,  
   **Then** el backend actualiza `last_latitude = -34.6037`, `last_longitude = -58.3816` y `last_location_updated_at = NOW()` en la tabla `professionals`, respondiendo `204 No Content` o `200 OK`.
2. **Given** un profesional cuya última actualización fue hace 10 minutos ($\le 15$ min),  
   **When** un cliente realiza una búsqueda por proximidad que lo abarca,  
   **Then** la ubicación del profesional es considerada válida y vigente para el cálculo de distancia.
3. **Given** un profesional cuya última actualización fue hace 16 minutos ($> 15$ min),  
   **When** un cliente busca profesionales filtrando por proximidad (ej. radio de 5 km),  
   **Then** dicho profesional es **excluido** de los resultados de búsqueda por tener la ubicación obsoleta.
4. **Given** un profesional que envía coordenadas inválidas (ej. latitud 105.0),  
   **When** llama al endpoint de actualización de ubicación,  
   **Then** el backend responde `400 Bad Request` sin modificar los valores previos.

---

### User Story 3 - Búsqueda de Profesionales por Proximidad y Radio (Prioridad: P1)
Como cliente que busca contratar un servicio,  
quiero filtrar profesionales de un determinado oficio indicando un radio máximo en kilómetros desde mi ubicación actual,  
para encontrar profesionales disponibles cerca de mi domicilio.

#### Escenarios de Aceptación:
1. **Given** un cliente que busca profesionales del oficio `PLOMERIA` dentro de un radio de `10.0` km desde su ubicación actual (-34.6037, -58.3816),  
   **When** se invoca `GET /api/v1/professionals/search?tradeCode=PLOMERIA&clientLatitude=-34.6037&clientLongitude=-58.3816&maxDistanceKm=10.0`,  
   **Then** el backend:
   - Filtra únicamente profesionales activos con el oficio `PLOMERIA`.
   - Considera solo a aquellos con `last_location_updated_at` dentro de los últimos 15 minutos.
   - Calcula la distancia con `HaversineCalculator`.
   - Excluye a los profesionales cuya distancia supere los 10.0 km.
   - Retorna en `ProfessionalSummaryResponse` el campo `distanceKm` redondeado a 1 decimal.
2. **Given** los resultados de una búsqueda por proximidad,  
   **When** el cliente visualiza las tarjetas de profesionales (`ProfessionalSearchCard`),  
   **Then** cada tarjeta muestra la distancia aproximada en texto amigable (ej. "A 2.4 km") y en ningún caso se muestran ni transmiten las coordenadas numéricas del profesional.
3. **Given** un cliente que realiza una búsqueda tradicional sin especificar `maxDistanceKm`,  
   **When** se procesa la consulta,  
   **Then** se mantiene el comportamiento previo: se listan los profesionales que cumplen los criterios de oficio y costo sin excluir a aquellos con ubicación desactualizada o sin ubicación.
4. **Given** una búsqueda con `maxDistanceKm` especificado pero sin `clientLatitude` o `clientLongitude`,  
   **When** se envía la solicitud,  
   **Then** el backend responde `400 Bad Request` indicando que el filtro de distancia requiere las coordenadas del cliente.
5. **Given** una búsqueda donde `maxDistanceKm` es menor o igual a 0 o mayor a un límite razonable (ej. 200 km),  
   **When** se envía la petición,  
   **Then** el backend responde `400 Bad Request`.

---

## 4. Diseño Técnico y Cambios por Componente

### 4.1. Base de Datos (Flyway Migrations)
- **Archivo**: `V109__professional_last_location_tracking.sql`
- **Contenido**:
  ```sql
  ALTER TABLE professionals
      ADD COLUMN last_latitude DOUBLE PRECISION NULL,
      ADD COLUMN last_longitude DOUBLE PRECISION NULL,
      ADD COLUMN last_location_updated_at TIMESTAMP WITH TIME ZONE NULL;

  CREATE INDEX idx_professionals_location_updated_at
      ON professionals (last_location_updated_at)
      WHERE last_location_updated_at IS NOT NULL;
  ```

### 4.2. Backend (`altoque_backend`)
1. **Entidad `Professional.java`**:
   - Campos:
     ```java
     @Column(name = "last_latitude")
     private Double lastLatitude;

     @Column(name = "last_longitude")
     private Double lastLongitude;

     @Column(name = "last_location_updated_at")
     private Instant lastLocationUpdatedAt;
     ```
2. **Nuevo DTO de actualización de ubicación**:
   - `UpdateLocationRequest.java`:
     ```java
     public record UpdateLocationRequest(
         @NotNull @Min(-90) @Max(90) Double latitude,
         @NotNull @Min(-180) @Max(180) Double longitude
     ) {}
     ```
3. **Endpoint de Actualización de Ubicación (`ProfessionalController.java` o `ProfessionalLocationController.java`)**:
   - `POST /api/v1/professionals/me/location`
   - `@PreAuthorize("hasRole('PROFESSIONAL')")`
4. **Parámetros de Búsqueda (`ProfessionalSearchCriteria.java`)**:
   - Nuevos campos:
     - `Double clientLatitude`
     - `Double clientLongitude`
     - `Double maxDistanceKm`
5. **DTO de Respuesta (`ProfessionalSummaryResponse.java`)**:
   - Nuevo campo opcional:
     - `Double distanceKm` (en kilómetros, redondeado a 1 decimal).
6. **Lógica de Búsqueda (`ProfessionalSearchServiceImpl.java`)**:
   - Incorporación del filtro de proximidad en memoria o mediante Specification/Query SQL con cálculo de Haversine:
     - Si `maxDistanceKm != null`:
       - Requiere `clientLatitude` y `clientLongitude`.
       - Filtra profesionales con `lastLocationUpdatedAt >= now - 15 minutes`.
       - Calcula distancia con `HaversineCalculator.distanceKm(...)`.
       - Filtra `distancia <= maxDistanceKm`.
       - Permite ordenar por distancia ascendente cuando `sortBy = "distance"`.

### 4.3. Frontend (`altoque_frontend`)
1. **Captura en `SolicitudForm.tsx` y `NewSolicitudPage.tsx`**:
   - Utilizar un hook o servicio de geolocalización (`useCurrentLocation.ts` o llamada a `navigator.geolocation.getCurrentPosition`).
   - Estado de geolocalización: `idle`, `detecting`, `ready`, `denied`, `error`.
   - Al publicar, enviar `service_latitude` y `service_longitude` en el `FormData` de `solicitudService.ts`.
   - Validar que no se pueda enviar si la geolocalización fue rechazada o falló.
2. **Tracking en Panel del Profesional**:
   - Hook o efecto en vista de profesional (`useUpdateLocation.ts`) que consulte la posición actual y notifique a `POST /api/v1/professionals/me/location` al interactuar o ingresar a la plataforma.
3. **Filtro de Proximidad en Búsqueda (`SearchFiltersPanel.tsx`, `useProfessionalSearch.ts`, `searchService.ts`)**:
   - Selector o slider/input de "Distancia máxima (km)" (ej. 5 km, 10 km, 20 km, 50 km).
   - Botón para "Usar mi ubicación actual" que active el filtro de radio.
   - Envío de `clientLatitude`, `clientLongitude`, `maxDistanceKm` en los query params de `GET /api/v1/professionals/search`.
4. **Visualización en `ProfessionalSearchCard.tsx`**:
   - Si `professional.distanceKm != null`, mostrar badge o etiqueta descriptiva (ej. `📍 A 3.2 km`).

---

## 5. Casos Borde y Reglas de Validación

1. **Permiso de Geolocalización Denegado**:
   - El navegador arroja `GeolocationPositionError.PERMISSION_DENIED`.
   - La UI debe mostrar un mensaje amigable: *"Se requiere acceso a tu ubicación para publicar la solicitud y calcular la cercanía de los profesionales. Por favor habilita los permisos de ubicación en tu navegador."*
2. **Timeout o Precisión Baja en Geolocation API**:
   - Establecer `timeout: 10000` y `maximumAge: 60000` en las opciones de `getCurrentPosition`. Si falla por timeout, permitir al usuario presionar "Reintentar detección de ubicación".
3. **Ubicación en el Límite de los 15 Minutos**:
   - Si la última ubicación del profesional fue registrada hace exactamente 14 minutos y 59 segundos al inicio de la query, es admitida. Si tiene 15 minutos y 1 segundo, es descartada del filtro de proximidad.
4. **Profesionales en Movimiento y Coordenadas Duplicadas**:
   - Si un profesional actualiza su ubicación con las mismas coordenadas o varía mínimamente, se actualiza el timestamp `last_location_updated_at` a la hora actual.
5. **Paginación con Filtro en Memoria vs. Base de Datos**:
   - La búsqueda con filtro por distancia y ordenamiento por cercanía debe calcularse preferentemente a nivel SQL o con un conjunto consistente para no romper la paginación de `PagedResponse`.
6. **Búsqueda sin Profesionales en el Radio**:
   - Si no hay profesionales de ese oficio dentro del radio especificado (o sus ubicaciones están vencidas), responder lista vacía (`content: []`) con `totalElements: 0` y mensaje en frontend: *"No se encontraron profesionales de [oficio] a menos de [X] km de tu ubicación. Probá ampliando el radio de búsqueda."*

---

## 6. Restricciones Técnicas

- **Sin PostGIS**: No se deben utilizar tipos de datos geográficos nativos como `geometry` o funciones como `ST_DWithin`. Todo cálculo geodésico se realiza con la fórmula de Haversine sobre `DOUBLE PRECISION`.
- **Sin Servicios Externos de Mapas**: Prohibido usar APIs de Google Maps, Mapbox, OpenStreetMap o geocodificación inversa.
- **Sin Workers Invasivos en Background**: No se implementan service workers de tracking continuo ni polling excesivo.
- **Presupuestos y Cotizaciones Excluidos**: Toda funcionalidad asociada a presupuestos corresponde a la US 19C y queda estrictamente fuera del alcance de esta especificación.
