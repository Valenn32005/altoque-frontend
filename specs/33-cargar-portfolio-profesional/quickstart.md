# Quickstart: Gestión y Carga de Portfolio del Profesional (US-33)

**Feature**: `33-cargar-portfolio-profesional` | **Plan**: [plan.md](./plan.md) | **Contratos**: [contracts/](./contracts/)

Guía para levantar, recorrer y validar la sección "Mi Portfolio" sin depender del backend real. Para tipos y endpoints, consultar [data-model.md](./data-model.md) y [contracts/backend-portfolio-api.yaml](./contracts/backend-portfolio-api.yaml).

---

## 1. Prerrequisitos

- Node.js 18 LTS o superior.
- npm 9 o superior.
- Dependencias instaladas:

```bash
npm install
```

---

## 2. Configuración del entorno

**Requisito**: `.env.example` debe existir en la raíz del repositorio. Si no existe, no se puede ejecutar el `cp`; en ese caso creá `.env` manualmente con las variables de abajo.

Copiar el archivo de ejemplo si no existe `.env`:

```bash
cp .env.example .env
```

Variables relevantes:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_APP_TITLE=AlToque
VITE_ENABLE_MOCK_API=true
```

- `VITE_ENABLE_MOCK_API=true` usa `portfolioService.mock.ts`.
- `VITE_ENABLE_MOCK_API=false` usa el servicio real sobre `apiClient`.
- El token se lee con `getAuthToken()` desde `apiClient.ts`; no se hardcodea.

### Inyección del token

La sección `/mi-portfolio` requiere un profesional autenticado. Para pruebas manuales, guardá un JWT válido en `localStorage` antes de entrar a la página:

```js
localStorage.setItem('authToken', '<jwt>');
```

`apiClient.ts` lee ese valor mediante `getAuthToken()` y lo adjunta a las requests del portfolio. Para cerrar la sesión de prueba:

```js
localStorage.removeItem('authToken');
```

### Alternar mock y servicio real

Con el servidor de desarrollo detenido, cambiá el flag en `.env` y volvé a levantarlo:

```env
VITE_ENABLE_MOCK_API=true
```

Ese valor selecciona `portfolioService.mock.ts` y no requiere backend. Para volver al servicio real:

```env
VITE_ENABLE_MOCK_API=false
```

Vite solo relee las variables de entorno al iniciar, así que reiniciá `npm run dev` después de modificarlas. El mock mantiene los datos en memoria y se reinicia al recargar la aplicación.

### Proxy de desarrollo

`vite.config.ts` incluye:

```ts
server: {
  port: 4173,
  proxy: {
    '/api': { target: 'http://localhost:8080', changeOrigin: true },
    '/media': { target: 'http://localhost:8080', changeOrigin: true },
  },
}
```

El proxy se usa cuando las requests son relativas. Si `VITE_API_BASE_URL` apunta directo a `http://localhost:8080`, el navegador no pasa por el proxy.

---

## 3. Ejecutar la aplicación

```bash
npm run dev
```

Abrir `http://localhost:4173/`.

Punto de entrada:

- `http://localhost:4173/mi-portfolio` → sección "Mi Portfolio".
- `http://localhost:4173/profesionales/f47ac10b-58cc-4372-a567-0e02b2c3d479` → perfil público US-31 para validar títulos nulos.

El acceso a la sección es solo por URL directa; no se modifica `HomePage` ni `Header`.

---

## 4. Escenarios de validación manual

### 4.1 Galería, orden y contador

1. Abrir `/mi-portfolio`.
2. Verificar que se muestren las 3 fotos sembradas por el mock, ordenadas por `displayOrder` base 0.
3. Verificar que el contador indique `3/5`.
4. Verificar que la foto con `title: null` se muestre sin la cadena `"null"` y sin espacios rotos.

**Resultado esperado**: galería ordenada, contador correcto y renderizado limpio.

### 4.2 Estado vacío

1. Eliminar las 3 fotos de prueba.
2. Verificar el mensaje de invitación a cargar la primera foto.
3. Verificar el contador `0/5`.
4. Presionar el CTA y comprobar que se enfoca el input de archivo.

**Resultado esperado**: empty state visible, CTA funcional y contador en cero.

### 4.3 Subida válida con preview

1. Seleccionar una imagen JPG/PNG de menos de 5 MB.
2. Verificar la preview inmediata.
3. Completar título y descripción; comprobar los contadores `n/200`.
4. Presionar "Subir foto".
5. Verificar que el botón se deshabilite y muestre estado de carga.
6. Verificar el éxito, la incorporación de la foto y el contador actualizado.

**Resultado esperado**: una sola request, preview correcta, contador actualizado.

### 4.4 Validaciones de cliente

Probar:

- Archivo `.gif`, `.pdf` o `.svg` → mensaje "Formato no válido. Solo se admiten JPG, JPEG o PNG."
- Archivo de más de 5 MB → mensaje de tamaño máximo.
- Texto de más de 200 caracteres → el campo no permite superar el límite.
- Portfolio en `5/5` → el área de carga se deshabilita con el aviso de límite.

