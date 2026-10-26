# Implementation Plan: US 19C — Exposición de Distancia en Presupuestos Enviados

**Branch**: `feature/us-19c-distancia-en-presupuestos`  
**Date**: 2026-10-26  
**Spec**: [spec.md](./spec.md)  
**Status**: Implementado  
**Repositorios**: `altoque_backend` / `altoque_frontend`

---

## 1. Resumen

La US 19C no crea un nuevo mecanismo de cálculo: reutiliza la distancia que la
US 4B congela al crear el presupuesto con `HaversineCalculator`. El trabajo de
esta historia es **exponerla y visualizarla** de forma consistente:

- Backend: confirmar `distanceKm` en los DTOs de consulta del Cliente y del
  Profesional, y agregarlo al `QuotationPreviewDTO` que viaja en el detalle de
  la solicitud.
- Frontend: construir la lista de presupuestos recibidos por el Cliente y
  mostrar el badge de distancia en cada tarjeta.
- Verificación: dejar la suite completa en verde.

---

## 2. Contexto Técnico

| Capa | Stack |
|------|-------|
| Backend | Java 17, Spring Boot 3.3.4, Spring Data JPA, Spring Security JWT, Flyway, Bean Validation |
| Frontend | TypeScript, React 19, Vite, Tailwind CSS, Axios, React Router |
| Base de datos | PostgreSQL 16 (dev/prod), H2 modo PostgreSQL (tests) |
| Migración del módulo | `V110__quotations.sql` |
| Cálculo geodésico | `HaversineCalculator` (US 19A) |
| Ubicación del profesional | `Professional.isLocationFresh` (US 19B) |

### 2.1. Piezas reutilizadas

- `Professional.LOCATION_STALENESS_THRESHOLD = 15 min`.
- `Professional.isLocationFresh(now)` valida nulos, finitud y rangos.
- `HaversineCalculator.calculateDistance(...)` redondea a 1 decimal con
  `HALF_UP` y devuelve `null` ante datos faltantes/no finitos.
- `formatDistanceBadge(...)` en el frontend formatea `2.4 → "A 2,4 km"`.
- `SolicitudStatusBadge`/estilos de tarjetas existentes para mantener la UI
  coherente.

---

## 3. Backend

### 3.1. Persistencia y entidad (ya existente)

- `quotations.distance_km DOUBLE PRECISION NULL`.
- `Quotation.distanceKm` mapeado sin recálculo en lectura.
- `QuotationStatus.SENT` como estado inicial.
- Restricción `UNIQUE (service_request_id, professional_id)`.

No se requiere una migración nueva para la US 19C: la columna ya existe desde
la US 4B.

### 3.2. Resolución de distancia

Archivo: `service/impl/QuotationServiceImpl.java`

```
resolveDistanceKm(professional, serviceRequest):
    now = Instant.now()
    if professional.isLocationFresh(now):
        origin = (lastLatitude, lastLongitude)
    else:
        origin = (coverageLatitude, coverageLongitude)
    return HaversineCalculator.calculateDistance(
        origin.lat, origin.lon,
        serviceRequest.serviceLatitude, serviceRequest.serviceLongitude)
```

Propiedades:

- Inclusivo en el umbral de 15 minutos.
- Fallback automático a cobertura.
- `null` si no hay origen o destino.
- Se ejecuta una sola vez, antes de `saveAndFlush`.

### 3.3. DTOs

| DTO | Uso | Campo `distanceKm` |
|-----|-----|--------------------|
| `QuotationResponseDTO` | Respuesta de creación al Profesional | Sí |
| `QuotationSummaryDTO` | Lista del Cliente | Sí |
| `QuotationPreviewDTO` | `myQuotation` del detalle del Profesional | Sí (agregado en US 19C) |

Cambio aplicado:

```java
// QuotationPreviewDTO
Long id, BigDecimal amount, Integer estimatedMinutes,
Double distanceKm, String status, Instant createdAt
```

