# Feature Specification: Búsqueda y Filtrado de Profesionales por Oficio

**Feature Branch**: `specs/us-10-busqueda-profesionales`

**Created**: 2026-10-24

**Status**: Draft

**Input**: User description: "/speckit-specify SPECIFY_FEATURE_DIRECTORY=specs/us-10-busqueda-profesionales Historia de usuario (frontend): Como Cliente quiero buscar profesionales y filtrar por las categorías disponibles para encontrar a la persona más adecuada acorde a mi solicitud. Alcance: SOLO este repositorio (frontend). Contrato del backend ya implementado: GET /api/v1/professionals/search requiere autenticación (Bearer token). Parámetros de query: tradeCode (obligatorio), minVisitCost (BigDecimal), maxVisitCost (BigDecimal), hasDocument (boolean), isVerified (boolean), sortBy ('rating' | 'visitCost', default 'rating'), sortOrder ('asc' | 'desc', default 'desc'), page (int, default 0, mín 0), size (int, default 10, mín 1, máx 50). Respuesta: { content: ProfessionalSummaryItem[], page, size, totalElements, totalPages, isLast, hasNext }. ProfessionalSummaryItem: { id: string (UUID), fullName: string, profileImageUrl: string | null, trades: { code: string, name: string }[], specialties: string[], averageRating: number, reviewsCount: number, visitCost: number | null, hasDocument: boolean, isVerified: boolean }. Errores: 400 tradeCode ausente o rango inválido, 401 sin token, 400"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Búsqueda de profesionales por categoría / oficio obligatorio (Priority: P1)

Como Cliente autenticado, quiero seleccionar una categoría u oficio específico para ver la lista de profesionales disponibles y encontrar al prestador adecuado para mi necesidad.

**Why this priority**: Es el camino crítico esencial y el valor principal del producto; el backend exige obligatoriamente un `tradeCode` para iniciar la búsqueda de profesionales.

**Independent Test**: El usuario accede a la vista de búsqueda, selecciona una categoría (por ejemplo, "Plomería"), envía la búsqueda y visualiza el listado paginado inicial de profesionales con sus datos resumen (nombre, foto/avatar, oficios, especialidades, calificación promedio, cantidad de opiniones y costo de visita).

**Acceptance Scenarios**:

1. **Given** que el cliente autenticado se encuentra en la pantalla de búsqueda, **When** no ha seleccionado ningún oficio o categoría, **Then** el sistema le indica amigablemente que debe elegir una categoría para buscar y no dispara búsquedas en blanco.
2. **Given** que el cliente selecciona un oficio del catálogo disponible, **When** solicita buscar, **Then** el sistema muestra los resultados coincidentes organizados en tarjetas con nombre, foto/avatar por defecto, oficios, especialidades, calificación, cantidad de reseñas y costo de visita (o leyenda indicando si no está informado).
3. **Given** que la búsqueda para una categoría no arroja ningún profesional, **When** se reciben 0 resultados, **Then** el sistema presenta un estado vacío informativo recomendando ajustar los criterios o probar otra categoría.

---

### User Story 2 - Filtrado avanzado por costo de visita, documentación y verificación (Priority: P2)

Como Cliente, quiero acotar los profesionales encontrados según rangos de costo de visita, si disponen de matrícula/documento respaldatorio y si su identidad está verificada, para elegir según mi presupuesto y nivel de confianza requerido.

**Why this priority**: Aumenta la relevancia y precisión de los resultados para la toma de decisiones del cliente una vez seleccionada la categoría principal.

**Independent Test**: Con una categoría seleccionada y resultados visibles, el usuario aplica filtros (ej. costo mínimo/máximo, "Solo verificados", "Con documentación"), actualiza la búsqueda y observa los resultados filtrados.

**Acceptance Scenarios**:

1. **Given** que el usuario ingresa un rango de costo donde el mínimo supera al máximo, **When** intenta aplicar el filtro, **Then** el sistema previene el envío, muestra un mensaje de validación claro en el formulario de filtros y mantiene los resultados previos.
2. **Given** que el usuario activa el filtro "Solo verificados" y/o "Con matrícula/documentación", **When** aplica los filtros, **Then** el sistema actualiza la lista mostrando únicamente profesionales que cumplan dichas condiciones.
3. **Given** que el usuario desea restablecer los filtros avanzados, **When** pulsa "Limpiar filtros", **Then** los campos de costo y verificaciones vuelven a su estado por defecto manteniendo el oficio seleccionado y recargando los resultados base.

---

### User Story 3 - Ordenamiento y Navegación Paginada (Priority: P3)

Como Cliente, quiero ordenar los profesionales por mejor calificación o menor costo de visita, y navegar entre páginas de resultados para revisar todas las opciones disponibles con fluidez.

**Why this priority**: Brinda control total sobre la exploración cuando existen muchos profesionales para un mismo oficio, facilitando la comparación.

**Independent Test**: El usuario cambia el criterio de ordenamiento (ej. menor costo de visita) o avanza a la siguiente página y verifica que la lista se refresque con el orden y contenido correspondiente.

**Acceptance Scenarios**:

