# Feature Specification: US 19C — Exposición de Distancia en Presupuestos Enviados

**Feature Branch**: `feature/us-19c-distancia-en-presupuestos`  
**Created**: 2026-10-26  
**Status**: Implementado y verificado  
**Target Repositories**: `altoque_backend` / `altoque_frontend`  
**Dependencias**: US 19A (Haversine + distancia en búsqueda), US 19B (ubicación del
profesional y geolocalización de la solicitud), US 4B (módulo de cotizaciones).

---

## 1. Contexto

La US 4B introdujo el módulo de presupuestos (`quotations`) y congeló la
distancia calculada al momento del envío. La US 19C completa la historia
exponiendo ese valor de forma consistente:

1. En los DTOs de lectura que consume el **Cliente**.
2. En los DTOs de consulta que consume el **Profesional**.
3. En la UI del Cliente, como badge `A 2,4 km` dentro de la lista de
   presupuestos recibidos para una solicitud.

El cálculo se resuelve íntegramente en el backend. El frontend **no** solicita
permisos de geolocalización al enviar un presupuesto ni al consultar la lista.

### 1.1. Estado del código al cierre de la US

| Componente | Ubicación | Estado |
|------------|-----------|--------|
| Tabla `quotations` + índice | `V110__quotations.sql` | Implementado |
| Entidad y estados | `entity/Quotation.java`, `QuotationStatus.java` | Implementado |
| Cálculo Haversine | `service/util/HaversineCalculator.java` | Implementado (US 19A) |
| Creación y consulta | `QuotationServiceImpl.java` | Implementado |
| Endpoint profesional | `ProfessionalQuotationController.java` | Implementado |
| Endpoint cliente | `ClientQuotationController.java` | Implementado |
| DTOs de lectura | `QuotationSummaryDTO`, `QuotationResponseDTO`, `QuotationPreviewDTO` | Implementado |
| Lista de presupuestos del Cliente | `ClientQuotationsPage.tsx` | Implementado en esta US |
| Tarjeta con badge | `ClientQuotationCard.tsx` | Implementado en esta US |
| Badge en el detalle del Profesional | `QuotationSentIndicator.tsx` | Implementado en esta US |

---

## 2. Reglas de Negocio

### 2.1. Resolución de coordenadas del Profesional

El backend determina el origen geográfico del profesional con una cascada
estricta:

| Prioridad | Origen | Condición |
|-----------|--------|-----------|
| 1 | `last_latitude` / `last_longitude` | No nulas, finitas, dentro de rango y `last_location_updated_at >= now - 15 min` |
| 2 | `coverage_latitude` / `coverage_longitude` | Fallback si la ubicación dinámica no existe o está obsoleta |
| — | Sin origen | `distanceKm = null` |

La vigencia se evalúa con `Professional.isLocationFresh(now)`, que usa
`LOCATION_STALENESS_THRESHOLD = Duration.ofMinutes(15)`.

- El límite es inclusivo: una ubicación de hace exactamente 15:00 minutos
  todavía es vigente.
- Una ubicación de hace 15:01 minutos se descarta.
- Una coordenada fuera de rango (`|lat| > 90`, `|lon| > 180`) o no finita
  invalida la ubicación dinámica y fuerza el fallback.

### 2.2. Cálculo y congelamiento

Al crear una cotización, dentro de la misma transacción:

1. Se cargan la solicitud y el profesional.
2. Se resuelve el par de coordenadas del profesional según la cascada.
3. Se invoca
   `HaversineCalculator.calculateDistance(profLat, profLon, serviceLat, serviceLon)`.
4. El resultado se redondea a un decimal con `HALF_UP` (radio terrestre
   6371 km).
5. Se persiste en `quotations.distance_km` junto con el resto del presupuesto.

El valor queda **congelado**. Cambios posteriores en la ubicación del
profesional no alteran los presupuestos ya enviados.

`HaversineCalculator.calculateDistance` devuelve `null` —sin lanzar error—
cuando falta alguna coordenada o cuando algún valor no es finito.

### 2.3. Privacidad

- Los DTOs públicos exponen únicamente `distanceKm`.
- Nunca se exponen `lastLatitude`, `lastLongitude`, `coverageLatitude`,
  `coverageLongitude`, `serviceLatitude` ni `serviceLongitude`.
- El `professionalId` expuesto al Cliente es el UUID público
  (`Professional.publicId`), no el identificador interno.

### 2.4. Experiencia sin fricción

- El formulario de envío de presupuesto del Profesional no invoca
  `navigator.geolocation`.
- La captura de ubicación pertenece a la US 19B (sincronización pasiva del
  profesional) y a la publicación de la solicitud.
