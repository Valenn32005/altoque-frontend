# Tasks: Gestión y Carga de Portfolio del Profesional (US-33)

**Feature**: `33-cargar-portfolio-profesional`  
**Branch**: `feature/us-33-cargar-portfolio-profesional`  
**Input**: `specs/33-cargar-portfolio-profesional/spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md` y `contracts/`  
**Target Output**: Sección autenticada `/mi-portfolio` con carga, edición, borrado y reordenamiento de hasta 5 fotos, servicio real y mock, y tolerancia a títulos nulos en la galería pública.

**Reglas de ejecución**:

- Cada tarea es atómica y deja `npm run typecheck` y `npm test` pasando.
- Cada tarea incluye sus tests colocalizados.
- No se agrega ninguna dependencia a `package.json`.
- No se crea login ni se modifican `Header` ni `HomePage`.
- Se usan rutas relativas, como el código existente.
- `[P]` solo se aplica a tareas que tocan archivos distintos y no dependen entre sí.

---

## Phase 1: Tipos y tolerancia a título nulo

**Purpose**: Establecer los contratos TypeScript de la feature y eliminar la suposición de que `PortfolioItem.title` siempre es `string`, evitando regresiones en la galería pública de US-31.

**Checkpoint**: `PortfolioItem.title` es `string | null`; la galería pública no renderiza `"null"` y el typecheck sigue pasando.

- [x] T001 [P] Crear los tipos y el error de API en `src/types/portfolio.ts` y sus pruebas en `src/types/portfolio.test.ts`.
  - **Detalle**: Definir `PortfolioErrorCode`, `PortfolioApiError` con `code: PortfolioErrorCode`, `statusCode?: number`, `isNetworkError: boolean` y `message: string` heredado de `Error`, y los tipos `CreatePortfolioItemRequest`, `UpdatePortfolioItemRequest`, `ReorderPortfolioRequest`, `PortfolioUiError` y `PortfolioOperation`. No duplicar `PortfolioItem`; importarlo desde `src/types/professional.ts`. Sin `any`.
  - **Tests**: Verificar construcción de `PortfolioApiError`, `instanceof Error`, propagación de `code`/`statusCode`/`isNetworkError`/`message` y compatibilidad de los tipos de request.
  - **Commit sugerido**: `feat(portfolio): define api error and request types`

- [x] T002 [P] [US7] Cambiar `PortfolioItem.title` a `string | null` en `src/types/professional.ts`, adaptar `src/components/profile/PortfolioGallery.tsx` y actualizar `src/components/profile/PortfolioGallery.test.tsx`.
  - **Detalle**: Calcular un título visible con `item.title?.trim() || null`; usar fallback en `alt`, `aria-label` del botón y encabezado del modal. Corregir cualquier otro uso de `title` que rompa el typecheck (`src/pages/ProfessionalProfilePage.tsx`, fixtures o tests existentes). No renderizar la cadena `"null"`.
  - **Tests**: Casos `title: null`, `title: ''`, `title: '   '` y `title: 'Trabajo válido'`; verificar `alt`, `aria-label` y encabezado del modal.
  - **Commit sugerido**: `fix(profile): tolerate null portfolio titles`

---

## Phase 2: Validaciones de cliente

**Purpose**: Centralizar las reglas de negocio que deben fallar antes de llegar al servicio, con mensajes consistentes para formulario, mock y tests.

**Checkpoint**: Las reglas de formato, tamaño, cupo y longitud están cubiertas por tests unitarios.

