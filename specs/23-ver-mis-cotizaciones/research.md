# Research: US 23 — Ver Mis Cotizaciones (Frontend)

## Technical Context & Decisions

### Decision 1: Ubicación de Rutas y Navegación
- **Ruta seleccionada**: `/mis-cotizaciones` (constante `PROFESSIONAL_QUOTATIONS_PATH = '/mis-cotizaciones'`).
- **Control de Acceso**: Protegida con `<ProtectedRoute allowedRoles={['PROFESSIONAL']}>`.
- **Integración en Navegación**:
  - En la barra lateral (`DashboardLayout`), cuando el rol es `PROFESSIONAL`, se añade el icono de cotizaciones / propuestas (por ejemplo `FileText` o `Receipt` de `lucide-react`) con enlace a `/mis-cotizaciones`.
  - En el menú de usuario de la cabecera (`Header` y `DashboardLayout`), se añade el acceso "Mis cotizaciones" para profesionales.
  - En el Dashboard (`DashboardPage`), en la sección de presupuestos o accesos rápidos de profesionales, se brinda enlace hacia `/mis-cotizaciones`.
- **Alternativas consideradas**:
  - `/cotizaciones`: Podría confundirse con la vista del cliente o no ser explícita sobre la pertenencia al usuario actual. `/mis-cotizaciones` es consistente con `/mis-solicitudes` y `/mi-disponibilidad`.

### Decision 2: Arquitectura del Módulo y Separación de Responsabilidades
- **Principio I de la Constitución AlToque**: `Component (UI) -> Service (API Client) -> Backend API`.
- **Tipos (`src/types/quotation.ts`)**:
  - Extender con interfaces estrictas:
    - `ProfessionalQuotationSummary`: id, amount, estimatedMinutes, status, createdAt, serviceRequest: { id, title, status }, client: { id, fullName }.
    - `PagedProfessionalQuotationSummary`: content, page, size, totalElements, totalPages, isLast, hasNext.
    - `ProfessionalQuotationDetail`: id, amount, estimatedMinutes, note, distanceKm, status, createdAt, updatedAt, serviceRequest: { id, title, description, status, addressStreet, addressCity, createdAt }, client: { id, firstName, lastName, phone, avatarUrl }.
    - `ProfessionalQuotationStatusFilter`: 'ALL' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED'.
  - Type guards: `isProfessionalQuotationSummary`, `isPagedProfessionalQuotationSummary`, `isProfessionalQuotationDetail`.
- **Servicios (`src/services/quotationService.ts` & `quotationService.mock.ts`)**:
  - `listMyQuotations(params?: { status?: QuotationStatus; page?: number; size?: number }): Promise<PagedProfessionalQuotationSummary>` -> `GET /api/v1/professionals/me/quotations`.
  - `getMyQuotationDetail(id: number): Promise<ProfessionalQuotationDetail>` -> `GET /api/v1/professionals/me/quotations/{id}`.
  - Implementación espejo en `quotationService.mock.ts` para desarrollo local y tests sin backend (`VITE_ENABLE_MOCK_API=true`).
- **Hooks (`src/hooks/useProfessionalQuotations.ts` & `src/hooks/useProfessionalQuotationDetail.ts`)**:
  - Orquestan estado de carga (`isLoading`), errores (`error`), recarga (`refetch`), paginación y filtro de estado.
- **Componentes (`src/pages/ProfessionalQuotationsPage.tsx`, `src/components/quotations/...`)**:
  - Vista principal con tabs/pills de filtrado (`Todas`, `Enviadas`, `Aceptadas`, `Rechazadas`, `Canceladas`), selector o modal para ver detalle completo, estado vacío personalizado con llamado a la acción para buscar solicitudes (`/solicitudes`), y enlaces a `/solicitudes/:id`.

### Decision 3: Cumplimiento de Reglas de Geolocalización y Paridad con Backend
- El frontend no invoca APIs del navegador para calcular distancias ni coordenadas. La distancia (`distanceKm`) viene congelada desde el backend o mock.
- Los estados de cotización son estrictamente `SENT`, `ACCEPTED`, `REJECTED`, `CANCELLED`.
- Manejo de respuestas 401/403/404 según la especificación de OpenAPI.

## Summary of Resolution

Todas las incógnitas técnicas quedan resueltas y alineadas con la Constitución del proyecto y los contratos REST existentes en el backend.
