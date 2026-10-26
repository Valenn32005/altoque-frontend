# Quickstart: Panel de solicitudes para el profesional (US-4A)

**Feature**: `04A-panel-solicitudes-profesional` | **Plan**: [plan.md](./plan.md) | **Contratos**: [contracts/ui-contracts.md](./contracts/ui-contracts.md)

Guía para levantar, recorrer y validar el panel profesional contra el mock en memoria, sin backend real. Para tipos y endpoints, consultar [data-model.md](./data-model.md) y [contracts/ui-contracts.md](./contracts/ui-contracts.md).

---

## 1. Prerrequisitos

- Node.js 18 LTS o superior.
- npm 9 o superior.
- Dependencias instaladas:

```bash
npm install
```

No se instalan paquetes nuevos para esta historia.

---

## 2. Configuración del entorno

Si no existe `.env`, copiar el ejemplo:

```bash
cp .env.example .env
```

Editar `.env`:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_APP_TITLE=AlToque
VITE_ENABLE_MOCK_API=true
```

- `VITE_ENABLE_MOCK_API=true` → `professionalSolicitudService.mock.ts` y selector de escenarios visible.
- `VITE_ENABLE_MOCK_API=false` → servicio real sobre `apiClient` y sin selector.

Vite solo relee el entorno al iniciar. Reiniciar `npm run dev` después de cambiar el flag.

---

## 3. Sesión de prueba

La historia reutiliza el login y el `ProtectedRoute` existentes. Para no depender del backend, sembrar una sesión en `localStorage` **antes** de entrar a `/solicitudes`.

### 3.1 Profesional

En la consola del navegador (con la app abierta en `http://localhost:4173`):

```js
localStorage.setItem('al_toque_session', JSON.stringify({
  id: 1,
  fullName: 'Profesional Demo',
  email: 'profesional@altoque.test',
  profilePhotoUrl: null,
  profileCompleted: true,
  token: 'demo-professional-token',
  role: 'PROFESSIONAL',
  roles: ['PROFESSIONAL'],
  authenticatedAt: Date.now(),
}));
location.reload();
```

Luego abrir `http://localhost:4173/solicitudes`.

### 3.2 Cliente (regresión)

```js
localStorage.setItem('al_toque_session', JSON.stringify({
  id: 2,
  fullName: 'Cliente Demo',
  email: 'cliente@altoque.test',
  profilePhotoUrl: null,
  profileCompleted: true,
  token: 'demo-client-token',
  role: 'CLIENT',
  roles: ['CLIENT'],
  authenticatedAt: Date.now(),
}));
location.reload();
```

### 3.3 Cerrar la sesión de prueba

```js
localStorage.removeItem('al_toque_session');
localStorage.removeItem('authToken');
sessionStorage.removeItem('al_toque_us4a_mock_scenario');
location.reload();
```

> Con el mock activo, el token no se valida: cualquier valor no vacío sirve. Con el servicio real, usar un JWT válido emitido por el backend.

---

## 4. Ejecutar la aplicación

```bash
npm run dev
```

Abrir `http://localhost:4173/`.

Puntos de entrada:

| URL | Pantalla |
|---|---|
| `/solicitudes` | Listado (profesional) o “Mis solicitudes” (cliente) |
| `/solicitudes/1` | Detalle profesional con fotos |
| `/solicitudes/2` | Detalle sin fotos |
| `/solicitudes/3` | Detalle con una foto rota |
| `/solicitudes/abc` | “Solicitud no encontrada” sin request |
| `/solicitudes/nueva` | Publicar solicitud (cliente, sin cambios) |
| `/solicitudes/1/editar` | Editar solicitud (cliente, sin cambios) |

---

## 5. Selector de escenarios

Visible solo con `VITE_ENABLE_MOCK_API=true`, arriba del título del listado y del detalle.