- Al consultar presupuestos, el Cliente tampoco recibe prompts de ubicación.

---

## 3. Modelo de Datos

### 3.1. Tabla `quotations` (`V110__quotations.sql`)

```sql
CREATE TABLE IF NOT EXISTS quotations (
    id                  BIGSERIAL PRIMARY KEY,
    service_request_id  BIGINT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
    professional_id     BIGINT NOT NULL REFERENCES professionals(id),
    amount              NUMERIC(12, 2) NOT NULL,
    estimated_minutes   INT NOT NULL,
    note                TEXT,
    distance_km         DOUBLE PRECISION,
    status              VARCHAR(30) NOT NULL DEFAULT 'SENT',
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT chk_quotation_amount_positive  CHECK (amount > 0),
    CONSTRAINT chk_quotation_minutes_positive CHECK (estimated_minutes > 0),
    CONSTRAINT uq_quotation_per_request_prof  UNIQUE (service_request_id, professional_id)
);
```

Índices: `service_request_id`, `professional_id` y `status`.

### 3.2. Estados

`QuotationStatus`: `SENT`, `ACCEPTED`, `REJECTED`, `CANCELLED`.

La creación siempre persiste `SENT`. Los demás estados quedan reservados para
historias posteriores.

---

## 4. Contratos de Lectura

### 4.1. `QuotationSummaryDTO` — Cliente

```json
{
  "id": 101,
  "professionalId": "00000000-0000-0000-0000-000000000042",
  "professionalName": "Juan García",
  "professionalImageUrl": "https://cdn.altoque.com/juan.jpg",
  "amount": 45000.00,
  "estimatedMinutes": 180,
  "note": "Incluye mano de obra y materiales básicos.",
  "distanceKm": 3.2,
  "status": "SENT",
  "createdAt": "2026-10-26T18:00:00Z"
}
```

- `distanceKm` puede ser `null`.
- No incluye coordenadas ni datos de contacto.
- Orden: más recientes primero (`created_at DESC`).

### 4.2. `QuotationResponseDTO` — Profesional (respuesta de creación)

```json
{
  "id": 101,
  "serviceRequestId": 2003,
  "amount": 45000.00,
  "estimatedMinutes": 180,
  "note": "Incluye mano de obra y materiales básicos.",
  "distanceKm": 3.2,
  "status": "SENT",
  "createdAt": "2026-10-26T18:00:00Z"
}
```

### 4.3. `QuotationPreviewDTO` — Profesional (detalle de solicitud)

Se incluye en `myQuotation` del detalle de US 4A:

```json
{
  "id": 101,
  "amount": 45000.00,
  "estimatedMinutes": 180,
  "distanceKm": 3.2,
  "status": "SENT",
  "createdAt": "2026-10-26T18:00:00Z"
}
```

`distanceKm` se agregó en la US 19C para que el Profesional también vea la
distancia congelada de su propio presupuesto.

---

## 5. API Endpoints

### 5.1. Crear presupuesto — Profesional

- **Método**: `POST /api/v1/professionals/me/service-requests/{requestId}/quotations`
- **Rol**: `PROFESSIONAL` (regla `/api/v1/professionals/me/**`)
- **Body**:
  ```json
  { "amount": 45000.00, "estimatedMinutes": 180, "note": "Materiales incluidos" }
  ```
- **Validaciones**:
  - `amount`: requerido, `> 0`, máximo 2 decimales.
  - `estimatedMinutes`: requerido, entero `> 0`.
  - `note`: opcional, máximo 2000 caracteres.
- **Respuestas**:
  - `201 Created` → `QuotationResponseDTO`.
  - `400 Bad Request` → error de validación.
  - `403 Forbidden` → cuenta profesional no habilitada.
  - `404 Not Found` → solicitud inexistente, no visible o de otro oficio.
  - `409 Conflict` → solicitud no cotizable, solicitud propia o presupuesto
    duplicado del mismo profesional.

### 5.2. Consultar presupuestos — Cliente

- **Método**: `GET /api/v1/clients/me/service-requests/{requestId}/quotations`
- **Rol**: `CLIENT` (regla `/api/v1/clients/me/service-requests/**`)
- **Respuesta**: `200 OK` con `QuotationSummaryDTO[]` (puede ser `[]`).
- **Autorización por recurso**: si la solicitud no pertenece al cliente, el
  backend responde `404`.

---

## 6. Frontend

### 6.1. Ruta y navegación

- Ruta nueva: `/solicitudes/:id/presupuestos`.
- Protegida para `CLIENT`.
- Accesible desde cada tarjeta de "Mis solicitudes" mediante el botón
  "Ver presupuestos".

### 6.2. Lista de presupuestos

