# Research: US 22 — Consultar Historial de Trabajos y Liquidaciones

**Feature**: `22-consultar-historial-trabajos` | **Date**: 2026-11-13

## 1. Contexto Técnico y Arquitectura Existente

### Decisión 1: Integración con la API Backend (Paridad estricta DTO)

- **Contexto**: El repositorio hermano `Backend_AlToque` ya implementó la feature `022-profesional-historial-trabajos` bajo los controladores `ProfessionalServiceRequestController` y `ProfessionalSettlementController`.
- **Hallazgos del Backend**:
  1. `GET /api/v1/professionals/me/service-requests/history`:
     - Parámetros: `page` (base 0, default 0), `size` (1..50, default 20), `status` (`HIRED` | `COMPLETED`, opcional), `from` (`YYYY-MM-DD`, opcional), `to` (`YYYY-MM-DD`, opcional).
     - Estado backend: El backend maneja `HIRED` para trabajos contratados en curso y `COMPLETED` para finalizados.
     - DTO: `PagedProfessionalWorkHistoryDTO`:
       - `content`: Array de `ProfessionalWorkHistoryItemDTO` (`serviceRequestId`, `title`, `description`, `clientName`, `status` [HIRED/COMPLETED], `workDate` [YYYY-MM-DD], `hasFinancialSummary`).
       - `page`, `size`, `totalElements`, `totalPages`.
  2. `GET /api/v1/professionals/me/service-requests/{requestId}/financial-summary`:
     - Retorna `WorkFinancialSummaryDTO`:
       - `serviceRequestId`: number.
       - `status`: `"HIRED"` | `"COMPLETED"`.
       - `visitCharge`: number | null (visita técnica pactada en la cotización aceptada; null si no aplicó).
       - `settlement`: `{ netAmount: number, status: string, transferredAt: string }` | null.
       - `directChargeAmount`: number | null.
       - `totalCharged`: number | null (suma acumulada cobrada tras concluir; null para trabajos en curso `HIRED`).
- **Decisión**: Crear un servicio dedicado `workHistoryService.ts` en `src/services/` (con su versión mock `workHistoryService.mock.ts` y switch en base a `VITE_ENABLE_MOCK_API`) que encapsule estas llamadas HTTP a través del `apiClient`.
- **Mapeo de Estados de UI a Backend**:
  - Pestaña "En curso" en UI -> parámetro `status: 'HIRED'`.
  - Pestaña "Completados" en UI -> parámetro `status: 'COMPLETED'`.
  - En la vista de UI, `HIRED` se presenta con la etiqueta `"En curso"`.

---

## 2. Enrutamiento y Navegación

### Decisión 2: Rutas y Protección de Acceso

- **Rutas propuestas**:
  - `PROFESSIONAL_WORK_HISTORY_PATH = '/mis-trabajos'`: Pantalla principal del historial con pestañas de estado y filtros de fecha.
  - `professionalWorkSettlementPath(serviceRequestId: number) => '/mis-trabajos/' + serviceRequestId + '/liquidacion'`: Pantalla de detalle de liquidación del servicio específico.
- **Protección de rutas**: Ambas rutas se configuran en `src/App.tsx` bajo `<ProtectedRoute allowedRoles={['PROFESSIONAL']}>`, redirigiendo automáticamente a usuarios no autorizados o clientes a `/dashboard` o `/login`.
- **Layout**: Se integran dentro de la condición `isDashboard` en `src/App.tsx` para renderizar con `DashboardLayout variant="professional"`, suprimiendo Header/Footer públicos y manteniendo la barra de navegación azul institucional.
- **Acceso en barra lateral (`FloatingSidebar.tsx`)**: Se añade el ítem "Historial de trabajos" con icono representativo (`Clock` o `Briefcase`) activo cuando `pathname.startsWith(PROFESSIONAL_WORK_HISTORY_PATH)`.

---

## 3. Estado de la Interfaz y Filtros Temporales

### Decisión 3: Manejo de Pestañas y Filtro por Período

- **Pestañas de Estado**:
  - Dos estados mutuamente excluyentes: `IN_PROGRESS` (mapeado a `HIRED` en backend) y `COMPLETED`.
  - Contadores en pestañas: Para mostrar `En curso (X)` y `Completados (Y)` de forma consistente, el hook `useWorkHistory` puede consultar ambos conteos o la consulta general con el filtro de fecha activo para alimentar los badges de las pestañas.
