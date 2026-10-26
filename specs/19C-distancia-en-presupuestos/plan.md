# Implementation Plan: US 19C — Exposición de Distancia en Presupuestos Enviados

**Branch**: `feature/us-19c-distancia-en-presupuestos`  
**Date**: 2026-10-26  
**Spec**: [spec.md](./spec.md)  
**Status**: Draft  

---

## 1. Summary

Introducir el módulo de cotizaciones (`quotations`) desde cero: migración de base de datos, entidad JPA, endpoints de creación (profesional) y consulta (cliente), cálculo pasivo de distancia mediante `HaversineCalculator` usando la mejor ubicación disponible del profesional (Prioridad 1: ubicación dinámica vigente < 15 min; Prioridad 2: ubicación de cobertura como fallback) y visualización de la distancia congelada en los presupuestos recibidos por el cliente.

---

## 2. Technical Context & Baseline Architecture

- **Backend**: Java 17, Spring Boot 3.3.4, Spring Data JPA, Spring Security JWT, Flyway, Bean Validation.
- **Frontend**: TypeScript, React 18, Vite, Tailwind CSS, Axios.
- **Base de Datos**: PostgreSQL 16 (prod/dev), H2 en modo PostgreSQL (tests).
- **Última migración existente**: `V109__professional_last_location_tracking.sql`.
- **Siguiente migración para esta US**: `V110__quotations.sql`.
- **Componentes preexistentes clave**:
  - `HaversineCalculator.java`: cálculo de distancia geodésica, ya probado.
  - `Professional.java`: posee `lastLatitude`, `lastLongitude`, `lastLocationUpdatedAt`, `coverageLatitude`, `coverageLongitude`.
  - `ServiceRequest.java`: posee `serviceLatitude`, `serviceLongitude`.
  - `ServiceRequestStatus.OPEN` / `IN_QUOTATION`: estados que permiten recibir cotizaciones.
  - `QuotationNotificationPort` / `QuotationCancellationPort`: stubs que se reemplazarán con la implementación real en esta historia.

---

## 3. Architecture & Data Model Changes

### 3.1. Migración `V110__quotations.sql`

```sql
CREATE TABLE quotations (
    id                 BIGSERIAL PRIMARY KEY,
    service_request_id BIGINT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
    professional_id    BIGINT NOT NULL REFERENCES professionals(id),
    amount             NUMERIC(12, 2) NOT NULL,
    estimated_days     INT,
    note               TEXT,
    distance_km        DOUBLE PRECISION,
    status             VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    created_at         TIMESTAMP NOT NULL DEFAULT now(),
    updated_at         TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT chk_quotation_amount_positive CHECK (amount > 0),
    CONSTRAINT uq_quotation_per_request_prof UNIQUE (service_request_id, professional_id)
);

CREATE INDEX idx_quotations_request      ON quotations (service_request_id);
CREATE INDEX idx_quotations_professional ON quotations (professional_id);
```

### 3.2. Entidad JPA `Quotation`

**Paquete**: `com.altoque.backend.entity`

```java
@Entity
@Table(name = "quotations")
public class Quotation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "service_request_id", nullable = false)
    private ServiceRequest serviceRequest;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "professional_id", nullable = false)
    private Professional professional;
    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;
    @Column(name = "estimated_days") private Integer estimatedDays;
    @Column(name = "note", columnDefinition = "TEXT") private String note;
    @Column(name = "distance_km") private Double distanceKm;
    @Enumerated(EnumType.STRING) @Column(name = "status", nullable = false, length = 30)
    private QuotationStatus status;
    @CreationTimestamp @Column(name = "created_at", updatable = false) private Instant createdAt;
    @UpdateTimestamp  @Column(name = "updated_at") private Instant updatedAt;
}
```

### 3.3. Enum `QuotationStatus`

`PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`

---

## 4. Lógica de Resolución de Distancia: `QuotationDistanceResolver`

**Paquete**: `com.altoque.backend.service.util`

Esta clase de utilidad centraliza la jerarquía de fallback:

```
1. ¿professional.lastLocationUpdatedAt ≤ 15 min ago?
       SÍ → usar (lastLatitude, lastLongitude)
       NO → ir a 2
2. ¿coverage_latitude y coverage_longitude no nulos?
       SÍ → usar (coverageLatitude, coverageLongitude)
       NO → retornar null (distancia indeterminada)
3. ¿serviceRequest.serviceLatitude y serviceLongitude no nulos?
       SÍ (junto con punto 1 o 2) → HaversineCalculator.calculateDistance(...)
       NO → retornar null
```

Retorna `Double distanceKm` (redondeado a 1 decimal) o `null`.

---

## 5. API Endpoints & Contracts

### 5.1. Creación de Presupuesto — Profesional

