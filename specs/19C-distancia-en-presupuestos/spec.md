# Feature Specification: US 19C — Exposición de Distancia en Presupuestos Enviados

**Feature Branch**: `feature/us-19c-distancia-en-presupuestos`  
**Created**: 2026-10-26  
**Status**: Draft  
**Target Repositories**: `altoque_backend` / `altoque_frontend`  

---

## 1. Contexto y Análisis del Estado del Código

A partir de la inspección exhaustiva de la base de código real de `altoque_backend` y `altoque_frontend`:

1. **Entidades y Migraciones Existentes**:
   - **`ServiceRequest`**: Posee `service_latitude` y `service_longitude` (`DOUBLE PRECISION NULL`, Flyway `V107`). Ya mapeadas en `ServiceRequest.java`.
   - **`Professional`**: Posee `coverage_latitude` y `coverage_longitude` (Flyway `V107`), y `last_latitude`, `last_longitude`, `last_location_updated_at` (Flyway `V109`).
   - **`ServiceRequestStatus`**: Incluye `IN_QUOTATION`. El estado transiciona a `IN_QUOTATION` cuando se emite la primera cotización.
   - **Puertos Provisionales**: `QuotationNotificationPort` y `QuotationCancellationPort` son stubs de logging actualmente activos en `ServiceRequestServiceImpl`. Indican que el módulo de cotizaciones aún no existe como entidad propia.
   - **Entidad Presupuesto / Cotización (`Quotation`)**: **No existe aún** en el código de producción ni en las migraciones. US 19C es la historia que la introduce.

2. **Cálculo Geodésico Disponible**:
   - La utilidad [`HaversineCalculator`](altoque_backend/src/main/java/com/altoque/backend/service/util/HaversineCalculator.java) implementa la fórmula completa: radio terrestre 6371.0 km, redondeo a 1 decimal con `RoundingMode.HALF_UP`, manejo defensivo de nulos y valores infinitos.

3. **Sin Módulo de Presupuestos Previo**:
   - No existe migración para tabla `quotations`, ni entidad `Quotation.java`, ni controlador, servicio ni DTOs de presupuesto. Esta historia los introduce desde cero.
   - No existe lógica en el frontend para enviar ni visualizar presupuestos.

---

## 2. Reglas de Negocio y Dominio

### 2.1. Estrategia de Resolución de Coordenadas del Profesional (Prioridad en Cascada)

Al momento de calcular la distancia para asociar a una cotización, el backend determina el origen geográfico del profesional siguiendo una jerarquía estricta:

| Prioridad | Origen | Condición de Uso |
|-----------|--------|-----------------|
| 1 | `last_latitude` / `last_longitude` | No nulas, finitas y `last_location_updated_at ≤ 15 minutos` |
| 2 | `coverage_latitude` / `coverage_longitude` | Fallback: cuando la ubicación dinámica es nula o tiene > 15 minutos |
| — | Indeterminado | Si ninguna coordenada del profesional está disponible → `distanceKm = null` |

### 2.2. Cálculo y Congelación de la Distancia

- Al persistir un nuevo presupuesto, el backend:
  1. Resuelve las coordenadas del profesional mediante la jerarquía definida.
  2. Obtiene las coordenadas de la solicitud (`service_latitude`, `service_longitude`).
  3. Si ambos orígenes están disponibles: calcula `distanceKm = HaversineCalculator.calculateDistance(profLat, profLon, srLat, srLon)`.
  4. Persiste el valor calculado (o `null`) en la columna `distance_km` de la fila `quotations`.
- La distancia queda **congelada al instante de cotización**. Movimientos posteriores del profesional no alteran el valor guardado.

### 2.3. Experiencia sin Fricción (Zero-Prompt al Cotizar)

- El frontend **no debe invocar** `navigator.geolocation.getCurrentPosition()` durante el flujo de envío de presupuesto.
- El profesional completa el formulario (monto, tiempo estimado, nota) y presiona "Enviar Presupuesto"; la petición va directamente al backend.
- El backend es el único responsable de resolver la distancia de forma pasiva.