- [x] T003 [P] Implementar `src/utils/portfolioValidation.ts` y sus pruebas en `src/utils/portfolioValidation.test.ts`.
  - **Detalle**: Exportar `MAX_PORTFOLIO_ITEMS = 5`, `MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024`, `MAX_TEXT_LENGTH = 200`, extensiones `jpg/jpeg/png` y MIME `image/jpeg`/`image/png`. Implementar `validatePortfolioFile(file, currentCount)`, `validatePortfolioText(value)`, `normalizePortfolioText(value)` y `validateReorder(ids, currentIds)`. Rechazar archivo vacío, formato inválido, archivo mayor a 5 MB, cupo lleno y textos mayores a 200 caracteres. `normalizePortfolioText` devuelve `null` si el texto queda vacío. `validateReorder` rechaza IDs mal formados (`INVALID_ID`), duplicados, longitudes distintas o conjuntos distintos (`INVALID_REORDER`); acepta dos listas vacías.
  - **Tests**: Archivo válido JPG/PNG, `.gif`/`.pdf`, MIME incorrecto, archivo de 5 MB exactos, archivo de 5 MB + 1 byte, cupo 4/5 y 5/5, texto de 200/201 caracteres, normalización con espacios, reorder válido, IDs faltantes/duplicados/ajenos, ID mal formado y listas vacías.
  - **Commit sugerido**: `feat(portfolio): add client-side validation helpers`

---

## Phase 3: Servicio real

**Purpose**: Implementar la única capa autorizada para hablar con la API, incluyendo el caso especial de subida multipart y la normalización de errores HTTP.

**Checkpoint**: `portfolioServiceReal` cubre GET, POST, PATCH, DELETE y PUT `/order`; el header multipart y los errores 400/401/403/404/409/413/415 están testeados.

- [x] T004 Implementar la interfaz `IPortfolioService` y la implementación real en `src/services/portfolioService.ts`, con pruebas en `src/services/portfolioService.test.ts`.
  - **Detalle**: Exportar `IPortfolioService` y `portfolioServiceReal`. Usar exclusivamente `apiClient`. Endpoints: `GET /api/v1/professionals/me/portfolio`, `POST` multipart, `PATCH /{id}`, `DELETE /{id}` y `PUT /order`. En `create`, armar `FormData` con `file`, `title` y `description`, fijar `Content-Type: multipart/form-data` en esa llamada y usar timeout de 60 s. En `update`/`remove`, validar IDs UUID con el utilitario existente `src/utils/uuid.ts`. Mapear errores Axios a `PortfolioApiError`: `statusCode` desde `response.status`, `code` según la tabla de `data-model.md` (`400` → `VALIDATION_ERROR`, `401` → `UNAUTHORIZED`, `403` → `FORBIDDEN`, `404` → `NOT_FOUND`, `409` → `LIMIT_REACHED`, `413` → `FILE_TOO_LARGE`, `415` → `INVALID_FORMAT`, `5xx` → `SERVER_ERROR`, sin response → `NETWORK_ERROR`, otro → `UNKNOWN`), `isNetworkError: true` solo cuando no hay response, y `message` priorizando `response.data.message`. El token lo resuelve `apiClient` con `getAuthToken()`.
  - **Tests**: Verificar URLs y payloads de list/create/update/remove/reorder; verificar que `create` envía `FormData` y el header `Content-Type: multipart/form-data`; verificar mapeo de `409`, `413`, `415`, `400`, `404`, `401` y `403`, incluyendo `code`, `statusCode`, `isNetworkError`, el mensaje del cuerpo y el fallback cuando no hay body.
  - **Commit sugerido**: `feat(portfolio): implement portfolio api service`

---

## Phase 4: Mock y selección por entorno

**Purpose**: Permitir el desarrollo y la validación sin backend ni JWT, manteniendo las mismas reglas y errores que el servicio real.

**Checkpoint**: `VITE_ENABLE_MOCK_API=true` usa el mock; `false` usa el servicio real. Ambos comparten interfaz y reglas.

