# Quickstart Guide: Ver Perfil del Cliente (US 32)

Este documento detalla los pasos para levantar y validar de extremo a extremo la pantalla de Perfil de Cliente (`/clients/:clientId` o `/clientes/:clientId`) en el entorno de desarrollo local.

---

## 1. Prerrequisitos

- **Node.js**: Versión 18+ o 20+ LTS instalada.
- **Backend AlToque**: Levantado localmente en `http://localhost:8080` (posee el endpoint `GET /api/v1/clients/{clientId}/profile` con rol `PROFESIONAL`).
- **Dependencias del Frontend**: Instaladas mediante `npm install`.
- Un **token JWT de un usuario con rol Profesional** (emitido por `/auth/login` del backend), ya sea configurado o disponible en el storage según lo maneje `apiClient`.

---

## 2. Configuración de Entorno

Asegurarse de que el archivo `.env` en la raíz de `Frontend_AlToque` contenga la URL base del backend:

```bash
VITE_API_BASE_URL=http://localhost:8080
```

> **Identificador del cliente**: el backend expone el perfil bajo un ID numérico (`Long`, `BIGSERIAL`). Usar un `clientId` válido de la base de datos (tabla `users` rol `CLIENT`); por ejemplo, un ID de cliente registrado en los datos semilla del backend.

---

## 3. Comandos de Ejecución y Validación

### Iniciar el servidor de desarrollo Vite
```bash
npm run dev
```
La aplicación quedará escuchando en la URL que indica la consola (por defecto `http://localhost:5173`; si se usa preview, `http://localhost:4173`).

### Ejecutar la suite de pruebas unitarias y de integración
```bash
npm test
```
o en modo observación interactivo:
```bash
npm run test:watch
```

### Ejecutar verificación estricta de TypeScript
```bash
npm run typecheck
```

### Ejecutar validación de Linter y Estilos
```bash
npm run lint
```

---

## 4. Escenarios de Validación Manual (User Journeys)

### Escenario 1: Visualización de un Perfil de Cliente Completo

1. Con el backend corriendo, teniendo sesión de profesional y un `clientId` válido (ej. `1001`), navegar a:
   `http://localhost:5173/clients/1001`

2. **Resultado Esperado**:
   - Header: nombre completo, avatar (o iniciales como fallback) y zona aproximada ("Palermo, CABA") con "Miembro desde …".
   - Resumen de reputación: estrellas + promedio con coma decimal (ej. "4,5") y "12 reseñas".
   - Métricas de actividad: solicitudes publicadas (ej. 5) y contrataciones concretadas (ej. 4).
   - Listado de reseñas con comentario, autor profesional y fecha en formato español, ordenado del más reciente al más antiguo.
   - Leyenda visible indicando que las reseñas solo las ve la comunidad de profesionales.
   - No se exponen datos privados del cliente (DNI, teléfono, email, dirección).

### Escenario 2: Cliente sin Reseñas (Empty States)

1. Navegar al perfil de un cliente sin reseñas: `http://localhost:5173/clients/<CLIENTID_SIN_RESEÑAS>`
2. **Resultado Esperado**:
   - Promedio de calificación en 0 estrellas y "0 reseñas".
   - Mensaje amigable en la lista de reseñas: "Este cliente todavía no tiene calificaciones." sin romper el layout.

### Escenario 3: Identificador con Formato Inválido (400)

1. Navegar a una ruta con identificador no numérico:
   `http://localhost:5173/clients/perfil-invalido`
2. **Resultado Esperado**:
   - Pantalla "Identificador no válido" con badge **400**, descripción "El identificador del cliente no tiene un formato válido." y sin petición de red hacia el backend.

### Escenario 4: Sin Autenticación como Profesional (401 / 403)

1. Sin token profesional (o con token de cliente): navegar a `http://localhost:5173/clients/1001`.
2. **Resultado Esperado**:
   - Con token ausente/inválido: error **401** "Debés iniciar sesión para ver el perfil del cliente." según mensaje del backend.
   - Con rol no profesional: error **403** con la indicación de acceso exclusivo para profesionales.

### Escenario 5: Cliente Inexistente (404)

1. Navegar a `http://localhost:5173/clients/999999999`
2. **Resultado Esperado**:
   - Pantalla de error **404** indicando que el cliente no existe o no está disponible, con botón para volver (`navigate(-1)`).

### Escenario 6: Falla de Red / Backend Apagado

1. Detener el backend o configurar una URL inexistente en `.env`.
2. Intentar cargar cualquier perfil de cliente.
3. **Resultado Esperado**:
   - Tarjeta de error de conexión con botón "Reintentar".
   - Al pulsar "Reintentar", el frontend reejecuta la solicitud sin requerir recargar la pestaña.

### Escenario 7: Integración Pendiente Solicitud / Chat

- Los accesos desde el detalle de una Solicitud y desde un Chat están **documentados como pendientes** en `docs/` y `README.md` (ver tarea T018): mientras esas pantallas no existan, la validación de AC-1 se realiza por URL directa.

---

## 5. Verificación Automatizada de Extremo a Extremo

```bash
npm test          # servicios, hook, componentes, página y rutas
npm run typecheck # contratos estrictos, cero any
npm run lint      # estándar y estilos
```