1. **Given** un listado de profesionales con múltiples páginas, **When** el cliente selecciona ordenar por "Costo de visita" de forma ascendente, **Then** la lista se recarga mostrando primero a los profesionales más económicos y se reinicia la paginación a la primera página.
2. **Given** que existen más resultados que el tamaño de página configurado, **When** el usuario hace clic en "Siguiente página", **Then** se cargan los resultados de la página correspondiente actualizando los indicadores de navegación (página actual, total de páginas y botones anterior/siguiente deshabilitados según corresponda).

---

### Edge Cases

- **Sesión expirada o no autenticado (401)**: Si la sesión del usuario expira mientras utiliza el buscador, el sistema debe capturar el error de autenticación y redirigir al flujo de inicio de sesión informando el motivo.
- **Rango de precios con números negativos o no numéricos**: El cliente no debe poder enviar valores negativos en los costos de visita.
- **Fallo de red o error de servidor (5xx / 400)**: En caso de indisponibilidad temporal del servicio, se debe presentar un estado de error claro con opción de reintentar la búsqueda sin perder los filtros configurados.
- **Costos de visita no informados (null)**: Si un profesional no tiene cargado un costo de visita, la tarjeta debe indicar claramente "A convenir" o "No especificado" sin romper el formato ni el diseño visual.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE requerir autenticación de usuario (rol Cliente) para acceder a la búsqueda de profesionales.
- **FR-002**: El sistema DEBE permitir seleccionar obligatoriamente un oficio/categoría a partir del catálogo provisto por la plataforma antes de ejecutar la búsqueda.
- **FR-003**: El sistema DEBE permitir filtrar los resultados por costo de visita mínimo y costo de visita máximo.
- **FR-004**: El sistema DEBE validar en el cliente que el costo mínimo no sea negativo y que no sea mayor que el costo máximo antes de despachar la consulta.
- **FR-005**: El sistema DEBE permitir filtrar opcionalmente por estado de verificación de identidad (`isVerified`) y tenencia de documentación (`hasDocument`).
- **FR-006**: El sistema DEBE permitir ordenar los resultados por calificación promedio (`rating`) o costo de visita (`visitCost`) en orden ascendente o descendente, utilizando como valor predeterminado calificación descendente.
- **FR-007**: El sistema DEBE implementar navegación paginada respetando el tamaño de página y permitiendo avanzar y retroceder entre páginas disponibles.
- **FR-008**: El sistema DEBE reiniciar la paginación a la primera página cada vez que se modifique el oficio o cualquiera de los filtros aplicados.
- **FR-009**: Cada tarjeta de profesional en el listado DEBE presentar: nombre completo, foto de perfil (o iniciales/avatar por defecto si es nula), oficios y especialidades, calificación promedio con contador de opiniones, distintivo visual de verificación si aplica, distintivo de documentación si aplica, y costo estimado de visita.
- **FR-010**: El sistema DEBE ofrecer un estado de carga visible mientras se obtienen los resultados y estados vacíos explicativos cuando no se hallen coincidencias.
- **FR-011**: Al hacer clic en un profesional del listado, el sistema DEBE permitir navegar a su perfil público detallado (`/profesionales/:id`).

### Key Entities

- **ProfessionalSummaryItem**: Entidad resumen del profesional devuelta en la búsqueda que contiene identificador único (UUID), nombre completo, URL de imagen de perfil opcional, lista de oficios con código y nombre, lista de especialidades, promedio de calificación, cantidad de reseñas, costo de visita opcional, indicador de documento acreditado e indicador de verificación de identidad.
- **ProfessionalSearchFilters**: Criterios de consulta definidos por el cliente que incluyen código de oficio (obligatorio), rango de costo de visita (mínimo y máximo opcionales), filtros booleanos de documento y verificación, criterios de ordenamiento (campo y dirección) y paginación (número de página y tamaño).
- **PageResult**: Envoltorio paginado que contiene la lista de elementos del tipo ProfessionalSummaryItem, página actual, tamaño de página, total de elementos, total de páginas y banderas indicadoras de última página y página siguiente.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los clientes pueden seleccionar un oficio y visualizar los primeros resultados de profesionales en menos de 2 segundos bajo condiciones normales de red.
- **SC-002**: El 100% de las combinaciones de filtros inválidas (como costo mínimo superior al costo máximo) son interceptadas y señaladas en el formulario sin realizar peticiones innecesarias al servidor.
- **SC-003**: Los resultados de búsqueda reflejan exactamente los filtros de oficio, documentación, verificación y ordenamiento seleccionados por el cliente.
- **SC-004**: El cliente puede navegar a la página siguiente o anterior de resultados en 1 solo clic manteniendo todos los filtros activos.

## Assumptions

- El usuario que accede a esta funcionalidad ha iniciado sesión como Cliente.
- El catálogo de oficios/categorías disponibles se obtiene mediante el servicio existente de oficios (`useTradesCatalog`).
- Cada profesional listado cuenta con una ruta de detalle accesible en la aplicación (`/profesionales/:id`).
- El tamaño de página predeterminado en el frontend es de 10 elementos por página para optimizar la legibilidad en pantallas de escritorio y móviles.