`ProfessionalServiceRequestServiceImpl.toQuotationPreview` propaga
`quotation.getDistanceKm()`.

No se agregan coordenadas a ningún DTO.

### 3.4. Endpoints

| Endpoint | Rol | Respuesta |
|----------|-----|-----------|
| `POST /api/v1/professionals/me/service-requests/{id}/quotations` | PROFESSIONAL | `201` + `QuotationResponseDTO` |
| `GET /api/v1/clients/me/service-requests/{id}/quotations` | CLIENT | `200` + `QuotationSummaryDTO[]` |

La seguridad se apoya en las reglas existentes de `SecurityConfig`:

- `/api/v1/professionals/me/**` → `PROFESSIONAL`.
- `GET /api/v1/clients/me/service-requests/**` → `CLIENT`.

La pertenencia de la solicitud se valida en el servicio con
`findByIdAndClientId`, por lo que un Cliente ajeno recibe `404`.

### 3.5. Pruebas backend

- `QuotationServiceImplTest`
  - Usa ubicación fresca.
  - Usa cobertura cuando la ubicación está obsoleta.
  - Devuelve `null` sin coordenadas de profesional o solicitud.
  - Mapea correctamente `QuotationSummaryDTO` con `distanceKm`.
- `QuotationIT`
  - Crea y congela la distancia.
  - Fallback a cobertura.
  - `null` sin coordenadas.
  - Inmutabilidad tras mover al profesional.
  - Lista del Cliente sin coordenadas.
  - `myQuotation.distanceKm` en el detalle del Profesional.
- `ProfessionalServiceRequestServiceImplTest`: sin cambios de contrato
  obligatorios.
- `HaversineCalculatorTest`: cubre redondeo y entradas inválidas.

---

## 4. Frontend

### 4.1. Tipos (`src/types/quotation.ts`)

- `QuotationSummary`: paridad con `QuotationSummaryDTO`.
- `isQuotationSummary` / `isQuotationSummaryList`: validación defensiva de la
  respuesta.
- `ProfessionalQuotationPreview.distanceKm?: number | null`: opcional para
  tolerar backends previos.
- `isProfessionalQuotationPreview` acepta `distanceKm` ausente, `null` o
  numérico.

### 4.2. Servicio (`src/services/quotationService.ts`)

Se extiende `IQuotationService`:

```ts
submit(requestId, payload): Promise<QuotationResponse>
listForRequest(requestId): Promise<readonly QuotationSummary[]>
```

- Endpoint: `/api/v1/clients/me/service-requests/{id}/quotations`.
- Valida `requestId` positivo antes de llamar a la red.
- Valida la forma de la respuesta con `isQuotationSummaryList`.
- Reutiliza el mapeo de errores existente (`QuotationApiError`).
- El mock en memoria (`quotationService.mock.ts`) devuelve los presupuestos
  enviados en la sesión con su `distanceKm`.

### 4.3. Hook (`src/hooks/useClientQuotations.ts`)

- Entrada: `requestId: number | null`.
- Estados: `idle`, `loading`, `success`, `error`.
- Devuelve `quotations`, `error`, `reload`.
- Protege contra desmontaje y respuestas fuera de orden.
- No dispara geolocalización.

### 4.4. Componentes

**`ClientQuotationCard.tsx`**

- Avatar o iniciales del profesional.
- Enlace al perfil público (`/profesionales/{professionalId}`).
- Monto en ARS, minutos estimados y nota.
- Badge de distancia:
  - Presente si `distanceKm` es finito y `>= 0`.
  - Texto `formatDistanceBadge(distanceKm)`.
  - `data-testid="quotation-distance-badge"`.
- Fallback `"Distancia no disponible"` si es `null`/inválido.
- No renderiza coordenadas.

**`ClientQuotationsPage.tsx`**

- Ruta: `/solicitudes/:id/presupuestos`.
- `ProtectedRoute allowedRoles={['CLIENT']}`.
- Parseo seguro del id con `parseSolicitudRouteId`.
- Estados: carga, vacío, error con reintento, listo.
- Enlace de vuelta a `/solicitudes`.