| Opción | Qué hace |
|---|---|
| Varias páginas | 25 solicitudes, 2 páginas de 20; caso por defecto |
| Vacío | `totalElements: 0` (zona sin solicitudes) |
| Página fuera de rango | Página 0 con datos normales; toda página ≥ 1 devuelve `content: []`, `totalElements: 25`, `totalPages: 2` y `hasNext: false` (determinista) |
| Error de red | Falla sin respuesta |
| 403 | Perfil profesional no habilitado |
| 409 | Cobertura no configurada |
| Sesión vencida | `list` y `getById` responden 401 una vez y restablecen el escenario a “Varias páginas” |
| Detalle no disponible | El listado funciona; todo detalle responde 404 |

- La selección se guarda en `sessionStorage` (`al_toque_us4a_mock_scenario`) y se conserva al navegar al detalle.
- No requiere reiniciar Vite.
- Con el mock apagado, el selector no se renderiza.
- “Página fuera de rango” no depende de contadores ni del número de invocaciones: `React.StrictMode` ejecuta los efectos dos veces en desarrollo y el resultado no cambia.
- “Sesión vencida” es de un solo uso: al emitir el 401, el mock escribe `multi-page` en `sessionStorage`. Después del cierre de sesión y la vuelta al login, el escenario ya está en “Varias páginas” y el desarrollador no queda bloqueado.
- Para volver al estado inicial: elegir “Varias páginas” y recargar, o ejecutar el snippet de §3.3.

---

## 6. Escenarios de validación manual

### 6.1 Listado con varias páginas

1. Escenario “Varias páginas”; abrir `/solicitudes`.
2. Verificar el `h1` “Solicitudes en tu zona” y el subtítulo.
3. Verificar “25 solicitudes”, 20 tarjetas y “Página 1 de 2”.
4. Confirmar que cada tarjeta muestra oficio, título, descripción breve (máx. 2 líneas), zona, distancia (`2,4 km`, `3,0 km`), fecha (`dd/mm/aaaa`) y badge legible.
5. Confirmar que “Página anterior” está deshabilitado.
6. Presionar “Página siguiente”.

**Esperado**: se solicitan `page=1` y `size=20`, se muestran 5 tarjetas, “Página 2 de 2”, “Página siguiente” deshabilitado, la vista vuelve al inicio del listado y el foco queda en el título. Los datos no se reordenan.

### 6.2 Vacío de zona

1. Seleccionar “Vacío”.
2. Verificar “Por ahora no hay solicitudes en tu zona” y la explicación.
3. Confirmar que no hay paginación, ni filtros, ni CTA de cobertura.

**Esperado**: no se confunde con error ni con página fuera de rango.

### 6.3 Página fuera de rango

1. Seleccionar “Página fuera de rango”; abrir `/solicitudes`. La página 0 muestra datos normales (20 tarjetas, “Página 1 de 2”).
2. Presionar “Página siguiente” para solicitar `page=1`.
3. Verificar “No hay resultados en esta página” y el botón “Ir a la primera página”.
4. Confirmar que **no** aparece “Por ahora no hay solicitudes en tu zona” y que la paginación se oculta.
5. Presionar “Ir a la primera página”.

**Esperado**: se solicita `page=0` y se vuelve a mostrar el listado normal con total 25 y “Página 1 de 2”. El escenario es determinista: repetir los pasos devuelve siempre el mismo resultado, incluso con `React.StrictMode` activo.

### 6.4 Error de red, 403, 409

Para cada escenario:

1. Seleccionar la opción.
2. Verificar `role="alert"` y el mensaje (para 403/409, el `message` del backend).
3. Presionar “Reintentar” con el escenario aún activo: el botón se deshabilita mientras carga y el error se mantiene.

**Esperado**:

- Red: “No se pudo conectar con el servidor.” + “Reintentar”.
- 403: mensaje del backend, sin redirección.
- 409: mensaje accionable sobre configurar zona y radio de cobertura, sin enlace a una ruta inexistente.

### 6.5 Sesión vencida (401) en el listado

1. Con el listado cargado, seleccionar “Sesión vencida”.
2. Observar la redirección.

**Esperado**:

- Se limpia `al_toque_session` y `authToken`.
- Se llega a `/login`.
- La redirección ocurre una sola vez, sin parpadeos ni bucle.
- No se muestra “Reintentar” para el 401.
- El mock ya restableció el escenario a “Varias páginas”: al iniciar sesión de nuevo, el listado carga datos normales sin volver a expulsar al desarrollador.

