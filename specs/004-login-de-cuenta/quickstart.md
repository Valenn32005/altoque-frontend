# Quickstart: Validación de Inicio de Sesión de Usuario

**Feature**: `004-login-de-cuenta`  
**Date**: 2026-10-19  

Esta guía describe los prerrequisitos, comandos de arranque y escenarios de prueba manuales y automatizados para validar de extremo a extremo la funcionalidad de inicio de sesión de AlToque.

---

## 1. Prerrequisitos y Configuración Local

1. **Entorno Node.js**: Node.js 18+ o 20+ LTS instalado localmente.
2. **Dependencias**:
   ```bash
   npm install
   ```
3. **Variables de Entorno**:
   Asegurar la existencia de `.env` a partir de la plantilla:
   ```bash
   cp .env.example .env
   ```
   Verificar que `VITE_API_BASE_URL` apunte a la API backend (por ejemplo: `http://localhost:8080`).

---

## 2. Puesta en Marcha

Iniciar el servidor de desarrollo local de Vite:
```bash
npm run dev
```
La aplicación quedará disponible de inmediato en `http://localhost:5173`.

---

## 3. Escenarios de Validación Paso a Paso

### Escenario 1: Inicio de Sesión Exitoso con Email y Contraseña (US1)
1. Abrir el navegador en `http://localhost:5173`.
2. Hacer clic en el enlace **"Iniciar Sesión"** en la barra superior (Header).
3. Verificar que la URL cambie a `/login` y se renderice la tarjeta de inicio de sesión con los campos "Correo electrónico" y "Contraseña".
4. Ingresar credenciales válidas de un usuario registrado y activo:
   - **Correo**: `usuario@ejemplo.com`
   - **Contraseña**: `Password123#`
5. Presionar el botón **"Iniciar Sesión"**.
6. **Resultado Esperado**:
   - El botón muestra brevemente un indicador de carga (spinner) y se desactiva para evitar dobles clics.
   - El sistema valida con el backend, almacena el token en `localStorage` (clave `al_toque_session`).
   - El usuario es redirigido automáticamente a la pantalla principal (`/`).
   - El Header ahora muestra el nombre del usuario logueado (`Juan Pérez`) y el botón para "Cerrar Sesión".
   - Al recargar la página (F5), la sesión activa se preserva sin requerir reingresar credenciales.

---

### Escenario 2: Validación en Cliente y Mensajes Seguros de Error (US2)
1. Estando en `/login`, presionar "Iniciar Sesión" con los campos en blanco.
   - **Resultado Esperado**: En menos de 100ms y sin realizar llamadas de red, los campos se marcan en rojo indicando que son obligatorios.
2. Escribir un correo sintácticamente inválido (ej. `correo-mal-formado`) y desenfocar el campo.
   - **Resultado Esperado**: Se muestra la advertencia *"Formato de correo electrónico inválido"*.
3. Ingresar un correo inexistente o contraseña equivocada (ej. `noexiste@altoque.com` / `claveErronea123`).
4. Presionar "Iniciar Sesión".
   - **Resultado Esperado**: La interfaz deniega el acceso y muestra una alerta roja con el mensaje genérico:
     > *"Correo electrónico o contraseña incorrectos"*
   - No se divulga si el fallo fue del correo o de la contraseña (protección contra enumeración).

---

### Escenario 3: Manejo de Cuentas No Verificadas (US3)
1. Ingresar las credenciales de un usuario registrado cuya cuenta aún no ha sido activada por email.
2. Presionar "Iniciar Sesión".
3. **Resultado Esperado**:
   - El sistema deniega el acceso con código 403.
   - Se muestra una alerta informativa:
     > *"Cuenta no verificada. Por favor revise su correo para activar su cuenta."*
   - Aparece un botón interactivo: **"Reenviar correo de activación"**.
4. Hacer clic en "Reenviar correo de activación".
   - **Resultado Esperado**: Se despacha la solicitud de reenvío y se muestra una confirmación visual informando que el nuevo enlace fue despachado.

---

### Escenario 4: Protección contra Intentos Excesivos y Falla de Red (US4)
1. Realizar 5 intentos fallidos consecutivos de inicio de sesión con contraseña equivocada.
2. En el 6to intento, el backend responde con código 429 Too Many Requests.
   - **Resultado Esperado**: La interfaz muestra una alerta de advertencia:
     > *"Demasiados intentos fallidos. Por favor espere unos momentos antes de reintentar."*
3. Apagar el backend o desconectar internet e intentar iniciar sesión.
   - **Resultado Esperado**: La interfaz captura el error de red sin romperse y muestra un mensaje amigable orientando a verificar la conexión.

---

### Escenario 5: Inicio de Sesión con Google (US5)
1. En la pantalla de login, verificar la presencia del botón **"Continuar con Google"**.
2. Hacer clic en el botón y autorizar el acceso con una cuenta de Google en la ventana emergente.
3. **Resultado Esperado**:
   - Google entrega el ID token al cliente AlToque.
   - El cliente delega el token a `/api/v1/login/google`.
   - Se establece la sesión activa y el usuario es redirigido a Home mostrando su nombre y foto de perfil provenientes de Google.
4. Si el usuario cancela la ventana de Google, la interfaz permanece en la pantalla de login con un aviso amigable y sin inconsistencias de estado.

---

## 4. Ejecución de Pruebas Automatizadas

Para validar las pruebas unitarias y de integración de componentes, servicios y hooks:

```bash
# Ejecución en modo CI / único paso
npm test

# Ejecución en modo observador interactivo
npm run test:watch
```

Las suites de prueba cubren:
- `authService.test.ts`: Pruebas de consumo de endpoints, mapeo de errores HTTP (400, 401, 403, 429), persistencia y limpieza de `localStorage`.
- `LoginForm.test.tsx`: Validaciones de formularios, despliegue de mensajes de error, prevención de submit múltiple y callback `onSuccess`.
- `AuthContext.test.tsx`: Ciclo de vida de autenticación, preservación de estado e intercepción de sesión.
