# Quickstart & Verification Guide: Edición del Perfil de Usuario (US 29)

Esta guía documenta los pasos para ejecutar y validar de extremo a extremo la funcionalidad de edición de perfil de usuario y documentación técnica, tanto con el backend real como en modo mock en memoria.

---

## 1. Configuración de Entornos

### 1.1 Backend Real (Rama `feature/us-29-editar-perfil-usuario`)

> [!IMPORTANT]
> La rama de desarrollo `feature/us-29-editar-perfil-usuario` del backend contiene los endpoints de perfil y credenciales, pero **no incluye el endpoint de login** (el cual reside en la rama `dev` del backend).
> Para probar de punta a punta contra un backend real, se requiere un backend que fusione `dev` y la US 29. Mientras tanto, el desarrollo y testing se realizan de forma completa y predecible mediante el **modo mock** (`VITE_ENABLE_MOCK_API=true`) inyectando sesiones directamente en el navegador.

1. **Clonar o posicionarse en el repositorio backend** (cuando esté disponible la rama fusionada):
   ```bash
   git checkout feature/us-29-editar-perfil-usuario
   git pull origin feature/us-29-editar-perfil-usuario
   ```
2. **Levantar el servicio backend** (Spring Boot en puerto 8080):
   ```bash
   ./mvnw spring-boot:run
   ```
3. **Verificar disponibilidad**:
   ```bash
   curl -i http://localhost:8080/api/v1/health
   ```

### 1.2 Configuración del Frontend

En la raíz de este repositorio (`Frontend_AlToque`):

1. **Variables de Entorno (`.env.local`)**:
   - **Para desarrollo y testing aislado con mock (Recomendado)**:
     ```bash
     VITE_ENABLE_MOCK_API=true
     ```
   - **Para integración con backend real fusionado**:
     ```bash
     VITE_API_BASE_URL=http://localhost:8080
     VITE_ENABLE_MOCK_API=false
     ```
2. **Iniciar servidor de desarrollo**:
   ```bash
   npm install
   npm run dev
   ```
   La aplicación se servirá en `http://localhost:5173` (o el puerto configurado en Vite).

---

## 2. Inyección de Sesiones de Prueba (Modo Mock)

Dado que no existe un servicio mock de login, para probar ambos roles con `VITE_ENABLE_MOCK_API=true` (sin requerir backend ni token válido), pegar uno de los siguientes snippets en la consola de herramientas de desarrollo del navegador (`DevTools` -> `Console`):

### Sesión de Rol Cliente
```javascript
localStorage.setItem('al_toque_session', JSON.stringify({
  id: 101,
  fullName: 'Juan Pérez (Cliente)',
  email: 'cliente.juan@altoque.com',
  role: 'CLIENT',
  profilePhotoUrl: null,
  token: 'mock-token-client',
  authenticatedAt: Date.now()
}));
location.reload();
```

### Sesión de Rol Profesional
```javascript
localStorage.setItem('al_toque_session', JSON.stringify({
  id: 202,
  fullName: 'Martín Gómez (Profesional)',
  email: 'pro.martin@altoque.com',
  role: 'PROFESSIONAL',
  profilePhotoUrl: null,
  token: 'mock-token-pro',
  authenticatedAt: Date.now()
}));
location.reload();
```

---

## 3. Escenarios de Validación Manual

### Escenario 1: Edición de Perfil de Cliente
1. Iniciar sesión como Cliente (`role: "CLIENT"`).
2. Hacer clic en el avatar en el `Header` y seleccionar **"Mi perfil"** (ruta `/mi-perfil`).
3. Comprobar que se muestra la vista con datos actuales del cliente.
4. Presionar el botón **"Editar perfil"** (navega a `/mi-perfil/editar`).
5. Modificar el nombre completo, teléfono, ubicación y URL de foto.
6. Dejar el campo obligatorio `full_name` vacío y pulsar "Guardar cambios": verificar que el formulario bloquea el envío y muestra el mensaje *"El nombre no puede quedar vacío."*
7. Ingresar un nombre válido y presionar "Guardar cambios".
8. Verificar que aparece la notificación *"Cambios guardados."* y que el avatar y nombre en el `Header` se actualizan inmediatamente.