### 6.6 Detalle completo

1. Escenario “Varias páginas”; abrir `/solicitudes/1` (o “Ver detalle de …”).
2. Verificar `h1` con el título, descripción completa con saltos de línea, oficio, zona, disponibilidad, distancia, fecha y badge.
3. Verificar “Volver al listado”.
4. Confirmar que no aparecen nombre/foto/teléfono/correo del cliente, dirección exacta, coordenadas, `clientId`, precio, urgencia, mapa, chat ni “Cotizar”.
5. Verificar que las 3 fotos respetan `displayOrder` y tienen `alt` “Foto n de la solicitud: {título}”.

### 6.7 Galería tolerante

| URL | Caso | Esperado |
|---|---|---|
| `/solicitudes/2` | `photos: []` | “Esta solicitud no incluye fotos.” sin romper el layout |
| `/solicitudes/3` | Una URL inválida | Reemplazo “No se pudo cargar la imagen.” y la otra foto visible |
| `/solicitudes/999` | 404 (escenario normal) | “La solicitud ya no está disponible” + “Volver al listado” |

### 6.8 Id inválido

Abrir `/solicitudes/abc`, `/solicitudes/1.5`, `/solicitudes/-2` y `/solicitudes/0`.

**Esperado**: “Solicitud no encontrada” + “Volver al listado”, sin request de red (verificar en la pestaña Network).

### 6.9 Detalle no disponible

1. Seleccionar “Detalle no disponible” en el listado.
2. Confirmar que el listado sigue mostrando tarjetas.
3. Abrir una tarjeta.

**Esperado**: 404 → “La solicitud ya no está disponible” + “Volver al listado”; sin reintento automático.

### 6.10 Sesión vencida en el detalle

1. Entrar a `/solicitudes/1` con “Varias páginas”.
2. Seleccionar “Sesión vencida” en el selector del detalle.

**Esperado**: mismo cierre de sesión y redirección única que en §6.5. En el detalle, el mock también restablece el escenario a “Varias páginas” antes de rechazar el 401.

### 6.11 Acceso por rol

| Sesión | URL | Esperado |
|---|---|---|
| Profesional | `/solicitudes` | Panel nuevo con layout azul y sin buscador en la topbar |
| Profesional | `/solicitudes/1` | Detalle profesional |
| Cliente | `/solicitudes` | “Mis solicitudes” con sus acciones, sin cambios |
| Cliente | `/solicitudes/1` | Pantalla “No tenés permiso para ver esta página” |
| Cliente | `/solicitudes/nueva` | Publicar solicitud, sin cambios |
| Cliente | `/solicitudes/1/editar` | Editar solicitud, sin cambios |
| Sin sesión | `/solicitudes` o `/solicitudes/1` | Redirección a `/login` |

> La validación de cliente de `/solicitudes/1/editar` usa datos reales (`solicitudService`), no el mock profesional. Para la regresión alcanza con verificar que la ruta y la pantalla siguen resolviendo como antes; si no hay backend, la pantalla mostrará su error de carga habitual.

### 6.12 Responsive y accesibilidad

1. Reducir el viewport a 375 px.
2. Verificar que tarjetas, paginación y galería se apilen sin scroll horizontal.
3. Recorrer con `Tab`: foco visible en todos los controles.
4. Verificar un único `h1` por pantalla.
5. Con un lector de pantalla o el árbol de accesibilidad, confirmar `aria-busy`, `role="alert"` y los `alt`.

---

## 7. Comandos de verificación

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Criterios de cierre:

- Toda la suite de Vitest pasa.
- `tsc --noEmit` sin errores.
- `vite build` sin errores.
- Sin `any` y sin llamadas `axios`/`fetch` en componentes.
- Sin dependencias nuevas en `package.json`.
- Las rutas de cliente siguen funcionando.

---

## 8. Tests esperados

Un archivo por pieza, colocado junto al código:

