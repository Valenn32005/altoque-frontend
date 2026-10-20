# Research: Gestión y Carga de Portfolio del Profesional (US-33)

**Feature**: `33-cargar-portfolio-profesional` | **Date**: 2026-10-19 | **Plan**: [plan.md](./plan.md)

Este documento resuelve las decisiones técnicas del plan respetando las restricciones del usuario: sin dependencias nuevas, sin MSW, sin drag & drop y con el stack actual.

---

## 1. Mock sin dependencias

**Decision**: Implementar `src/services/portfolioService.mock.ts` como un servicio en memoria con la misma interfaz `IPortfolioService`, seleccionado con `VITE_ENABLE_MOCK_API === 'true'`.

**Rationale**:
- El backend todavía no valida JWT; se necesita un entorno de desarrollo estable.
- El repo ya declara `VITE_ENABLE_MOCK_API` en `.env`/`.env.example` y en `src/vite-env.d.ts`.
- No agrega dependencias ni service workers.
- Permite compartir tipos y validaciones con el servicio real.
- Mantiene los componentes libres de lógica de mock.

**Alternatives considered**:
- **MSW**: descartado explícitamente por el usuario y por el costo de configuración.
- **Mocks dentro de componentes**: viola la separación de capas.
- **Backend local**: no disponible para validación JWT.

**Consequences**:
- El mock debe replicar las reglas de cupo, formato, tamaño, textos, `null` vs `""` y reorder completo.
- El estado se reinicia al recargar.
- `reset()` facilita tests deterministas.

---

## 2. Selección real/mock

**Decision**: Exportar `portfolioServiceReal` y `portfolioService` desde `src/services/portfolioService.ts`. `portfolioService` elige el mock cuando `VITE_ENABLE_MOCK_API === 'true'`.

**Rationale**:
- El hook consume siempre `portfolioService`, sin conocer el entorno.
- Los tests pueden importar `portfolioServiceReal` para verificar el comportamiento HTTP.
- La selección es explícita y fácil de auditar.

**Alternatives considered**:
- **Variable global mutable**: menos predecible y difícil de testear.
- **Inyección por props/contexto**: agrega complejidad innecesaria para una sola sección.

**Consequences**:
- `portfolioService.mock.ts` no debe importar `portfolioService.ts` para evitar ciclos.
- El mock importa tipos y `portfolioValidation.ts`.

---

## 3. `FormData` y header multipart

**Decision**: En `create`, armar `FormData` con `file`, `title` y `description`, y enviar `Content-Type: multipart/form-data` en esa llamada, además de un timeout de 60 s.

**Rationale**:
- `apiClient` define `Content-Type: application/json` globalmente. Sin override, Axios puede serializar el `FormData` como JSON.
- El usuario pidió explícitamente el header multipart en la llamada de subida.
- El timeout global de 10 s es corto para una imagen de 5 MB.

**Alternatives considered**:
- **Modificar el default global de `apiClient`**: afectaría a todas las requests.
- **Crear otra instancia de Axios**: duplica interceptores y configuración.
- **Enviar base64**: incumple el contrato multipart.

**Consequences**:
- Test explícito del header y del `FormData` en `portfolioService.test.ts`.
- Axios/browser agrega el boundary correspondiente al detectar `FormData`.

---

## 4. Token y 401 sin redirect

**Decision**: El token se obtiene con `getAuthToken()` existente desde `apiClient.ts`; el interceptor lo adjunta como `Authorization: Bearer`. Un `401` se mapea a `PortfolioApiError` con mensaje "Sesión no válida. Iniciá sesión nuevamente." y el hook lo expone como error. La página muestra el mensaje, **sin redirigir**.

**Rationale**:
- Evita duplicar la lectura de token en el hook o en cada servicio.
- Cumple la decisión del usuario de no redirigir.
- El mensaje es claro y no rompe la navegación.

**Alternatives considered**:
- **Redirigir a `/login`**: descartado por el usuario; no existe login implementado.
- **Manejar el token en el hook**: duplica responsabilidad y no aporta.

**Consequences**:
- No se crea `LoginPlaceholderPage`.
- El error 401 se muestra en `PortfolioErrorMessage`.
- Los tests del hook simulan un `PortfolioApiError` 401 y verifican que no haya navegación.

---

## 5. Ruta `/mi-portfolio`

**Decision**: Agregar `/mi-portfolio` en `App.tsx`; el acceso es solo por URL directa. No se modifica `HomePage` ni `Header`.

**Rationale**:
- Es una ruta corta, estable y no colisiona con `/profesionales/:id`.
- El módulo de edición de perfil todavía no existe.
- Mantener el alcance acotado evita tocar navegación compartida y facilita la validación aislada de la feature.

**Alternatives considered**:
- **`/mi-perfil/portfolio`**: más semántica, pero el usuario pidió `/mi-portfolio`.
- **`/profesionales/me/portfolio`**: se confunde con la ruta pública.

**Consequences**:
- `App.test.tsx` verifica la ruta.
- No se modifican `HomePage.tsx` ni `Header.tsx`.

---

## 6. Reordenamiento con botones