### Escenario 2: Edición de Perfil de Profesional y Disponibilidad
1. Iniciar sesión como Profesional (`role: "PROFESSIONAL"`).
2. Navegar a **"Editar perfil"** desde el menú del `Header`.
3. Conmutar el interruptor de disponibilidad operativa de **Disponible** a **No disponible** (`active: false`).
4. Guardar cambios y comprobar la persistencia.
5. Observar la sección de especialidades:
   - Intentar quitar una especialidad: debe desplegarse un modal de confirmación advirtiendo que no podrá volver a agregarse desde la UI.
   - Confirmar: la especialidad se elimina de la lista y se persiste.
   - Si solo queda 1 especialidad: el botón de quitar debe encontrarse deshabilitado.
6. Presionar el botón **"Mi Portfolio (X de 5 fotos)"**: verificar navegación fluida hacia `/mi-portfolio`.

### Escenario 3: Carga y Consulta de Documentación de Credencial
1. En la edición de perfil profesional, ir a la sección de credenciales.
2. Completar el formulario de nueva credencial: Tipo: `Matrícula oficial`, Título: `Matrícula Nacional Gasista`, Emisor: `ENARGAS`, Número: `GAS-99120`.
3. Guardar la credencial: se registra en estado `PENDING`.
4. Seleccionar un archivo para subir como comprobante:
   - Intentar seleccionar un archivo mayor a 5 MB: verificar bloqueo inmediato en el cliente (*"El archivo supera el tamaño máximo permitido de 5 MB."*).
   - Intentar subir un formato no admitido (ej. `.zip` o `.txt`): verificar bloqueo (*"Formato no válido..."*).
   - Seleccionar un archivo válido (`.pdf` o `.jpg` menor a 5 MB) y confirmar: se muestra indicador de carga y notificación de éxito.
5. Presionar **"Ver documento"**:
   - Se abre el visor modal descargando el Blob autenticado.
   - Si el archivo no existe (404), el visor despliega claramente: *"El documento no está disponible."*

### Escenario 4: Control de Acceso y Redirección (Guardias de Ruta)
1. Cerrar sesión (`logout`).
2. Intentar ingresar directamente en la barra del navegador a `/mi-perfil` o `/mi-perfil/editar`.
3. Verificar redirección automática hacia `/login`.
4. Iniciar sesión como Cliente e intentar ingresar a una ruta exclusiva de profesional (si existiera vista diferenciada): verificar mensaje *"No tenés permiso para ver esta página"* sin exponer datos ajenos.

### Escenario 5: Manejo de Sesión Legada sin Rol (Caso Borde)
1. En la consola del navegador (`DevTools` -> `Application` -> `Local Storage`), establecer un objeto de sesión antiguo sin `role`:
   ```javascript
   localStorage.setItem('al_toque_session', JSON.stringify({
     id: 1,
     fullName: 'Usuario Antiguo',
     email: 'antiguo@altoque.com',
     token: 'mock-token',
     authenticatedAt: Date.now()
   }));
   location.reload();
   ```
2. Comprobar que la sesión es aceptada por `isUserSession`, por lo que el usuario sigue figurando como autenticado en la barra superior.
3. Al intentar acceder a "Mi perfil" o "Editar perfil" (desde la URL o el menú del `Header`), verificar que la vista muestra el aviso:
   > *"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"*
4. Pulsar el botón de la vista: comprobar que ejecuta `logout()`, limpia la sesión y redirige a `/login` sin fallos ni errores no capturados en consola.

---

## 4. Comandos de Verificación Automatizada

Ejecutar la suite completa de verificación antes de finalizar:

```bash
# 1. Tests unitarios y de componentes (Vitest + Testing Library)
npm test

# 2. Verificación estricta de tipos TypeScript
npm run typecheck

# 3. Compilación completa de producción (Vite build)
npm run build
```