- `ClientQuotationsPage` carga los presupuestos mediante
  `useClientQuotations`.
- Estados: carga, vacío, error con reintento, listo.
- Cada elemento usa `ClientQuotationCard`.

### 6.3. Badge de distancia

- Si `distanceKm != null` y es finito/no negativo:
  - Se renderiza un badge con ícono `MapPin` y el texto
    `formatDistanceBadge(distanceKm)`.
  - Formato es-AR: `3.2 → "A 3,2 km"`.
  - `data-testid="quotation-distance-badge"`.
- Si `distanceKm` es `null` o inválido:
  - Se muestra `"Distancia no disponible"`.
  - Nunca se muestra `"A 0,0 km"` como sustituto.
- El badge no se muestra cuando la distancia es desconocida.

### 6.4. Detalle del Profesional

- `QuotationSentIndicator` muestra `distanceKm` junto al monto y los minutos
  cuando el backend lo informa.
- Si el backend previo no envía el campo, el indicador sigue funcionando sin
  romper (campo opcional en el tipo).

---

## 7. Escenarios de Aceptación

### Escenario 1 — Ubicación dinámica vigente

**Given** un profesional con última ubicación de hace 5 minutos y una solicitud
con coordenadas,  
**When** envía un presupuesto,  
**Then** se usa la ubicación dinámica, se calcula la distancia y se persiste
redondeada a un decimal.

### Escenario 2 — Fallback a cobertura

**Given** una última ubicación de hace más de 15 minutos y coordenadas de
cobertura configuradas,  
**When** se crea el presupuesto,  
**Then** se usa la cobertura y `distanceKm` se calcula desde ese origen.

### Escenario 3 — Distancia desconocida

**Given** que falta la ubicación del profesional o las coordenadas de la
solicitud,  
**When** se crea el presupuesto,  
**Then** `distance_km` se persiste como `null` y la UI muestra
`"Distancia no disponible"`.

### Escenario 4 — Inmutabilidad

**Given** un presupuesto con `distanceKm = 3.5`,  
**When** el profesional actualiza su ubicación,  
**Then** la consulta del Cliente sigue devolviendo `3.5`.

### Escenario 5 — Privacidad

**Given** un Cliente consultando sus presupuestos,  
**When** el backend responde,  
**Then** el JSON contiene `distanceKm` y no contiene coordenadas.

### Escenario 6 — Visualización del Cliente

**Given** una solicitud con presupuestos recibidos,  
**When** el Cliente abre `/solicitudes/{id}/presupuestos`,  
**Then** cada tarjeta muestra el badge `"A 3,2 km"` (o el fallback) y los datos
del profesional, sin coordenadas.

---

## 8. Casos Borde

| Caso | Comportamiento esperado |
|------|--------------------------|
| Ubicación de exactamente 15 minutos | Se considera vigente |
| Ubicación de 15:01 minutos | Se descarta y se usa cobertura |
| Coordenada `NaN` / `Infinity` | Haversine devuelve `null` |
| Distancia `< 0.05 km` | Redondeo a `0.0`; la UI muestra `"A 0,0 km"` |
| Distancia `null` | UI muestra `"Distancia no disponible"` |
| Presupuesto duplicado | `409 Conflict` por `UNIQUE` |
| Solicitud en `HIRED` / `COMPLETED` / `CANCELLED` | `409 Conflict` |
| Solicitud propia del profesional | `409 Conflict` |
| Profesional sin el oficio | `404 Not Found` |
| Solicitud de otro Cliente | `404 Not Found` |

---

## 9. Restricciones Técnicas

- Cálculo local con Haversine; sin PostGIS ni APIs externas.
- Sin prompts de geolocalización en el flujo de presupuestos.
- Un presupuesto por par `(service_request_id, professional_id)`.
- La distancia es un dato derivado de solo lectura: no se recalcula en
  consultas.
- Redondeo de presentación a un decimal (`HALF_UP`).
- El frontend usa `Intl` solo para moneda/fechas; la distancia usa el
  formateador determinista `formatDistanceBadge`.

---

## 10. Criterios de Verificación

1. `./mvnw test` en `altoque_backend` en verde.
2. `npm run typecheck` en `altoque_frontend` sin errores.
3. `npm run test` en `altoque_frontend` en verde.
4. Tests específicos:
   - `QuotationServiceImplTest`: cascada de distancia y `null`.
   - `QuotationIT`: creación, congelamiento, privacidad y consulta.
   - `quotationService.test.ts`: contrato de listado y errores.
   - `useClientQuotations.test.ts`: carga y reintento.
   - `ClientQuotationCard.test.tsx`: badge y fallback.
   - `ClientQuotationsPage.test.tsx`: integración de la lista.
