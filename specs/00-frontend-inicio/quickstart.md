# Quickstart & Validation Guide: Inicialización del Frontend AlToque

**Feature**: `00-frontend-inicio`  
**Date**: 2026-10-15  
**Spec Reference**: [spec.md](spec.md)  
**Data Model**: [data-model.md](data-model.md)  
**Contracts**: [contracts/ui-contracts.md](contracts/ui-contracts.md)  

---

## 1. Prerrequisitos

Para ejecutar y validar el proyecto frontend en un entorno de desarrollo local se requiere:

- **Node.js**: Versión 18.x LTS o 20.x LTS instalada (`node -v`).
- **npm**: Versión 9.x o 10.x instalada (`npm -v`).
- *(Opcional)* **Docker & Docker Compose**: Si se prefiere levantar mediante contenedor sin instalar Node.js localmente.
- *(Recomendado para validación de integración)*: Backend de AlToque levantado en `http://localhost:8080` (ver `../altoque_backend/README.md`).

---

## 2. Preparación del Entorno Local

1. **Clonar e ingresar al directorio del frontend**:
   ```bash
   cd altoque_frontend
   ```

2. **Configurar variables de entorno**:
   Copiar la plantilla `.env.example` para crear el archivo local `.env`:
   ```bash
   cp .env.example .env
   ```
   *Verificar que `VITE_API_BASE_URL` apunte a `http://localhost:8080`.*

3. **Instalar dependencias**:
   ```bash
   npm install
   ```

---

## 3. Escenarios de Validación Paso a Paso

### Escenario 1: Levantamiento del Servidor de Desarrollo (User Story 1 - P1)

1. **Ejecutar el comando de desarrollo**:
   ```bash
   npm run dev
   ```
2. **Resultado esperado**:
   - La terminal muestra el banner de Vite indicando que el servidor arrancó en menos de 3 segundos:
     ```text
       VITE v5.x.x  ready in 280 ms

       ➜  Local:   http://localhost:5173/
       ➜  Network: use --host to expose
     ```
3. **Validación visual**:
   - Abrir `http://localhost:5173/` en el navegador.
   - Debe visualizarse la pantalla de bienvenida de AlToque con estilos de Tailwind aplicados (cabecera con logo, título y sección de diagnóstico).

---

### Escenario 2: Verificación de Conectividad con el Backend (User Story 2 - P1)

#### Caso 2.A: Backend Disponible (Estado Operativo / UP)
1. **Condición previa**: El backend de AlToque está ejecutándose en `http://localhost:8080`.
2. **Acción**: Cargar o recargar la página `http://localhost:5173/`.
3. **Resultado esperado**:
   - La sección de diagnóstico muestra un indicador verde con la etiqueta **"Sistema Operativo"**.
   - Se despliegan dos tarjetas:
     - **Backend API**: Estado `UP`, versión `1.0.0`.
     - **Base de Datos PostgreSQL**: Estado `UP`, detalle `isValid()`.
   - En la pestaña de red de las Developer Tools del navegador se observa una petición exitosa `GET http://localhost:8080/api/v1/health` con código `200 OK`.

#### Caso 2.B: Backend Desconectado (Manejo Resiliente de Error)
1. **Condición previa**: El backend no está corriendo en el puerto 8080.
2. **Acción**: Cargar la página `http://localhost:5173/`.
3. **Resultado esperado**:
   - La sección de diagnóstico muestra un banner de advertencia visual en color rojo/ámbar: **"Backend No Disponible - Error de Conexión"**.
   - Se muestra un botón de **"Reintentar Conexión"**.
   - No se produce ningún error no controlado en la consola de JavaScript; el error de Axios fue capturado limpiamente en `src/services/health.ts`.

---

### Escenario 3: Ejecución de Linters y Verificación de Tipos (User Story 3 - P2)

1. **Chequeo de tipos estricto con TypeScript**:
   ```bash
   npm run typecheck
   ```
   *Resultado esperado:* Exit code 0, 0 errores tipográficos.

2. **Chequeo de calidad de código con ESLint**:
   ```bash
   npm run lint
   ```
   *Resultado esperado:* 0 advertencias o errores reportados.

---

### Escenario 4: Ejecución de Tests Unitarios y de Integración UI

1. **Ejecutar suite de tests con Vitest**:
   ```bash
   npm run test
   ```
2. **Resultado esperado**:
   - Todos los tests unitarios de componentes y servicios pasan exitosamente (100% pasando).

---

### Escenario 5: Construcción para Producción (Build Validation)

1. **Ejecutar empaquetado de producción**:
   ```bash
   npm run build
   ```
2. **Resultado esperado**:
   - Vite compila sin errores los artefactos en el directorio `dist/`, generando archivos CSS y JS minimizados.
3. **Previsualizar el build**:
   ```bash
   npm run preview
   ```
   - Abre el servidor de preview en `http://localhost:4173/` reproduciendo el comportamiento de producción.