```text
src/utils/solicitudFormat.test.ts
src/utils/professionalSolicitudMockScenario.test.ts
src/services/professionalSolicitudService.test.ts
src/services/professionalSolicitudService.mock.test.ts
src/hooks/useProfessionalSolicitudes.test.ts
src/hooks/useProfessionalSolicitudDetail.test.ts
src/components/solicitudes/ProfessionalSolicitudCard.test.tsx
src/components/solicitudes/SolicitudPagination.test.tsx
src/components/solicitudes/SolicitudListSkeleton.test.tsx
src/components/solicitudes/SolicitudZoneEmptyState.test.tsx
src/components/solicitudes/SolicitudOutOfRangeState.test.tsx
src/components/solicitudes/SolicitudListErrorState.test.tsx
src/components/solicitudes/SolicitudPhotoGallery.test.tsx
src/components/solicitudes/SolicitudDetailSkeleton.test.tsx
src/components/solicitudes/MockScenarioSelector.test.tsx
src/pages/SolicitudesIndexPage.test.tsx
src/pages/ProfessionalSolicitudesPage.test.tsx
src/pages/ProfessionalSolicitudDetailPage.test.tsx
src/App.test.tsx                                  # actualizado
```

Casos obligatorios:

- Distancia y fecha con los valores de §6.1.
- Parseo de id inválido sin request.
- Paginación real del mock y página fuera de rango determinista (página 0 con datos, página ≥ 1 vacía).
- Cada escenario del mock, incluido 401.
- Reset del 401: tras el primer rechazo, `getProfessionalSolicitudMockScenario()` devuelve `multi-page` y la llamada siguiente resuelve datos normales, tanto en `list` como en `getById`.
- Respuesta obsoleta: dos `list` resueltas fuera de orden; gana la última.
- 401 en listado y detalle: `logout()` una vez, sin “Reintentar”, sin bucle.
- Galería con 0 fotos, 1 foto rota y todas rotas.
- `clientId` ausente del DOM.
- `/solicitudes` por rol y regresión de `/solicitudes/nueva` y `/solicitudes/:id/editar`.

En tests, `sessionStorage.clear()` en `beforeEach` y fechas de fixtures a las `12:00:00Z`.

---

## 9. Troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| Se ven datos falsos | `VITE_ENABLE_MOCK_API=true` | Poner `false` y reiniciar `npm run dev` |
| No aparece el selector | Mock apagado o Vite sin reiniciar | Activar el flag y reiniciar |
| El escenario no cambia | Se editó `sessionStorage` sin disparar el refetch | Usar el `<select>` o recargar la página |
| Redirección a `/login` en bucle | Regresión en el guard de 401 | Revisar que `logout()` se llame una vez y que no haya `navigate` en el hook |
| Error de red con backend | Backend no disponible o URL incorrecta | Usar el mock o revisar `VITE_API_BASE_URL` |
| Un cliente ve el panel profesional | Regresión en `SolicitudesIndexPage` o en `allowedRoles` | Revisar la tabla de rutas de los contratos |
| `/solicitudes/nueva` abre un detalle | Orden de rutas o `:id` capturando “nueva” | Declarar las rutas estáticas antes de `/solicitudes/:id` |
| Tests de fechas fallan en otra máquina | Fixture fuera del mediodía UTC | Usar `T12:00:00Z` |
| `scrollIntoView is not a function` | jsdom no lo implementa | Mantener la llamada con optional chaining |

---

## 10. Definition of done

- [ ] `/solicitudes` resuelve por rol sin romper al cliente.
- [ ] `/solicitudes/:id` es solo profesional y valida el id sin request.
- [ ] Listado con tarjetas, total, paginación y todos los estados.
- [ ] Detalle completo, sin datos prohibidos ni cotización.
- [ ] Galería tolerante a vacío y a imágenes rotas.
- [ ] 401 cierra sesión y redirige una sola vez; el mock vuelve solo a “Varias páginas”.
- [ ] Mock con escenarios seleccionables por `sessionStorage`; “Página fuera de rango” determinista.
- [ ] Tests colocados, `npm test`, `npm run typecheck`, `npm run lint` y `npm run build` en verde.
- [ ] Sin dependencias nuevas, sin `any`, imports relativos.
