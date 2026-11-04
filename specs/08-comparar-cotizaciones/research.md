# Research: US 08 — Comparar Cotizaciones Recibidas por Solicitud (Frontend)

## 1. Decisiones Técnicas y Arquitectura

### Decisión 1: Mapeo y Consumo de la API Backend (US 08)
- **Contexto**: El backend expone `GET /api/v1/clients/me/service-requests/{requestId}/quotations` con parámetros opcionales de ordenamiento (`sortBy`) y filtrado (`status`). La respuesta DTO contiene `{ serviceRequest, quotations }`, donde cada cotización incluye `averageRating` y `totalReviews`.
- **Decisión**:
  1. Extender `quotationService.listForRequest` para aceptar `params?: { status?: QuotationStatus; sortBy?: QuotationSortBy }`.
  2. Implementar un mapper robusto que acepte tanto el formato nuevo de US 08 (`ServiceRequestQuotationsResponse` con `serviceRequest` y `quotations`) como el formato previo (array simple `QuotationSummary[]`) para backward compatibility.
  3. Extender `QuotationSummary` en `src/types/quotation.ts` con `averageRating?: number | null` y `totalReviews?: number`.
  4. Extender `quotationService.mock.ts` con soporte de filtrado, ordenamiento (`PRICE_ASC`, `PRICE_DESC`, `RATING_DESC`, `TIME_ASC`, `DATE_DESC`), reputación (estrellas y cantidad de trabajos) y escenarios mock correspondientes a las imágenes 8.0, 8.2 y 8.3.
- **Alternativas descartadas**:
  - Ordenar únicamente en el cliente: Descartado como única opción, pues el backend soporta los parámetros `sortBy` y `status`. Se proveerá soporte tanto en la llamada al servicio como ordenamiento optimista en memoria en el hook `useClientQuotations` para respuesta instantánea (< 100ms, SC-002).

### Decisión 2: Navegación y Vistas (Imágenes 8.0, 8.2, 8.3)
- **Contexto**: Las referencias de diseño exhiben:
  - **8.0**: Vista principal con cabecera de la solicitud (`#ID · Activa`, contador `N cotizaciones`, datos y metadatos con iconos `Wrench`, `MapPin`, `Calendar`) y tarjetas de cotizaciones recibidas con avatar, nombre, estrellas, trabajos, precio, plazo y botones "Ver perfil completo" y "Aceptar cotización".
  - **8.2**: Vista de detalle individual con navegación "← Volver a las cotizaciones" en 2 columnas: izquierda (ficha del profesional, experiencia, zonas y reseñas recientes) y derecha ("Su cotización" con precio grande, plazo, detalle de materiales/garantía y botón "Aceptar cotización").
  - **8.3**: Estado vacío con tarjeta de solicitud con badge `0 cotizaciones`, icono central `Hourglass`, título "Todavía no recibiste cotizaciones" y texto descriptivo.
- **Decisión**:
  - Mantener la ruta principal `/solicitudes/:id/presupuestos`.
  - La selección de una cotización para "Ver perfil completo" se gestiona de forma fluida mediante parámetro en la URL o estado en `ClientQuotationsPage` (ej. `?cotizacion=:quotationId` o subvista `selectedQuotation`). Al presionar "Ver perfil completo", la pantalla conmuta a la vista en 2 columnas (**8.2**). Al hacer clic en "← Volver a las cotizaciones", vuelve al listado general (**8.0**).
  - Además, el nombre o avatar del profesional puede enlazar opcionalmente a `/profesionales/:id` (US 31) en caso de querer ver el portfolio completo.
  - Para el estado vacío (**8.3**), si la lista de cotizaciones recibidas tiene longitud 0, se renderiza el bloque central con icono `Hourglass` de Lucide y los textos idénticos a la referencia visual.
- **Alternativas descartadas**:
  - Modal flotante para el detalle 8.2: Descartado, porque la referencia visual 8.2 es explícitamente una página completa dentro de `DashboardLayout` con "← Volver a las cotizaciones".

### Decisión 3: Carga de Datos del Profesional en la Vista de Detalle (8.2)
- **Contexto**: La columna izquierda de 8.2 requiere información del profesional (experiencia, zonas de trabajo y reseñas recientes de otros clientes).
- **Decisión**:
  - Al abrir el detalle de una cotización, si el perfil ampliado del profesional no está precargado, se obtiene mediante `professionalService.getProfessionalProfile(professionalId)`.
  - En modo mock o si el servicio aún no cuenta con reseñas persistidas, se proveen valores por defecto realistas y consistentes con los datos del mock (ej. "Técnica en refrigeración, 9 años de experiencia", zonas "Palermo, Recoleta, Belgrano", reseñas recientes).

### Decisión 4: Notificación en Campana Superior (8.1)
- **Contexto**: La pantalla 8.1 muestra el dropdown de notificaciones activado con el badge rojo `1` y la tarjeta de notificación verde: "Nueva cotización recibida: Valeria Ortiz cotizó tu solicitud de aire acondicionado. Hace 5 min."
- **Decisión**:
  - Modelar el tipo y mock de notificación en el componente de cabecera/notificaciones de cliente para reflejar la llegada de presupuestos nuevos, permitiendo simular el estado de notificación en la UI de acuerdo con la referencia 8.1.

---

## 2. Criterios de Ordenamiento y Filtrado

| Criterio Frontend | Parámetro Backend (`sortBy`) | Descripción | Criterio Secundario de Desempate |
|---|---|---|---|
| Menor precio | `PRICE_ASC` | Menor monto monetario primero | Fecha más reciente (`createdAt DESC`) |
| Mayor precio | `PRICE_DESC` | Mayor monto monetario primero | Fecha más reciente (`createdAt DESC`) |
| Mejor calificación | `RATING_DESC` | Mayor puntuación ⭐ del profesional | Total de trabajos / Fecha más reciente |
| Menor tiempo | `TIME_ASC` | Menor plazo estimado de ejecución | Menor precio (`amount ASC`) |
| Más reciente | `DATE_DESC` | Cotización recibida más recientemente | ID descendente |

---

## 3. Matriz de Componentes UI

| Componente | Rol y Responsabilidad | Referencia Visual |
|---|---|:---:|
| `ClientQuotationsPage.tsx` | Contenedor principal de la página, orquesta estado de solicitud, lista de cotizaciones, filtros, ordenamiento y vista de detalle | 8.0, 8.2, 8.3 |
| `SolicitudSummaryHeader.tsx` | Tarjeta resumen de la solicitud con ID, estado, badge de cotizaciones, título, descripción e iconos (oficio, zona, turno) | 8.0, 8.3 |
| `ClientQuotationCard.tsx` | Tarjeta de cotización recibida con avatar, nombre, rating, precio, plazo, mensaje, botón "Ver perfil completo" y botón "Aceptar cotización" | 8.0 |
| `ClientQuotationDetailView.tsx` | Vista en 2 columnas con perfil/reseñas a la izquierda y cotización/aceptación a la derecha con botón de volver | 8.2 |
| `ClientQuotationsEmptyState.tsx` | Tarjeta con icono de reloj de arena, título "Todavía no recibiste cotizaciones" y texto descriptivo | 8.3 |
| `ClientQuotationSortFilter.tsx` | Barra de controles de ordenamiento (precio, calificación, tiempo, fecha) y filtro por estado | 8.0 |