- [x] T005 Implementar `src/services/portfolioService.mock.ts`, agregar los stubs de object URLs en `src/test/setup.ts` y crear `src/services/portfolioService.mock.test.ts`.
  - **Detalle**: Implementar `IPortfolioService` en memoria, sin red. Estado inicial con 3 fotos, una con `title: null`, y `displayOrder` base 0 (`0`, `1`, `2`). Reglas: máximo 5, 5 MB, JPG/JPEG/PNG, textos de 200 caracteres, IDs UUID, `title`/`description` nulos, borrado con recompactado de `displayOrder` desde 0, y `reorder` que exige exactamente todos los IDs actuales usando `validateReorder`. Lanzar `PortfolioApiError` con `statusCode` y `code` correspondientes (`400`/`VALIDATION_ERROR`, `404`/`NOT_FOUND`, `409`/`LIMIT_REACHED`, `413`/`FILE_TOO_LARGE`, `415`/`INVALID_FORMAT`). Generar `imageUrl` con `URL.createObjectURL(file)`. Agregar stubs de `URL.createObjectURL` y `URL.revokeObjectURL` en `src/test/setup.ts` porque el mock los usa. Exponer `reset()` para tests.
  - **Tests**: Alta válida, cupo lleno, formato inválido, tamaño excedido, texto largo, edición con `null`/`""`/texto, borrado y recompactado desde 0, reorder válido, reorder con IDs faltantes/duplicados/ajenos/inexistentes y `reset`. Verificar que los stubs de object URLs estén disponibles en jsdom.
  - **Commit sugerido**: `feat(portfolio): add in-memory portfolio mock`

- [x] T006 Agregar la selección real/mock con `VITE_ENABLE_MOCK_API` en `src/services/portfolioService.ts` y ampliar `src/services/portfolioService.test.ts`.
  - **Detalle**: Exportar `portfolioService` como `portfolioMockService` cuando `import.meta.env.VITE_ENABLE_MOCK_API === 'true'`; en caso contrario, `portfolioServiceReal`. Mantener `portfolioServiceReal` exportado para tests. No usar MSW ni interceptores de red. Evitar ciclos de importación: el mock no debe importar `portfolioService.ts`.
  - **Tests**: Usar `vi.stubEnv`/`vi.resetModules` para verificar ambas ramas sin cargar el mock en la suite del servicio real.
  - **Commit sugerido**: `feat(portfolio): switch service implementation via env flag`

---

## Phase 5: Hook de estado

**Purpose**: Encapsular carga, errores y mutaciones para que la página y los componentes no conozcan Axios ni el servicio concreto.

**Checkpoint**: `useMyPortfolio` cubre carga inicial, alta, edición, borrado, reorder optimista con rollback, 401 sin redirect y 409 con refetch.

- [x] T007 Implementar `src/hooks/useMyPortfolio.ts` y sus pruebas en `src/hooks/useMyPortfolio.test.ts`.
  - **Detalle**: Exponer `items`, `isLoading`, `error`, `operation`, `refetch`, `addItem`, `updateItem`, `deleteItem`, `reorderItems` y `clearError`. Cargar con `list()` al montar y ordenar por `displayOrder` base 0. En `addItem`, usar la respuesta del servicio. En `reorderItems`, guardar snapshot, aplicar orden optimista, llamar a `reorder()` y reemplazar la lista con la devuelta por `PUT /order`; si falla, restaurar el snapshot. Evitar doble envío bloqueando operaciones concurrentes. Un `401` setea el mensaje de sesión no válida sin navegar; un `409` setea error y ejecuta `refetch()`. Evitar actualizaciones después del desmontaje.
  - **Tests**: Carga exitosa, error de carga, add, update, delete, reorder exitoso con lista del servidor, rollback por error, doble submit, 401 sin redirect y 409 con `refetch`.
  - **Commit sugerido**: `feat(portfolio): add useMyPortfolio hook`

---

## Phase 6: Formulario de carga y contador

**Purpose**: Construir la entrada de nuevas fotos con previsualización, validaciones inmediatas y feedback de cupo.

**Checkpoint**: El formulario no permite archivos inválidos, no dispara doble subida y libera las object URLs al desmontar o reemplazar el archivo.

