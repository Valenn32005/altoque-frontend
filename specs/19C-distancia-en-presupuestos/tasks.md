# Tasks: US 19C — Distancia en Presupuestos (Frontend)

**Repositorio**: `altoque_frontend`  
**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)  
**Estado**: Completado

---

## Fase 1 — Contrato de tipos

- [x] Agregar `QuotationSummary` en `src/types/quotation.ts` con paridad a
      `QuotationSummaryDTO` (incluye `distanceKm`).
- [x] Agregar `isQuotationSummary` e `isQuotationSummaryList`.
- [x] Agregar `distanceKm?: number | null` a `ProfessionalQuotationPreview`.
- [x] Extender `isProfessionalQuotationPreview` para validar la distancia
      opcional.
- [x] Mantener `QuotationResponse` con `distanceKm` obligatorio.

## Fase 2 — Servicio

- [x] Extender `IQuotationService` con
      `listForRequest(requestId): Promise<readonly QuotationSummary[]>`.
- [x] Agregar `CLIENT_QUOTATION_BASE_PATH =
      /api/v1/clients/me/service-requests`.
- [x] Implementar `GET .../{requestId}/quotations` en `quotationRealService`.
- [x] Validar `requestId` positivo antes de la llamada.
- [x] Validar la forma de la respuesta con `isQuotationSummaryList`.
- [x] Reutilizar `mapError` y `QuotationApiError`.
- [x] Implementar `listForRequest` en el mock en memoria con la distancia
      congelada.

## Fase 3 — Hook

- [x] Crear `src/hooks/useClientQuotations.ts`.
- [x] Estados `idle`, `loading`, `success`, `error`.
- [x] Exponer `quotations`, `error` y `reload`.
- [x] Proteger contra desmontaje y respuestas fuera de orden.
- [x] No invocar geolocalización.

## Fase 4 — UI

- [x] Crear `ClientQuotationCard` con datos públicos del profesional.
- [x] Mostrar monto, minutos estimados y nota.
- [x] Mostrar badge de distancia `A 3,2 km` con ícono `MapPin`.
- [x] `data-testid="quotation-distance-badge"`.
- [x] Mostrar `"Distancia no disponible"` cuando `distanceKm` es `null` o
      inválido.
- [x] No mostrar `"A 0,0 km"` como fallback.
- [x] No renderizar coordenadas del profesional ni de la solicitud.
- [x] Enlazar al perfil público del profesional.
- [x] Crear `ClientQuotationsPage` con estados carga, vacío, error y listo.
- [x] Parsear el id con `parseSolicitudRouteId`.
- [x] Agregar ruta `/solicitudes/:id/presupuestos` solo para `CLIENT`.
- [x] Agregar constante `clientQuotationListPath`.
- [x] Agregar botón "Ver presupuestos" en "Mis solicitudes".
- [x] Mostrar la distancia en `QuotationSentIndicator` del Profesional.

## Fase 5 — Pruebas

- [x] `src/types/quotation.test.ts`: guardas de resumen, lista y preview.
- [x] `src/services/quotationService.test.ts`: GET, `distanceKm: null`,
      respuesta inválida, `requestId` inválido y `404`.
- [x] `src/services/quotationService.mock.test.ts`: listado con distancia y
      listado vacío.
- [x] `src/hooks/useClientQuotations.test.ts`: carga, error, reintento,
      `idle` y cambio de solicitud.
- [x] `src/components/solicitudes/ClientQuotationCard.test.tsx`: badge,
      fallback, datos públicos y enlace al perfil.
- [x] `src/pages/ClientQuotationsPage.test.tsx`: listado, vacío, error e id
      inválido.
- [x] `src/components/solicitudes/QuotationSentIndicator.test.tsx`: distancia
      presente y ausente.

## Fase 6 — Documentación

- [x] `specs/19C-distancia-en-presupuestos/spec.md` alineado al contrato real.
- [x] `specs/19C-distancia-en-presupuestos/plan.md` con arquitectura as-built.
- [x] `specs/19C-distancia-en-presupuestos/tasks.md` (este archivo).

## Fase 7 — Verificación

- [x] Ejecutar `npm run typecheck`.
- [x] Ejecutar `npm run test`.
- [x] Confirmar suite 100% verde (138 archivos, 1356 tests).

---

## Comandos de verificación

```bash
cd altoque_frontend
npm run typecheck
npm run test
```

Resultado esperado:

- `tsc --noEmit` sin errores.
- Todos los archivos y casos de Vitest aprobados.

---

## Archivos creados

- `src/hooks/useClientQuotations.ts`
- `src/hooks/useClientQuotations.test.ts`
- `src/components/solicitudes/ClientQuotationCard.tsx`
- `src/components/solicitudes/ClientQuotationCard.test.tsx`
- `src/pages/ClientQuotationsPage.tsx`
- `src/pages/ClientQuotationsPage.test.tsx`
- `specs/19C-distancia-en-presupuestos/spec.md`
- `specs/19C-distancia-en-presupuestos/plan.md`
- `specs/19C-distancia-en-presupuestos/tasks.md`

## Archivos modificados

- `src/types/quotation.ts`
- `src/types/quotation.test.ts`
- `src/services/quotationService.ts`
- `src/services/quotationService.test.ts`
- `src/services/quotationService.mock.ts`
- `src/services/quotationService.mock.test.ts`
- `src/components/solicitudes/QuotationSentIndicator.tsx`
- `src/components/solicitudes/QuotationSentIndicator.test.tsx`
- `src/pages/MisSolicitudesPage.tsx`
- `src/constants/routes.ts`
- `src/App.tsx`

---

## Criterios de aceptación funcionales

1. El Cliente accede desde "Mis solicitudes" a "Ver presupuestos".
2. La lista muestra un badge por presupuesto cuando `distanceKm` existe.
3. El badge usa formato es-AR (`A 3,2 km`).
4. Si no hay distancia, se muestra el fallback y no un valor inventado.
5. Ninguna pantalla expone coordenadas.
6. El Profesional ve la distancia de su presupuesto en el detalle.
7. `npm run typecheck` y `npm run test` quedan en verde.