**Decision**: Implementar botones "Mover izquierda" y "Mover derecha" con `ChevronLeft`/`ChevronRight` de `lucide-react`. Enviar todos los IDs y usar la lista devuelta por `PUT /order`.

**Rationale**:
- No agrega dependencias de drag & drop.
- Es accesible por teclado.
- El contrato ya devuelve la lista reordenada; usarla evita recalcular `displayOrder` localmente.
- El backend usa `displayOrder` base 0 (`0`, `1`, `2`, ...), igual que el mock.
- La actualización optimista mantiene la UI fluida.

**Alternatives considered**:
- **Drag & drop nativo**: mala accesibilidad y soporte táctil.
- **`@dnd-kit`**: descartado por la restricción de no agregar dependencias.
- **Solo enviar y esperar**: más simple, pero menos fluido; se prefiere optimista con rollback.

**Consequences**:
- El hook guarda un snapshot para rollback.
- En éxito, reemplaza la lista con la respuesta del servidor.
- Los botones se deshabilitan en los extremos y durante el reorder.

---

## 7. Edición con `null` vs `""`

**Decision**: El formulario compara el borrador con el valor original y construye el payload:

- sin cambios → `null`
- borrado → `""`
- cambio → texto normalizado

**Rationale**:
- Es exactamente la semántica del contrato PATCH.
- Evita sobrescribir campos que el usuario no tocó.
- Permite borrar un texto sin ambigüedad.

**Alternatives considered**:
- **Enviar siempre los valores actuales**: puede convertir un `null` en `""` sin intención.
- **Omitir campos**: el contrato define `null` como "no cambiar", no como ausencia.

**Consequences**:
- Tests de edición de título, borrado de descripción y ausencia de request cuando no hay cambios.

---

## 8. Validaciones de cliente

**Decision**: Centralizar constantes y validadores en `src/utils/portfolioValidation.ts`, incluida `validateReorder(ids, currentIds)`.

**Rationale**:
- Evita duplicación entre formulario, mock y tests.
- Cumple la Constitución.
- Permite mensajes consistentes.
- `validateReorder` mantiene la regla de IDs completos fuera del hook y del servicio.

**Alternatives considered**:
- **Validar solo en el componente**: difícil de testear.
- **Validar solo en el servicio**: no hay feedback inmediato.

**Consequences**:
- El mock reutiliza las mismas reglas.
- Los tests cubren tipo, MIME, tamaño, cupo, 200 caracteres y `validateReorder`.

---

## 9. Tolerancia a títulos nulos en US-31

**Decision**: Cambiar `PortfolioItem.title` a `string | null` y usar fallbacks en `PortfolioGallery` para `alt`, `aria-label` y encabezado.

**Rationale**:
- El contrato de US-33 permite `null`.
- Evita renderizar `"null"`.
- Mantiene la consistencia entre edición y perfil público.

**Alternatives considered**:
- **Mantener `string` y usar `?? ''`**: no refleja el contrato.
- **Crear un DTO separado para la vista pública**: duplica tipos.

**Consequences**:
- Se actualiza el test de `PortfolioGallery` con `null`, `''` y espacios.

---

## 10. Proxy de Vite

**Decision**: Agregar `server.proxy` para `/api` y `/media` hacia `http://localhost:8080`.

**Rationale**:
- Facilita el desarrollo local sin CORS cuando las requests son relativas.
- El usuario lo pidió explícitamente.

**Alternatives considered**:
- **Configurar CORS en el backend**: fuera de alcance.
- **Usar solo `VITE_API_BASE_URL` absoluto**: no aprovecha el proxy.

**Consequences**:
- `quickstart.md` explica que el proxy aplica a rutas relativas.
- Si `VITE_API_BASE_URL` es absoluto, las requests van directo al backend.

---

## 11. Testing de object URLs y multipart

**Decision**: Agregar stubs globales de `URL.createObjectURL` y `URL.revokeObjectURL` en `src/test/setup.ts`, y un test específico del header multipart en `portfolioService.test.ts`.

**Rationale**:
- jsdom no implementa object URLs.
- El header multipart es un requisito crítico y fácil de romper.
- Un archivo de test por pieza mantiene la convención del repo.

**Alternatives considered**:
- **Mockear en cada test**: duplicación.
- **Omitir el test del header**: el bug reaparece si se modifica `apiClient`.

**Consequences**:
- Los tests de preview pueden limpiar URLs.
- El test de servicio inspecciona `FormData` y headers.

---

## 12. Estados y errores

**Decision**: El hook expone `items`, `isLoading`, `error`, `operation`, `refetch` y acciones. Los errores se normalizan a `PortfolioUiError`. El 409 dispara `refetch()`. El 401 solo muestra mensaje.

**Rationale**:
- Mantiene la UI declarativa.
- Evita que los componentes conozcan Axios.
- Permite bloquear solo la tarjeta afectada.

**Alternatives considered**:
- **Manejar errores en cada componente**: duplicación.
- **Un estado global**: innecesario para una sección.

**Consequences**:
- `PortfolioErrorMessage` recibe el error.
- `operation` permite estados de carga por foto.
- `refetch` se usa en 409 y en recuperación manual.
