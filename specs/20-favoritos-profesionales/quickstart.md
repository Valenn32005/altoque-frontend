# Quickstart & Validation Guide: Favoritos (Frontend)

**Feature**: Guardado de profesionales en Favoritos (Frontend) (US-20)
**Date**: 2026-10-30

## 1. Prerrequisitos de Entorno

1. Variables de entorno configuradas en `.env`:
   ```bash
   VITE_API_BASE_URL=http://localhost:8080
   ```
2. Servidor de desarrollo levantado:
   ```bash
   npm run dev
   ```
   Disponible en `http://localhost:4173/`.

## 2. Escenarios de Validación Manual

### Escenario 1: Toggle de favorito desde el perfil público (Happy Path)
1. Iniciar sesión con un usuario con rol `CLIENT`.
2. Navegar a un perfil público de profesional, por ejemplo `/profesionales/<id>`.
3. Verificar que el botón `FavoriteButton` muestre el estado actual (ícono de corazón vacío si no es favorito).
4. Hacer clic en el botón de favorito:
   - El ícono debe pasar instantáneamente a lleno (`fill-brand-red`) con animación sutil.
   - La red debe registrar un `PUT /api/v1/clients/me/favorites/<id>` con respuesta `204`.
5. Recargar la página: el estado debe permanecer como favorito (`isFavorite: true`).
6. Hacer clic nuevamente para quitar:
   - El ícono vuelve a estar vacío de inmediato.
   - La red registra `DELETE /api/v1/clients/me/favorites/<id>` con `204`.

### Escenario 2: Rollback optimista ante falla de red (Error Path)
1. En Developer Tools, activar modo "Offline" o bloquear peticiones a `/api/v1/clients/me/favorites/*`.
2. Estando en el perfil del profesional, hacer clic en el botón de favorito.
3. Observar:
   - El botón cambia de forma optimista inmediatamente.
   - Al fallar la petición de red (timeout / error de red), el botón revierte al estado anterior.
   - Se muestra un toast o mensaje accesible indicando: *"No se pudo actualizar favoritos. Intente nuevamente."*

### Escenario 3: Acceso y visualización en la lista de favoritos (`MyFavoritesPage`)
1. Abrir el menú de usuario en el `Header` y hacer clic en **"Mis Favoritos"** (ruta `/mis-favoritos`).
2. Verificar:
   - Si no hay favoritos, se renderiza el estado vacío con mensaje y CTA para buscar profesionales.
   - Si hay favoritos, se visualizan las tarjetas con foto, nombre, oficios y botón para quitar.
3. Al hacer clic en "Quitar de favoritos" en una tarjeta:
   - La tarjeta se remueve de la lista con feedback.
   - Si era el único elemento, transiciona automáticamente al estado vacío.

### Escenario 4: Protección de roles y no autenticados
1. Cerrar sesión.
2. Ingresar a `/profesionales/<id>`: el botón de favorito no debe permitir guardar (o al pulsarlo redirige a `/login`).
3. Intentar acceder directamente a `/mis-favoritos`: debe redirigir a `/login`.
4. Iniciar sesión con un usuario con rol `PROFESSIONAL`:
   - El menú no debe mostrar "Mis Favoritos".
   - Al intentar entrar a `/mis-favoritos`, se deniega el acceso redirigiendo al dashboard o inicio.

## 3. Pruebas Automatizadas

Ejecutar la suite de pruebas unitarias y de integración de componentes:
```bash
npm run test -- src/services/favoritesService.test.ts
npm run test -- src/hooks/useFavorite.test.ts
npm run test -- src/components/profile/FavoriteButton.test.tsx
npm run test -- src/pages/MyFavoritesPage.test.tsx
```

Ejecutar validación de TypeScript y Linter:
```bash
npm run typecheck
npm run lint
```