### 2.4. Visualización para el Cliente

- Si `quotation.distanceKm != null`: Badge visible en la tarjeta del presupuesto → `"A {distanceKm} km"` (ej. `"A 3.2 km"`).
- Si `quotation.distanceKm == null`: Se muestra la zona textual de cobertura del profesional (campo `address` / `coverage_zone`), garantizando que nunca aparezca un hueco vacío ni un valor incorrecto como `"A 0 km"` cuando la distancia es desconocida.
- Las coordenadas numéricas del profesional **nunca se exponen** en ningún DTO público.

---

## 3. Modelo de Datos: Tabla `quotations`

> [!NOTE]
> La tabla `quotations` no existe hoy en el esquema. Esta US la introduce junto con la migración `V110__quotations.sql`.

```sql
CREATE TABLE quotations (
    id              BIGSERIAL PRIMARY KEY,
    service_request_id BIGINT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
    professional_id    BIGINT NOT NULL REFERENCES professionals(id),
    amount             NUMERIC(12, 2) NOT NULL,             -- Monto ofertado
    estimated_days     INT,                                  -- Días estimados de trabajo (opcional)
    note               TEXT,                                 -- Nota libre del profesional
    distance_km        DOUBLE PRECISION,                     -- Distancia calculada al emitir (NULL si no disponible)
    status             VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING | ACCEPTED | REJECTED | CANCELLED
    created_at         TIMESTAMP NOT NULL DEFAULT now(),
    updated_at         TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT chk_quotation_amount_positive CHECK (amount > 0),
    CONSTRAINT uq_quotation_per_request_prof UNIQUE (service_request_id, professional_id)
);

CREATE INDEX idx_quotations_request  ON quotations (service_request_id);
CREATE INDEX idx_quotations_professional ON quotations (professional_id);
```

> [!IMPORTANT]
> La restricción `UNIQUE (service_request_id, professional_id)` garantiza que un profesional no pueda enviar más de un presupuesto activo por solicitud.

---

## 4. User Scenarios & Acceptance Criteria

### Scenario 1 — Cotización con Ubicación Dinámica Vigente (P1)

**Given** un profesional con `last_latitude = -34.6037`, `last_longitude = -58.3816` y `last_location_updated_at` hace 5 minutos,  
**And** una solicitud con `service_latitude = -34.6200`, `service_longitude = -58.3900`,  
**When** el profesional presiona "Enviar Presupuesto",  
**Then** el backend usa las coordenadas dinámicas (Prioridad 1), calcula `distanceKm ≈ 2.0` y persiste la cotización con ese valor.  
**And** el profesional no recibió ningún prompt de geolocalización del navegador.

---

### Scenario 2 — Fallback a Cobertura Central por Ubicación Obsoleta (P1)

**Given** un profesional con `last_location_updated_at` hace 40 minutos (> 15 min) y `coverage_latitude = -34.5800`, `coverage_longitude = -58.4200`,  
**And** una solicitud con coordenadas válidas,  
**When** el profesional envía el presupuesto,  
**Then** el backend descarta la ubicación dinámica (obsoleta) y usa las coordenadas de cobertura como fallback,  
**And** calcula y persiste `distanceKm` correctamente a partir de dicho fallback.

---

### Scenario 3 — Sin Coordenadas Disponibles → `distanceKm = null` (P2)

**Given** la solicitud fue publicada sin coordenadas (`service_latitude = null`),  
**Or** el profesional no tiene ubicación dinámica vigente ni coordenadas de cobertura configuradas,  
**When** se crea el presupuesto,  
**Then** `distance_km` se persiste como `null`.  
**And** el cliente ve la zona textual del profesional en lugar de un valor de kilómetros.

---

### Scenario 4 — Inmutabilidad de la Distancia Post-Cotización (P2)