- **Endpoint**: `POST /api/v1/professionals/me/service-requests/{requestId}/quotations`
- **Controller**: `ProfessionalQuotationController` (nuevo)
- **Rol requerido**: `PROFESSIONAL`
- **Request**:
  ```json
  { "amount": 45000.00, "estimatedDays": 3, "note": "Incluye materiales básicos." }
  ```
- **Validaciones**:
  - `amount`: `@NotNull @Positive`
  - `estimatedDays`: `@Min(1)` si presente
  - `note`: `@Size(max = 1000)` si presente
  - La solicitud debe estar en estado `OPEN` o `IN_QUOTATION`; de lo contrario `409 Conflict`.
  - El profesional no puede tener un presupuesto previo activo para la misma solicitud; de lo contrario `409 Conflict`.
- **Acción del servicio**:
  1. Cargar la `ServiceRequest` por `requestId`, verificar visibilidad para el profesional autenticado.
  2. Resolver coordenadas del profesional vía `QuotationDistanceResolver`.
  3. Calcular `distanceKm`.
  4. Crear y persistir `Quotation` con `status = PENDING` y `distanceKm` calculado.
  5. Si la solicitud estaba en `OPEN`, transicionarla a `IN_QUOTATION`.
- **Response**: `201 Created` con `QuotationDTO`.

### 5.2. Consulta de Presupuestos de una Solicitud — Cliente

- **Endpoint**: `GET /api/v1/clients/me/service-requests/{id}/quotations`
- **Controller**: `ClientQuotationController` (nuevo)
- **Rol requerido**: `CLIENT`
- **Response**: `200 OK` con `List<QuotationSummaryDTO>`.
- **DTO de respuesta** (`QuotationSummaryDTO`):
  ```json
  {
    "id": 101,
    "professionalId": "uuid-xxx",
    "professionalName": "Juan García",
    "professionalImageUrl": "...",
    "coverageZone": "Zona Norte",
    "amount": 45000.00,
    "estimatedDays": 3,
    "note": "Incluye materiales básicos.",
    "distanceKm": 3.2,
    "status": "PENDING",
    "createdAt": "2026-10-26T18:00:00Z"
  }
  ```
  > **Las coordenadas del profesional nunca se incluyen en este DTO.**

---

## 6. Frontend Architecture

### 6.1. Tipos (`altoque_frontend/src/types/`)
- `quotation.ts`: Definir `QuotationSummaryItem`, `CreateQuotationRequest`, estados de error.

### 6.2. Servicio (`altoque_frontend/src/services/`)
- `quotationService.ts`:
  - `sendQuotation(requestId, input: CreateQuotationRequest): Promise<QuotationSummaryItem>`
  - `getQuotationsForRequest(requestId): Promise<readonly QuotationSummaryItem[]>`

### 6.3. Hooks (`altoque_frontend/src/hooks/`)
- `useSendQuotation.ts`: Mutación para envío del presupuesto.
- `useQuotations.ts`: Lectura de presupuestos de una solicitud.

### 6.4. Componentes

**Profesional — Envío de presupuesto**:
- `QuotationForm.tsx` (nuevo): Formulario con campos `amount`, `estimatedDays`, `note`.
  - **Sin ningún prompt de geolocalización**. Envía directamente al backend.

**Cliente — Visualización de presupuestos**:
- `QuotationCard.tsx` (nuevo): Tarjeta de presupuesto recibido.
  - Si `distanceKm != null` → badge `"A {distanceKm} km"` con icono `MapPin`.
  - Si `distanceKm == null` → texto de zona de cobertura (`coverageZone`).

---

## 7. Testing Strategy

### 7.1. Backend

- **`QuotationDistanceResolverTest`**: Unit test de los tres caminos de fallback:
  - Ubicación dinámica vigente (< 15 min) → usa `lastLatitude/Longitude`.
  - Ubicación dinámica obsoleta (> 15 min) + cobertura configurada → usa `coverage_*`.
  - Ninguna coordenada disponible → retorna `null`.
- **`ProfessionalQuotationControllerTest`**: Integration test WebMvc:
  - `201` con `distanceKm` correcto.
  - `409` al cotizar una solicitud ya cotizada por el mismo profesional.
  - `409` al cotizar una solicitud en estado `HIRED`.
  - Verifica que el JSON de respuesta no contenga coordenadas del profesional.
- **`ClientQuotationControllerTest`**: Integration test WebMvc:
  - `200` con lista de presupuestos, verificando presencia de `distanceKm` y ausencia de coordenadas.
  - `403` si un profesional intenta acceder al endpoint de cliente.

### 7.2. Frontend

- **`QuotationForm.test.tsx`**: Verifica que el formulario no llame a `navigator.geolocation` y que emita el payload correcto.
- **`QuotationCard.test.tsx`**:
  - Con `distanceKm = 3.2` → muestra `"A 3.2 km"`.
  - Con `distanceKm = null` → muestra `coverageZone`.
  - Verifica que no se renderice ningún atributo de coordenadas en el DOM.
