# Quickstart: Validación del Registro de Clientes en Frontend

Este documento detalla los escenarios ejecutables de validación para verificar la integración completa del registro de clientes en [altoque_frontend](file:///home/martin/facultad/altoque/altoque_frontend) con la API de [altoque_backend](file:///home/martin/facultad/altoque/altoque_backend) y los estilos de `docs/ui-reference/base.html`.

---

## 1. Prerrequisitos de Ejecución

1. **Variables de Entorno**:
   Asegurar que `.env` o `.env.local` contenga la URL del backend y las credenciales de prueba:
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api/v1
   VITE_GOOGLE_CLIENT_ID=test-google-client-id
   ```

2. **Servidor Backend en Ejecución**:
   El backend de AlToque debe estar ejecutándose en la rama `dev` exponiendo los endpoints de registro en el puerto configurado (ej: `http://localhost:8080`).

---

## 2. Escenarios de Prueba Manual / E2E

### Escenario 1: Navegación y Formulario Visual
- **Paso 1**: Ingresar a `http://localhost:5173/`.
- **Paso 2**: Verificar que en la barra de navegación superior (Header) aparezca el enlace "Crear cuenta".
- **Paso 3**: Hacer clic en "Crear cuenta" y verificar la redirección a `/registro/cliente`.
- **Resultado Esperado**:
  - Se visualiza la estructura idéntica a `docs/ui-reference/base.html`: fondo verde institucional de cliente (`#178052`), panel informativo a la izquierda con el badge "Cliente", tarjeta blanca centrada (`.card`) y el ícono de marca asomado por detrás (`.peek svg`).

### Escenario 2: Validación Interactiva de Contraseña
- **Paso 1**: En `/registro/cliente`, enfocar el campo "Contraseña".
- **Paso 2**: Escribir `password` -> verificar que se tilda en verde la regla de minúscula, pero se marcan pendientes las de mayúscula, longitud y caracteres especiales.
- **Paso 3**: Escribir `Password123#` -> verificar que todos los requisitos pasan a estado activo/verde.
- **Paso 4**: Escribir `Password123*` (carácter no permitido `*`) -> verificar que se indica que el carácter especial no está permitido.
- **Paso 5**: Hacer clic en "Mostrar contraseña" -> verificar que el texto de la contraseña pasa a ser visible (`type="text"`).

### Escenario 3: Envío Exitoso por Email / Contraseña
- **Paso 1**: Completar:
  - Nombre completo: `Juan Pérez`
  - Email: `juan.perez.test@example.com`
  - Contraseña: `Password123#`
- **Paso 2**: Presionar "Crear cuenta".
- **Resultado Esperado**:
  - El botón pasa a estado de carga (spinner y deshabilitado).
  - El backend responde `201 Created`.
  - La interfaz transiciona a la vista `VerificationNotice`, mostrando un mensaje indicando que se envió un correo de verificación a `juan.perez.test@example.com`.

### Escenario 4: Manejo de Email Duplicado (409 Conflict) y Reenvío
- **Paso 1**: Intentar registrarse nuevamente con `juan.perez.test@example.com`.
- **Resultado Esperado**:
  - El backend responde `409 Conflict` con `{ "resend_verification": true }`.
  - La interfaz muestra un aviso informando que el email ya está registrado y presenta el botón "Reenviar verificación".
  - Al presionar "Reenviar verificación", se realiza la petición a `POST /resend-verification` y se muestra un mensaje de confirmación de envío.

### Escenario 5: Verificación de Cuenta por Enlace
- **Paso 1**: Acceder a `http://localhost:5173/verificar-cuenta?token=<token_valido>`.
- **Resultado Esperado**:
  - La pantalla procesa automáticamente el token mediante `POST /verify`.
  - El backend responde `200 OK` con `{ "message": "Email verificado exitosamente", "access_token": "..." }`.
  - El frontend guarda el `access_token` en `localStorage` mediante `setAuthToken`.
  - Se muestra mensaje de confirmación y botón para ingresar a la plataforma con sesión iniciada.

---

## 3. Ejecución de Tests Automatizados

Ejecutar la suite de pruebas unitarias y de integración de componentes:
```bash
npm run test
```

Pruebas incluidas:
- Validación de formulario y reglas de contraseña (`ClientRegisterForm.test.tsx`).
- Integración de servicios con Axios mocks (`authService.test.ts`).
- Flujo de navegación y verificación de token (`VerifyAccountPage.test.tsx`).