**`QuotationSentIndicator.tsx`**

- Muestra la distancia congelada del presupuesto propio del Profesional
  cuando `distanceKm` está presente.
- Si no está, mantiene el comportamiento previo.

### 4.5. Integración en "Mis solicitudes"

Cada tarjeta incluye un botón **"Ver presupuestos"** que navega a
`clientQuotationListPath(request.id)`.

### 4.6. Pruebas frontend

- `quotationService.test.ts`
  - GET al endpoint correcto.
  - Acepta `distanceKm: null`.
  - Rechaza listados con forma inválida.
  - Mapea `404` y valida `requestId`.
- `quotationService.mock.test.ts`
  - Lista el presupuesto enviado con distancia.
  - Lista vacía sin envíos.
- `useClientQuotations.test.ts`
  - Carga, error, reintento, `idle` y cambio de solicitud.
- `ClientQuotationCard.test.tsx`
  - Badge `A 3,2 km`.
  - Fallback sin distancia y ausencia de `A 0,0 km`.
  - Datos públicos y sin coordenadas.
- `ClientQuotationsPage.test.tsx`
  - Lista con badge, vacío, error/reintento e id inválido.
- `QuotationSentIndicator.test.tsx`
  - Distancia del Profesional presente/ausente.
- `quotation.test.ts`
  - Guardas de `QuotationSummary`, lista y preview con `distanceKm`.

---

## 5. Estrategia de Verificación

### Backend

```bash
cd altoque_backend
./mvnw test
```

Criterio: todos los tests en verde, incluyendo `QuotationIT` y
`QuotationServiceImplTest`.

### Frontend

```bash
cd altoque_frontend
npm run typecheck
npm run test
```

Criterio: `tsc --noEmit` sin errores y todos los archivos de test aprobados.

### Verificación funcional manual (mock)

1. Con `VITE_ENABLE_MOCK_API=true`, iniciar sesión como Profesional.
2. Enviar un presupuesto a una solicitud.
3. Iniciar sesión como Cliente y abrir "Mis solicitudes".
4. Presionar "Ver presupuestos".
5. Confirmar el badge `A 2,4 km` y que no se muestran coordenadas.

---

## 6. Decisiones y Trade-offs

| Decisión | Motivo |
|----------|--------|
| Mantener el cálculo en la creación | La distancia debe quedar congelada; recalcular en lectura introduciría drift |
| No agregar `coverageZone` al DTO del Cliente | Evita exponer datos adicionales del profesional; el fallback textual alcanza para la UI |
| Agregar `distanceKm` a `QuotationPreviewDTO` | Cumple la exposición "para el profesional" sin abrir un endpoint nuevo |
| Página dedicada en lugar de expandir tarjetas | Evita N llamadas por solicitud y mantiene el listado liviano |
| Mock en memoria | Permite demo end-to-end sin backend y mantiene la paridad de contrato |
| Formato con coma decimal | Coherencia con es-AR y con US 19A/19B |

---

## 7. Riesgos y Mitigaciones

| Riesgo | Mitigación |
|--------|------------|
| Respuesta del backend sin `distanceKm` | Guardas toleran `null`/ausencia; el preview es opcional |
| Datos históricos sin distancia | Se muestra el fallback, nunca `0 km` |
| Profesional sin cobertura | Se persiste `null`; no se bloquea el envío |
| Doble envío concurrente | `UNIQUE` + captura de `DataIntegrityViolationException` |
| Acceso a solicitud ajena | `findByIdAndClientId` + `404` |
| Lista desactualizada tras enviar | `reload` del hook y navegación desde el listado |

---

## 8. Fuera de Alcance

- Aceptar, rechazar o cancelar presupuestos.
- Comparación avanzada u ordenamiento por distancia/precio.
- Notificaciones push en tiempo real.
- Mapas, PostGIS o cálculo de rutas.
- Cambios en el flujo de geolocalización de US 19B.
