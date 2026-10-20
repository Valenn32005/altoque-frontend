# Quickstart Guide: Visualización del Perfil del Profesional (US 31)

Este documento detalla los pasos para levantar y validar de extremo a extremo la pantalla de Perfil de Profesional (`/profesionales/:id`) en el entorno de desarrollo local, usando los datos de demostración que provee el backend de AlToque.

---

## 1. Prerrequisitos

- **Node.js**: Versión 18+ o 20+ LTS instalada.
- **Backend AlToque**: Levantado localmente en `http://localhost:8080` con el perfil `dev`.
- **Dependencias del Frontend**: Instaladas mediante `npm install`.

---

## 2. Configuración de Entorno

Asegurarse de que el archivo `.env` en la raíz de `Frontend_AlToque` contenga la URL base del backend:

```bash
VITE_API_BASE_URL=http://localhost:8080
```

### Datos de demostración del backend

El backend aplica la migración de datos `src/main/resources/db/seed/V100__seed_demo_profiles.sql` junto con Flyway cuando se ejecuta con el perfil `dev` (`SPRING_PROFILES_ACTIVE=dev`, valor por defecto). El seed **no se ejecuta en producción ni en tests**.

| UUID | Profesional | Datos disponibles |
| :--- | :--- | :--- |
| `f47ac10b-58cc-4372-a567-0e02b2c3d479` | Mariano Rodríguez (activo) | Avatar, oficios Gasista Matriculado y Plomería, 2 especialidades, matrícula ENARGAS `MN-48291` declarada, declaración jurada, 34 reseñas con promedio 4.8 y 2 fotos de portfolio. |
| `a1b2c3d4-e5f6-7890-abcd-ef1234567890` | Federico Gómez (activo) | Oficio Electricidad, especialidad "Instalaciones eléctricas domiciliarias", sin credenciales, sin reseñas y sin portfolio. |
| `bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb` | Profesional Suspendido (inactivo) | No debe ser visible: el endpoint responde `404`. |

> **Nota**: los perfiles incluyen datos privados en la base (`dni`, `phone`, `email`, `address`) que el DTO público **no expone**. No deben aparecer en la respuesta ni en la interfaz.

---

## 3. Comandos de Ejecución y Validación

### Iniciar el servidor de desarrollo Vite
```bash
npm run dev
```
La aplicación quedará escuchando en `http://localhost:4173`.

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

### Escenario 1: Visualización de un Profesional Completo

1. Con el backend AlToque corriendo con el perfil `dev`, navegar en el navegador a:
   `http://localhost:4173/profesionales/f47ac10b-58cc-4372-a567-0e02b2c3d479`

2. **Resultado Esperado**:
   - Se muestra el nombre completo **"Mariano Rodríguez"**, su avatar (`https://cdn.altoque.com/avatars/mariano-rodriguez.jpg`) o las iniciales como fallback.
   - Se exhiben los tags de oficios **"Gasista Matriculado"** y **"Plomería"**.
   - Especialidades: **"Instalación y calibración de calderas"** (Gasista) y **"Termofusión de cañerías de agua"** (Plomería).
   - Credenciales:
     - **Matrícula Nacional Gasista de 1ra Categoría** — emisor **ENARGAS**, número **MN-48291** (declarada; AlToque no valida matrículas).
     - **Declaración Jurada de Antecedentes y Experiencia** — emisor **Plataforma AlToque** (declarada; no implica validación de la plataforma).
   - Reputación: promedio **4.8** con **34 reseñas**.
   - Reseñas recientes: el seed genera 34 reseñas (**"Cliente 1"** a **"Cliente 34"**), ordenadas de la más reciente a la más antigua. Las primeras 27 tienen 5 estrellas y las restantes 4 estrellas.
   - Portfolio: **"Instalación de caldera dual e hidromasaje"** y **"Renovación de cañerías de baño"**, en ese orden.
   - **Privacidad**: no se muestran DNI, teléfono, email ni dirección.

### Escenario 2: Profesional Nuevo sin Reseñas ni Portfolio (Empty States)

1. Navegar al perfil de un profesional sin reseñas ni portfolio:
   `http://localhost:4173/profesionales/a1b2c3d4-e5f6-7890-abcd-ef1234567890`

2. **Resultado Esperado**:
   - Se muestra el nombre **"Federico Gómez"** y el oficio **"Electricidad"**.
   - Especialidad: **"Instalaciones eléctricas domiciliarias"**.
   - El bloque de reputación muestra el texto claro: **"Profesional sin calificaciones registradas"**.
   - La sección de portfolio muestra el mensaje informativo amigable sin romper el layout.
   - No hay credenciales declaradas porque `credentials` está vacío.
   - El backend responde con `averageRating: null`, `totalReviews: 0`, `hasReviews: false`, `recentReviews: []` y `portfolio: []`.

### Escenario 3: Profesional Inactivo o Suspendido (Error 404)

1. Navegar al perfil del profesional inactivo del seed:
   `http://localhost:4173/profesionales/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb`

2. **Resultado Esperado**:
   - El backend responde `404 Not Found`.
   - Se renderiza la pantalla **"Profesional no encontrado"** con el botón **"Volver al inicio"**.

### Escenario 4: Perfil Inexistente (Error 404)

1. Navegar a un identificador UUID no registrado:
   `http://localhost:4173/profesionales/00000000-0000-0000-0000-000000000000`

2. **Resultado Esperado**:
   - Se renderiza la pantalla amigable de error indicando **"Profesional no encontrado"**.
   - Se incluye un botón para volver a la página de inicio.

### Escenario 5: Identificador con Formato Inválido

1. Navegar a una ruta con un identificador que no es UUID:
   `http://localhost:4173/profesionales/id-invalido-123`

2. **Resultado Esperado**:
   - El frontend valida el formato UUID antes de consultar y muestra **"Profesional no encontrado"** sin emitir una petición de red innecesaria.

> Si se invoca directamente el backend con un ID inválido, el endpoint responde `400 Bad Request` indicando formato UUID no válido.

### Escenario 6: Falla de Red / Backend Apagado

1. Detener el backend o configurar una URL inexistente en `.env`.
2. Intentar cargar cualquier perfil de profesional.
3. **Resultado Esperado**:
   - Tras el intento de conexión, se muestra un banner/tarjeta de error de conexión con un botón de **"Reintentar"**.
   - Al pulsar **"Reintentar"**, el frontend reejecuta la solicitud sin requerir recargar la pestaña del navegador.
   