**Resultado esperado**: la operación se detiene en el cliente, sin request innecesaria.

### 4.5 Edición de textos

1. En una foto, presionar "Editar".
2. Cambiar el título y/o la descripción.
3. Guardar y verificar la actualización inmediata.
4. Volver a editar y borrar todo el contenido de un campo.
5. Guardar y verificar que el texto desaparece limpiamente.

**Resultado esperado**: PATCH con `null` para campos sin cambios y `""` para campos borrados.

### 4.6 Eliminación con confirmación

1. Presionar "Eliminar" en una foto.
2. Verificar el modal de confirmación.
3. Cancelar: la foto permanece.
4. Eliminar nuevamente y confirmar.
5. Verificar que la foto desaparezca y el contador se decremente.
6. Eliminar la última foto y verificar el estado vacío `0/5`.

**Resultado esperado**: cancelar no modifica; confirmar elimina y actualiza el cupo.

### 4.7 Reordenamiento con botones

1. Con 2 o más fotos, presionar "Mover derecha" en la primera.
2. Verificar que el orden cambie.
3. Verificar que el `PUT /order` incluya todos los IDs.
4. Verificar que la lista final sea la devuelta por el servidor.

**Resultado esperado**: orden optimista y uso de la respuesta de `PUT /order`. El rollback ante error se cubre en los tests del hook.

### 4.8 Errores

- `401`: mostrar "Sesión no válida. Iniciá sesión nuevamente." **sin redirigir**.
- `403`: mostrar "Esta sección es exclusiva para profesionales."
- `404`: mostrar mensaje de recurso no encontrado.
- `409`: mostrar mensaje de cupo lleno y re-sincronizar la lista.
- `413`: mostrar mensaje de tamaño máximo.
- `415`: mostrar mensaje de formato inválido.
- `400`: mostrar el mensaje del backend.

Los `401`/`403` se validan en tests del servicio/hook inyectando errores; el mock no exige token para no bloquear el desarrollo.

### 4.9 Regresión del perfil público (US-31)

1. Abrir `/profesionales/f47ac10b-58cc-4372-a567-0e02b2c3d479`.
2. Verificar la sección "Trabajos previos".
3. Confirmar que una foto con `title: null` se muestre sin `"null"` y con `alt` de fallback.
4. Abrir el modal de la imagen y verificar el encabezado de fallback.

**Resultado esperado**: la galería pública mantiene su diseño y tolera títulos nulos.

---

## 5. Comandos de verificación

```bash
npm test
npm run typecheck
npm run build
```

Criterios de cierre:

- Toda la suite de Vitest pasa.
- `npm run typecheck` sin errores.
- `npm run build` sin errores (`tsc && vite build`).
- Ningún componente contiene llamadas `axios`/`fetch` directas.
- No se usa `any`.
- No se agregaron dependencias.

---

## 6. Tests esperados

Un archivo por pieza:

```text
src/types/portfolio.test.ts
src/utils/portfolioValidation.test.ts
src/services/portfolioService.test.ts
src/services/portfolioService.mock.test.ts
src/hooks/useMyPortfolio.test.ts
src/components/portfolio/PortfolioUploadForm.test.tsx
src/components/portfolio/PortfolioPhotoCard.test.tsx
src/components/portfolio/DeleteConfirmationDialog.test.tsx
src/components/portfolio/PortfolioEmptyState.test.tsx
src/components/portfolio/PortfolioErrorMessage.test.tsx
src/components/portfolio/PortfolioLoadingState.test.tsx
src/components/portfolio/PortfolioCounter.test.tsx
src/pages/MyPortfolioPage.test.tsx
src/components/profile/PortfolioGallery.test.tsx   # actualizado
src/App.test.tsx                                     # actualizado
```

En `src/test/setup.ts` se agregan stubs de `URL.createObjectURL` y `URL.revokeObjectURL` para jsdom.

El test de `portfolioService.test.ts` debe verificar explícitamente que `create` envía `FormData` y el header `Content-Type: multipart/form-data`.

---

## 7. Troubleshooting

| Síntoma | Causa probable | Solución |
| :--- | :--- | :--- |
| La sección usa datos falsos. | `VITE_ENABLE_MOCK_API=true`. | Poner `false` para usar el servicio real. |
| Error de red con el backend. | Backend no disponible o URL incorrecta. | Revisar `VITE_API_BASE_URL` o activar el mock. |
| El proxy no se usa. | `VITE_API_BASE_URL` es absoluto. | Usar una URL relativa o apuntar directo al backend. |
| Upload falla por contenido. | Header multipart o `FormData` incorrecto. | Revisar el test de header multipart. |
| Título nulo muestra `"null"`. | Regresión en `PortfolioGallery`. | Revisar fallbacks y tests de US-31. |
| Reorder no persiste. | IDs incompletos o error del servidor. | Verificar que se envíen todos los IDs y el rollback. |
| Tests de preview fallan. | jsdom no implementa object URLs. | Revisar stubs en `src/test/setup.ts`. |