- [x] T008 [P] [US1] Implementar `src/components/portfolio/PortfolioCounter.tsx` y su prueba en `src/components/portfolio/PortfolioCounter.test.tsx`.
  - **Detalle**: Mostrar `X/5` y el aviso "Límite de 5 fotos alcanzado" cuando `count >= maxItems`. Aceptar `count` y `maxItems` opcional (default 5). Reutilizar `components/ui/Button` solo si se agrega una acción; para el contador alcanza con texto accesible.
  - **Tests**: `0/5`, `3/5`, `5/5`, aviso de límite y `aria-live`/texto accesible.
  - **Commit sugerido**: `feat(portfolio): add portfolio counter`

- [x] T009 [P] [US2] Implementar `src/components/portfolio/PortfolioUploadForm.tsx` y crear `src/components/portfolio/PortfolioUploadForm.test.tsx`.
  - **Detalle**: Input `type="file"` con `accept=".jpg,.jpeg,.png,image/jpeg,image/png"`. Exponer `inputRef` (o `forwardRef`) y asignarlo al input para que la página pueda enfocarlo desde el empty state. Previsualización con `URL.createObjectURL` y limpieza con `URL.revokeObjectURL` al reemplazar, limpiar o desmontar. Validar con `validatePortfolioFile` antes de llamar a `onUpload`. Título y descripción opcionales con `maxLength={200}` y contador `n/200`. Botón deshabilitado si no hay archivo, hay error, está subiendo o el cupo está lleno. Limpiar el formulario tras un alta exitosa.
  - **Tests**: Preview y revocación usando los stubs de T005, archivo inválido, archivo mayor a 5 MB, cupo lleno, contadores de texto, botón deshabilitado durante `isUploading`, doble clic, limpieza posterior al éxito y que `inputRef.current` apunte al input file.
  - **Commit sugerido**: `feat(portfolio): add portfolio upload form`

---

## Phase 7: Tarjeta de foto y confirmación de borrado

**Purpose**: Permitir editar textos, reordenar con botones accesibles y eliminar una foto con confirmación explícita.

**Checkpoint**: La tarjeta tolera títulos nulos, la edición distingue `null` de `""`, los botones de movimiento se deshabilitan en los extremos y el borrado nunca ocurre sin confirmación.

- [x] T010 [P] [US3] Implementar `src/components/portfolio/PortfolioPhotoCard.tsx` y su prueba en `src/components/portfolio/PortfolioPhotoCard.test.tsx`.
  - **Detalle**: Mostrar imagen con fallback ante error de carga (`onError` con placeholder), título y descripción con fallback para `null`/vacío. Modo edición inline con `maxLength={200}` y contadores. Al guardar, construir el payload comparando con el original: sin cambios → `null`, borrado → `""`, cambio → texto normalizado; si ambos campos quedan sin cambios, no llamar al servicio. Incluir botones "Mover izquierda" y "Mover derecha" con iconos `ChevronLeft`/`ChevronRight` de `lucide-react`, deshabilitados en los extremos y durante `isBusy`. Incluir botón "Eliminar" que dispara `onDeleteRequest`. Reutilizar `components/ui/Button`.
  - **Tests**: Render con título, título `null`, descripción `null`, imagen rota con fallback, edición de título, borrado de descripción, payload `null` sin cambios, botones deshabilitados en extremos, callbacks de mover y eliminar.
  - **Commit sugerido**: `feat(portfolio): add editable portfolio photo card`

- [x] T011 [P] [US4] Implementar `src/components/portfolio/DeleteConfirmationDialog.tsx` y su prueba en `src/components/portfolio/DeleteConfirmationDialog.test.tsx`.
  - **Detalle**: Modal con `role="dialog"`, `aria-modal="true"` y `aria-labelledby`. Foco inicial en "Cancelar", cierre con Escape y restauración de foco. Cancelar no modifica nada; confirmar invoca `onConfirm`. Deshabilitar acciones mientras `isDeleting`. Reutilizar `components/ui/Button`.
  - **Tests**: Render del nombre de la foto, cancelar, confirmar, Escape, foco inicial y restauración, estado `isDeleting`.
  - **Commit sugerido**: `feat(portfolio): add delete confirmation dialog`

---

## Phase 8: Página y ruta

**Purpose**: Integrar hook y componentes en una página completa con estados de carga, vacío, error y éxito, y exponerla en `/mi-portfolio`.

