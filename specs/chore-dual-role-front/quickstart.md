# Quickstart & Verification Guide: Dual Role Frontend

**Feature**: `specs/04-dual-role-frontend` | **Date**: 2026-10-23

Esta guía detalla los pasos para validar localmente el funcionamiento del soporte dual role en el frontend de AlToque.

---

## 1. Validación de Pruebas Automatizadas

Ejecutar la suite completa de tests de Vitest para verificar que los cambios no rompen ningún flujo previo y que las nuevas pruebas cubren los escenarios de doble rol:

```bash
# Ejecutar todas las pruebas unitarias y de componentes
npm test

# O ejecutar específicamente los tests relacionados
npm test src/services/authService.test.ts src/context/AuthContext.test.tsx src/components/layout/Header.test.tsx
```

### Casos de prueba a verificar:
- [ ] `authService.login`: procesa respuesta con `roles: ['CLIENT', 'PROFESSIONAL']`.
- [ ] `authService.switchRole`: despacha `POST /api/v1/me/switch-role` con el payload `{ role: targetRole }` y retorna la respuesta normalizada.
- [ ] `AuthContext`: si el usuario tiene 1 rol, inicia sesión inmediatamente.
- [ ] `AuthContext`: si el usuario tiene 2 roles, activa `pendingRoleSelection` y no establece la sesión en `localStorage` hasta que se llama a `selectRole`.
- [ ] `AuthContext.selectRole`: asigna el rol activo elegido, guarda en `localStorage` y marca la sesión como autenticada.
- [ ] `AuthContext.switchRole`: llama al servicio, actualiza token y rol activo en storage, y redirige a `/`.
- [ ] `Header`: muestra "Cambiar a Profesional" para usuario dual con rol activo `CLIENT`.
- [ ] `Header`: muestra "Cambiar a Cliente" para usuario dual con rol activo `PROFESSIONAL`.
- [ ] `Header`: no muestra opción de cambio para usuarios con rol único o sesiones legadas sin campo `roles`.

---

## 2. Validación Manual en Entorno Local (Paso a Paso)

### Prerrequisitos:
- Servidor frontend en ejecución (`npm run dev`).
- Backend en la rama `feature/mejoras-autenticacion` o mock de red configurado.

### Escenario A: Login con cuenta de Rol Dual
1. Ingresar a `http://localhost:5173/login`.
2. Completar credenciales de un usuario que posea ambos roles activos.
3. Presionar **"Ingresar"**.
4. **Verificación visual**:
   - Se muestra el modal "Elegir rol para continuar".
   - Existen dos botones: "Continuar como Cliente" (verde) y "Continuar como Profesional" (azul).
   - Presionar `Escape` o hacer clic en el fondo oscuro exterior: el modal **no** debe cerrarse.
   - No debe existir botón "×" de cierre.
5. Hacer clic en **"Continuar como Profesional"**.
6. **Resultado esperado**:
   - El modal se cierra.
   - La sesión queda activa como Profesional.
   - El avatar en el Header muestra la información del usuario.

### Escenario B: Conmutación de Rol en Caliente (Header)
1. Con la sesión iniciada como Profesional del Escenario A, hacer clic en el avatar del Header.
2. **Verificación en el menú**:
   - Debe aparecer la opción **"Cambiar a Cliente"**.
3. Hacer clic en **"Cambiar a Cliente"**.
4. **Resultado esperado**:
   - Se dispara la petición a `/api/v1/me/switch-role`.
   - Se actualiza el token y el rol de sesión local a `CLIENT`.
   - La aplicación navega a `/`.
   - Al abrir nuevamente el menú de usuario en el Header, la opción visible ahora es **"Cambiar a Profesional"**.

### Escenario C: Login con cuenta de Rol Único
1. Cerrar sesión.
2. Iniciar sesión con un usuario que posea un solo rol (por ejemplo, solo `CLIENT`).
3. **Resultado esperado**:
   - No se despliega ningún modal de selección.
   - El usuario ingresa directamente a la plataforma.
   - En el menú del Header **no** aparece la opción para cambiar de rol.