- **Filtro de Período**:
  - Modo predeterminado: Mes actual (ej. `1 nov – 30 nov 2026`).
  - Modo personalizado: Rango con fecha `Desde` y `Hasta` en formato `YYYY-MM-DD`.
  - Validación del lado del cliente: La fecha `Hasta` debe ser igual o posterior a `Desde`. Si es anterior, se muestra un mensaje de validación inline impidiendo el despacho de la consulta.
- **Modal / Selector de Período**:
  - Permite alternar entre "Este mes · [Nombre del mes y año]" y "Rango personalizado", respetando los prototipos `us-22-3.png`.
- **Persistencia de Filtros**: Al navegar a la liquidación (`/mis-trabajos/:id/liquidacion`) y pulsar "Volver al historial", el estado de la pestaña y el rango de fechas se conserva mediante query params o estado de navegación de React Router.

---

## 4. Visualización de la Liquidación por Servicio

### Decisión 4: Renderizado Condicional Financiero según Prototipos

- De acuerdo a las capturas `us-22-6.png` hasta `us-22-10.png`:
  - **Caso 1: Trabajo Completado con Visita Técnica** (`us-22-6.png`, `us-22-10.png`):
    - Encabezado: "TOTAL COBRADO POR EL SERVICIO" con el monto en grande, subtítulo "Pesos argentinos · ARS", badge `✓ Servicio completado · Importes cobrados`.
    - Desglose:
      - Visita técnica: monto formateado (ej. `$ 8.000` o `$ 10.000`) y fecha de cobro.
      - Monto cobrado al concluir: monto liquidado (ej. `$ 52.000` o `$ 75.000`) y fecha.
      - Nota: "Total cobrado = visita técnica + cobro al concluir."
  - **Caso 2: Trabajo Completado sin Visita Técnica** (`us-22-9.png`):
    - Encabezado: "TOTAL COBRADO POR EL SERVICIO" (ej. `$ 35.000`).
    - Desglose:
      - Visita técnica: `$ 0` con texto "No aplicó una visita técnica arancelada."
      - Monto cobrado al concluir: monto total cobrado (ej. `$ 35.000`).
  - **Caso 3: Trabajo En Curso con Visita Técnica** (`us-22-7.png`):
    - Encabezado: "TOTAL COBRADO HASTA EL MOMENTO" (monto de la visita, ej. `$ 8.000`), badge `• En curso · Aún no hay cobro de cierre`.
    - Desglose:
      - Visita técnica: `$ 8.000` y fecha de cobro.
      - Monto cobrado al concluir: "Pendiente de finalización" ("El importe se mostrará cuando se complete el servicio.").
      - Nota: "El total actual incluye únicamente cobros ya realizados."
  - **Caso 4: Trabajo En Curso sin Visita Técnica** (`us-22-8.png`):
    - Encabezado: "TOTAL COBRADO HASTA EL MOMENTO": `$ 0`.
    - Desglose:
      - Visita técnica: `$ 0` ("No aplicó una visita técnica arancelada.").
      - Monto cobrado al concluir: "Pendiente de finalización".
  - **Sidebar de Contexto del Servicio**:
    - Tarjeta resumen: Badge de estado, Título del servicio, `#SRV-XXXX`, Descripción, Cliente y Fecha.
    - Tarjeta informativa: "Liquidación por servicio: Este detalle muestra solo los importes cobrados por este trabajo. No mezcla los cobros de otros servicios."

---

## 5. Estrategia de Pruebas y Simulación (Mock Mode)

### Decisión 5: Colocación y Cobertura de Tests

- **Mock Service**: `workHistoryService.mock.ts` implementará datos en memoria representativos de todos los casos de prueba de los prototipos (servicios `#SRV-2072`, `#SRV-2080`, `#SRV-2045`, `#SRV-2038`, `#SRV-2029`), permitiendo desarrollo desacoplado y testing manual con `VITE_ENABLE_MOCK_API=true`.
- **Pruebas Unitarias y de Componentes**:
  - `workHistoryService.test.ts`: Pruebas de integración HTTP con Axios mockeado.
  - `workHistoryService.mock.test.ts`: Validación de coherencia del mock en memoria.
  - `useWorkHistory.test.ts`: Pruebas del hook custom (manejo de estado, filtros, errores, recarga).
  - `ProfessionalWorkHistoryPage.test.tsx`: Pruebas de renderizado de pestañas, cambio de estado, filtro de fecha, estado vacío y estado de error con reintento.
  - `WorkSettlementDetailPage.test.tsx`: Pruebas de renderizado de liquidaciones en curso, completadas, con y sin visita técnica, y navegación de retorno.