**Checkpoint**: La página muestra correctamente los estados y mensajes por código; la ruta responde sin tocar `Header` ni `HomePage`.

- [x] T012 [P] [US1] Implementar `src/components/portfolio/PortfolioEmptyState.tsx` y su prueba en `src/components/portfolio/PortfolioEmptyState.test.tsx`.
  - **Detalle**: Mostrar mensaje "Todavía no cargaste fotos de tus trabajos" y CTA "Subir mi primera foto" que invoca `onUploadClick`; la página conecta ese callback con el foco del input del formulario. Reutilizar `components/ui/Button`.
  - **Tests**: Texto visible, CTA accesible y callback.
  - **Commit sugerido**: `feat(portfolio): add portfolio empty state`

- [x] T013 [P] [US6] Implementar `src/components/portfolio/PortfolioErrorMessage.tsx` y su prueba en `src/components/portfolio/PortfolioErrorMessage.test.tsx`.
  - **Detalle**: `role="alert"`; mostrar `error.message`. Si hay `onRetry`, mostrar "Reintentar". Incluir el mensaje de sesión no válida para 401 y el de acceso denegado para 403, sin navegación.
  - **Tests**: Mensaje genérico, 401, 403, 409, 413, 415, 400, 404, botón de reintento y ausencia de redirect.
  - **Commit sugerido**: `feat(portfolio): add portfolio error message`

- [x] T014 [P] [US1] Implementar `src/components/portfolio/PortfolioLoadingState.tsx` y su prueba en `src/components/portfolio/PortfolioLoadingState.test.tsx`.
  - **Detalle**: Skeleton con `animate-pulse` para encabezado, contador y tarjetas. Usar `aria-busy="true"` y texto accesible "Cargando portfolio".
  - **Tests**: Render del skeleton y atributo `aria-busy`.
  - **Commit sugerido**: `feat(portfolio): add portfolio loading state`

- [x] T015 [US1] Implementar `src/pages/MyPortfolioPage.tsx` y su prueba en `src/pages/MyPortfolioPage.test.tsx`.
  - **Detalle**: Usar `useMyPortfolio()`. Crear `uploadInputRef` y pasarlo a `PortfolioUploadForm`; conectar `PortfolioEmptyState.onUploadClick` con `uploadInputRef.current?.focus()`. Componer breadcrumb, título "Mi Portfolio", `PortfolioCounter`, `PortfolioUploadForm`, galería de `PortfolioPhotoCard`, `PortfolioEmptyState`, `PortfolioLoadingState`, `PortfolioErrorMessage` y `DeleteConfirmationDialog`. Mostrar loading, vacío, error y éxito. Ante 401 mostrar "Sesión no válida. Iniciá sesión nuevamente." sin redirigir; ante 403 mostrar "Esta sección es exclusiva para profesionales."; mapear 409, 413, 415, 400 y 404 a mensajes claros. Mantener el estado del diálogo de borrado en la página. No tocar `Header` ni `HomePage`.
  - **Tests**: Loading, vacío, éxito, error 401 sin redirect, error 403, mensajes 409/413/415/400/404, apertura/cancelación/confirmación de borrado, alta, reorder y foco del input al presionar el CTA del empty state.
  - **Commit sugerido**: `feat(portfolio): add My Portfolio page`

- [x] T016 [US1] Agregar la ruta `/mi-portfolio` en `src/App.tsx` y actualizar `src/App.test.tsx`.
  - **Detalle**: Importar `MyPortfolioPage` y registrar `<Route path="/mi-portfolio" element={<MyPortfolioPage />} />`. No modificar `HomePage` ni `Header`. Mantener las rutas existentes.
  - **Tests**: Navegar a `/mi-portfolio` y verificar el título de la página; mockear `useMyPortfolio` o `portfolioService` para evitar red.
  - **Commit sugerido**: `feat(portfolio): expose mi-portfolio route`

---

## Phase 9: Proxy y documentación de desarrollo