**Given** un presupuesto ya creado con `distance_km = 3.5`,  
**When** el profesional actualiza su ubicación o se desplaza,  
**Then** el valor `distance_km` de la cotización existente permanece en `3.5` sin modificarse.

---

### Scenario 5 — Privacidad: El Cliente No Recibe Coordenadas del Profesional (P1)

**Given** un cliente consultando los presupuestos de su solicitud,  
**When** el backend responde con `GET /api/v1/clients/me/service-requests/{id}/quotations`,  
**Then** el JSON de respuesta contiene `distanceKm` (ej. `3.2`) pero **no** contiene `lastLatitude`, `lastLongitude`, `coverageLatitude` ni `coverageLongitude`.

---

## 5. API Endpoints

### 5.1. Envío de Presupuesto (Profesional)
- **Método**: `POST /api/v1/professionals/me/service-requests/{requestId}/quotations`
- **Seguridad**: `@PreAuthorize("hasRole('PROFESSIONAL')")`
- **Request Body**:
  ```json
  {
    "amount": 45000.00,
    "estimatedDays": 3,
    "note": "Incluye mano de obra y materiales básicos."
  }
  ```
- **Responses**:
  - `201 Created` con el DTO del presupuesto creado (incluyendo `distanceKm`).
  - `400 Bad Request` si `amount ≤ 0`.
  - `404 Not Found` si la solicitud no existe o no es visible para el profesional.
  - `409 Conflict` si el profesional ya tiene un presupuesto activo para esa solicitud.

### 5.2. Consulta de Presupuestos de una Solicitud (Cliente)
- **Método**: `GET /api/v1/clients/me/service-requests/{id}/quotations`
- **Seguridad**: `@PreAuthorize("hasRole('CLIENT')")`
- **Response**:
  ```json
  [
    {
      "id": 101,
      "professionalId": "uuid-xxx",
      "professionalName": "Juan García",
      "professionalImageUrl": "...",
      "amount": 45000.00,
      "estimatedDays": 3,
      "note": "Incluye mano de obra y materiales básicos.",
      "distanceKm": 3.2,
      "coverageZone": "Zona Norte",
      "status": "PENDING",
      "createdAt": "2026-10-26T18:00:00Z"
    }
  ]
  ```
  > `distanceKm` será `null` si no se pudo calcular. Las coordenadas del profesional no aparecen.

---

## 6. Casos Borde y Reglas de Validación

1. **Límite exacto de 15 minutos**: `last_location_updated_at` de hace exactamente 14:59 → vigente (se usa Prioridad 1). Hace 15:01 → descartado (se usa Prioridad 2).
2. **Coordenadas almacenadas fuera de rango**: Si por inconsistencia de datos una coordenada en DB es `NaN` o `±Infinity`, `HaversineCalculator.calculateDistance` retorna `null` sin lanzar excepción 500.
3. **Distancia casi cero (`< 0.05 km`)**: El redondeo resulta en `0.0`. La UI muestra `"A menos de 100 m"` en lugar de `"A 0.0 km"`.
4. **Un profesional ya cotizó**: La restricción `UNIQUE (service_request_id, professional_id)` en DB previene duplicados. El backend retorna `409 Conflict`.
5. **Solicitud en estado no cotizable**: Solo solicitudes en estado `OPEN` o `IN_QUOTATION` aceptan nuevos presupuestos. Si la solicitud está en `HIRED`, `COMPLETED` o `CANCELLED`, el backend retorna `409 Conflict`.

---

## 7. Restricciones Técnicas

- **Sin PostGIS ni APIs externas**: Todo cálculo con `HaversineCalculator` sobre `DOUBLE PRECISION`. Sin Google Distance Matrix, Mapbox ni Bing Maps.
- **Sin prompts de geolocalización**: No se invoca `navigator.geolocation` durante el flujo de cotización en el frontend.
- **Presupuestos únicos por par (solicitud, profesional)**: Restricción de integridad garantizada a nivel de base de datos.
