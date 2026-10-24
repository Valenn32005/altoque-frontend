# Quickstart & Verification Guide: Rediseño de Login v2

**Feature Branch**: `specs/03-rediseno-login`  
**Date**: 2026-10-23  
**Status**: Completed  

---

## 1. Requisitos Previos

1. Dependencias del frontend instaladas (`npm install`).
2. Servidor de desarrollo Vite funcional (`npm run dev`).
3. Para pruebas automáticas: entorno Vitest configurado (`npm test`).

---

## 2. Escenarios de Verificación Manual

### Escenario 1: Apertura y Cierre de Modal sobre la Portada
1. Acceder a `http://localhost:5173/` en el navegador.
2. Hacer clic en el botón **"Iniciar Sesión"** de la barra de navegación superior (Header).
3. **Resultado esperado**:
   - La URL cambia a `/login`.
   - La portada (`HomePage`) permanece visible en el fondo, oscurecida por el overlay semitransparente (`rgba(0,0,0,0.55)`).
   - El diálogo de login aparece centrado con bordes redondeados (`20px`) y sombra suave.
   - El scroll en el body queda deshabilitado para evitar desplazamientos accidentales de la página base.
4. Hacer clic en el botón de cierre con cruz **"×"** o hacer clic en el backdrop oscuro fuera del cuadro blanco.
5. **Resultado esperado**: El modal desaparece, la URL regresa a `/` y el scroll de la página vuelve a quedar activo.
6. Volver a abrir `/login` y presionar la tecla `Escape`.
7. **Resultado esperado**: El modal se cierra inmediatamente retornando a `/`.

---

### Escenario 2: Fidelidad Visual de Controles y "Mostrar contraseña"
1. Con el modal de login abierto, observar los controles del formulario:
   - El botón principal es verde (`#178052` / `bg-brand-green`) con el texto exacto **"Ingresar"**.
   - Se muestra la casilla de verificación **"Mostrar contraseña"**.
   - Al pie se encuentra el texto **"¿No tenés una cuenta? Registrate"** en color azul subrayado.
2. Escribir `MiClaveSecreta123` en el campo "Contraseña".
3. **Resultado esperado**: Los caracteres aparecen ocultos en puntos/asteriscos.
4. Marcar la casilla **"Mostrar contraseña"**.
5. **Resultado esperado**: El texto `MiClaveSecreta123` se vuelve legible inmediatamente en texto plano.
6. Desmarcar la casilla.
7. **Resultado esperado**: El texto vuelve a quedar oculto.

---

### Escenario 3: Responsividad en Pantallas Reducidas / Dispositivos Móviles
1. Abrir las herramientas de desarrollador (F12) y emular una pantalla móvil de baja resolución (ej. iPhone SE o pantalla de 360x640px en horizontal).
2. Abrir `/login`.
3. **Resultado esperado**:
   - El modal no desborda la pantalla horizontalmente (ancho máximo del 100% menos márgenes de 32px).
   - Si la altura de la pantalla es menor a la altura del modal, el contenedor activa su barra de desplazamiento vertical interna (`overflow-y: auto`), permitiendo scrollear hasta ver el botón "Ingresar", el botón de Google y el enlace a registro.

---

### Escenario 4: Flujo de Autenticación y Redirección Exitosa
1. En el modal de login, ingresar credenciales válidas registradas previamente.
2. Hacer clic en **"Ingresar"**.
3. **Resultado esperado**:
   - El botón pasa al estado deshabilitado con el texto "Ingresando...".
   - Al recibir la respuesta exitosa, el modal se cierra y la aplicación navega a `/dashboard`.

---

## 3. Comandos de Validación Automatizada

Ejecutar las suites de pruebas unitarias y de integración del login:

```bash
# Ejecutar todas las pruebas vinculadas al login
npm test src/pages/LoginPage.test.tsx src/components/auth/LoginForm.test.tsx src/components/auth/GoogleLoginButton.test.tsx

# Ejecutar el linter y chequeo de tipos TypeScript
npm run lint
npx tsc --noEmit
```