**Purpose**: Facilitar el desarrollo local contra el backend y documentar el uso del mock y del token existente.

**Checkpoint**: El proxy redirige `/api` y `/media`; el quickstart explica `localStorage.setItem('authToken', ...)` y `VITE_ENABLE_MOCK_API`.

- [x] T017 [P] Agregar `server.proxy` para `/api` y `/media` hacia `http://localhost:8080` en `vite.config.ts`.
  - **Detalle**: Mantener `port: 4173` y la configuración de Vitest. Usar `changeOrigin: true`. No tocar `apiClient` ni `package.json`. El proxy aplica a requests relativas; documentar esa condición en T018.
  - **Tests**: No aplica test unitario; se valida con `npm run build` y arranque de Vite. No debe romper `npm test`.
  - **Commit sugerido**: `chore(dev): proxy api and media to backend`

- [x] T018 [P] Actualizar `specs/33-cargar-portfolio-profesional/quickstart.md` con la inyección del token y el flag de mock.
  - **Detalle**: Documentar `localStorage.setItem('authToken', '<jwt>')`, que `apiClient` lo lee con `getAuthToken()`, cómo activar `VITE_ENABLE_MOCK_API=true`, cómo volver al servicio real y la diferencia entre usar el proxy de Vite y `VITE_API_BASE_URL` absoluto. No modificar código fuente.
  - **Tests**: No aplica test unitario; revisión manual de los comandos y escenarios.
  - **Commit sugerido**: `docs(portfolio): document auth token and mock flag`

---

## Phase 10: Verificación final

**Purpose**: Confirmar que la feature cumple los criterios de cierre y no introdujo regresiones.

**Checkpoint**: Typecheck, suite completa y build pasan sin errores.

- [x] T019 Ejecutar la verificación final con `npm run typecheck`, `npm test` y `npm run build`.
  - **Detalle**: Corregir cualquier error de tipado, test o build antes de cerrar. Verificar que no se agregaron dependencias a `package.json`, que no hay `any` nuevos y que no se tocaron `Header` ni `HomePage`. `npm run build` ejecuta `tsc && vite build`.
  - **Criterio de aceptación**: Los tres comandos terminan con código 0.
  - **Commit sugerido**: No aplica; es una tarea de verificación sin cambios de archivos.

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    P1["Phase 1: Tipos y título nulo"] --> P2["Phase 2: Validaciones"]
    P1 --> P3["Phase 3: Servicio real"]
    P2 --> P3
    P3 --> P4["Phase 4: Mock y selección"]
    P4 --> P5["Phase 5: Hook"]
    P1 --> P6["Phase 6: Upload y contador"]
    P2 --> P6
    P1 --> P7["Phase 7: Tarjeta y borrado"]
    P2 --> P7
    P5 --> P8["Phase 8: Página y ruta"]
    P6 --> P8
    P7 --> P8
    P8 --> P10["Phase 10: Verificación final"]
    P9["Phase 9: Proxy y docs"] --> P10
```

### Dependencias concretas

- **T001**: sin dependencias.
- **T002**: sin dependencias; puede ejecutarse en paralelo con T001.
- **T003**: sin dependencias; puede ejecutarse en paralelo con T001/T002.
- **T004**: requiere T001 (tipos/error) y T003 (validaciones).
- **T005**: requiere T004 (`IPortfolioService`) y T003 (reglas del mock); agrega los stubs de object URLs en `src/test/setup.ts`.
- **T006**: requiere T005.
- **T007**: requiere T006 (servicio seleccionado).
- **T008**: sin dependencias de hook; requiere T001 para el tipo de contador si se tipa explícitamente.
- **T009**: requiere T001, T003 y T005 (stubs de object URLs).
- **T010**: requiere T001, T002 y T003.
- **T011**: requiere T001 y T002.
- **T012**: requiere T001.
- **T013**: requiere T001.
- **T014**: sin dependencias funcionales.
- **T015**: requiere T007, T008, T009, T010, T011, T012, T013 y T014.
- **T016**: requiere T015.
- **T017**: independiente; puede ejecutarse en paralelo con fases 1-8.
- **T018**: independiente; puede ejecutarse en paralelo con fases 1-8.
- **T019**: requiere todas las fases anteriores.

### User Story Mapping

| Historia | Tareas principales |
| :--- | :--- |
| **US1** · Ver mi portfolio | T008, T012, T014, T015, T016 |
| **US2** · Subir foto | T004, T009, T015 |
| **US3** · Editar textos | T010, T015 |
| **US4** · Eliminar foto | T011, T015 |
| **US5** · Reordenar fotos | T007, T010, T015 |
| **US6** · Errores y sesión | T004, T007, T013, T015 |
| **US7** · Título nulo en galería pública | T002 |

---

## Parallel Opportunities

- **T001, T002 y T003** tocan archivos distintos y no dependen entre sí. Se pueden ejecutar en paralelo.
- **T008 y T009** pueden ejecutarse en paralelo después de T001/T003/T005; T005 es el único que modifica `src/test/setup.ts`.
- **T010 y T011** tocan componentes distintos y pueden ejecutarse en paralelo.
- **T012, T013 y T014** son componentes de estado independientes y pueden ejecutarse en paralelo.
- **T017 y T018** tocan `vite.config.ts` y `quickstart.md`, respectivamente; pueden ejecutarse en paralelo con el resto de la implementación.

No marcar como `[P]` tareas que modifiquen el mismo archivo o que dependan de una tarea anterior de la misma cadena.

---

## Estrategia de commits atómicos

1. **Un commit por tarea**, con el mensaje sugerido en cada una.
2. Antes de cada commit ejecutar `npm run typecheck && npm test`. Si falla, corregir dentro de la misma tarea; no avanzar con la siguiente.
3. No mezclar en un mismo commit tareas de capas distintas (tipos, servicio, hook, UI, configuración).
4. Si una tarea requiere un ajuste menor en un archivo de una tarea anterior, incluirlo en la tarea actual y mencionarlo en el cuerpo del commit.
5. No commitear `node_modules/`, `dist/`, `.env` ni artefactos generados.
6. Mantener la rama `feature/us-33-cargar-portfolio-profesional`.
7. T019 no genera commit porque solo ejecuta verificaciones.

---

## Notas

- **Sin dependencias nuevas**: no MSW, no librerías de drag & drop, no librerías de toasts. No modificar `package.json`.
- **Sin login**: no crear páginas de autenticación ni redirigir en 401. El mensaje se muestra en `PortfolioErrorMessage`.
- **Sin tocar `Header` ni `HomePage`**: la ruta `/mi-portfolio` se expone en `App.tsx`; no se agrega acceso desde la home.
- **Token**: `apiClient` lo obtiene con `getAuthToken()` y lo adjunta en el interceptor. El hook y los componentes no leen `localStorage` directamente.
- **Multipart**: `create` debe fijar `Content-Type: multipart/form-data` en esa llamada. El test de T004 es obligatorio para evitar que Axios serialice el `FormData` como JSON.
- **Mock**: `VITE_ENABLE_MOCK_API=true` selecciona `portfolioService.mock.ts`. El mock no exige token para no bloquear el desarrollo; los 401/403 se prueban inyectando errores en el servicio real y en el hook.
- **Título nulo**: `PortfolioItem.title` es `string | null`; `PortfolioGallery` debe usar fallbacks en `alt`, `aria-label` y encabezado.
- **Reordenamiento**: usar botones de mover; el hook aplica orden optimista y reemplaza la lista con la respuesta de `PUT /order`. En error, rollback.
- **Edición**: `null` significa "no cambiar"; `""` significa "borrar". Si ningún campo cambió, no se hace request.
- **Tests**: un archivo por pieza, colocalizado. Los stubs de `URL.createObjectURL` y `URL.revokeObjectURL` se agregan en T005 y viven en `src/test/setup.ts`.
- **Cierre**: `npm run typecheck`, `npm test` y `npm run build` deben pasar sin errores.
