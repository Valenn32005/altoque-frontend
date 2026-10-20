# AlToque 🛠️⚡

> **Marketplace de servicios** que conecta de forma ágil y segura a clientes que necesitan resolver reparaciones, mantenimiento o mejoras en el hogar con profesionales de oficio verificados.

---

## 📖 Tabla de Contenidos
1. [Descripción de la Aplicación](#-descripción-de-la-aplicación)
2. [Visión del Producto](#-visión-del-producto)
3. [Alcance (Es / No Es / Hace / No Hace)](#-alcance-es--no-es--hace--no-es)
4. [Características Principales del MVP](#-características-principales-del-mvp)
5. [Equipo de Trabajo (Grupo 1)](#-equipo-de-trabajo-grupo-1)
6. [Instalación y Configuración](#-instalación-y-configuración)

---

## 🚀 1. Descripción de la Aplicación
**AlToque** es una plataforma web desarrollada en el marco de la materia **Gestión del Desarrollo de Sistemas de Información (GDSI)** de la **Facultad de Ingeniería de la Universidad de Buenos Aires (FIUBA)**. 

El sistema actúa como un intermediario de confianza que simplifica la contratación de servicios del hogar. Resuelve el problema clásico de la falta de referencias o contactos de confianza al centralizar la publicación de necesidades por parte de los clientes, la recepción y comparación de presupuestos (cotizaciones) de distintos profesionales, la gestión de pagos con retención de fondos (*escrow*), un sistema de resolución de disputas y un esquema robusto de reputación basado en calificaciones y reseñas verificadas.

---

## 🎯 2. Visión del Producto
* **Para:** Personas que necesitan resolver reparaciones, mantenimiento o mejoras en su hogar, y profesionales de oficio que buscan nuevas oportunidades de trabajo.
* **Quienes:** Necesitan encontrar un profesional confiable para resolver una necesidad concreta sin contar necesariamente con contactos previos, y profesionales que desean ofrecer sus servicios y conseguir nuevos clientes de forma directa.
* **Nuestro producto ("AlToque"):** Es un marketplace de servicios que conecta clientes con profesionales de distintos oficios.
* **Que:** Facilita a los clientes encontrar profesionales adecuados, comparar propuestas y contratar de manera segura, permitiendo a los prestadores construir reputación y acceder a nuevas oportunidades laborales.
* **Diferente a:** Alternativas como recomendaciones personales, grupos de WhatsApp, redes sociales, buscadores tradicionales y otras plataformas del mercado.
* **Nuestro valor diferencial:** Se destaca mediante un sistema de *matching* y recomendación según oficio, ubicación y disponibilidad, perfiles verificados, propuestas comparables, reputación basada en trabajos reales y herramientas de gestión de contratación y disputas.

---

## 📋 3. Alcance (Es / No Es / Hace / No Hace)

| **Es** | **No Es** |
| :--- | :--- |
| • Un marketplace que conecta la demanda de trabajos con la oferta de profesionales verificados.<br>• Un intermediario de confianza entre clientes y profesionales.<br>• Un espacio donde los profesionales construyen y muestran su reputación. | • Una empresa de oficios que ejecuta los trabajos directamente.<br>• Una red social o lista de contactos tradicional.<br>• Un organismo oficial de certificación o matriculación. |

| **Hace** | **No Hace** |
| :--- | :--- |
| • Publicación de necesidades y búsqueda de profesionales por oficio y zona.<br>• Envío, recepción y comparación de cotizaciones competitivas.<br>• Contratación y pago con retención temporal de fondos.<br>• Gestión de disputas, calificaciones y reseñas bidireccionales. | • No ejecuta los trabajos ni garantiza por sí mismo el resultado final.<br>• No fija obligatoriamente los precios ni decide qué profesional debe elegir el usuario.<br>• No otorga matrículas o certificaciones oficiales. |

---

## 💡 4. Características Principales del MVP
* **Gestión de Cuentas y Perfiles:** Registro diferenciado para Clientes y Profesionales, validación de credenciales, declaraciones juradas de experiencia y carga de *portfolio*.
* **Solicitudes y Búsqueda:** Publicación de requerimientos de mantenimiento/reparación, filtros avanzados por zona, precio, calificación y marcado de disponibilidad para trabajos urgentes.
* **Cotizaciones y Chat:** Intercambio de propuestas económicas, estimaciones de tiempo, resumen comparativo y chat interno en tiempo real.
* **Pagos y Seguridad:** Pasarela de pagos con retención de fondos como garantía hasta la conformidad del servicio, historial de transacciones y comprobantes digitales.
* **Disputas y Reputación:** Sistema de apertura de reclamos con aporte de evidencias y calificaciones mutuas (1 a 5 estrellas con reseñas).

---

## 👥 5. Equipo de Trabajo (Grupo 1)
Desarrollado por el **Grupo 1** para el segundo cuatrimestre de **GDSI (FIUBA)**:

* **Garcia Vazquez,Valentino**
* **Alonso Franco,Martin** 
* **Beltrame Labanca, Agustin** 
* **Van de Velde, Tomas** 
* **Savone, Federico Miguel** 
* **Gonzalez, Mailen** 

---

## 🛠️ 6. Instalación y Configuración

### Prerrequisitos

- **Node.js**: Versión 18.x LTS o superior (`node -v`).
- **npm**: Versión 9.x o superior (`npm -v`).
- *(Opcional)* **Docker & Docker Compose**: Para levantar el frontend mediante contenedor.
- **Backend de AlToque** ejecutándose en `http://localhost:8080` (ver sección [Levantar el Backend](#levantar-el-backend-antes-de-empezar) con el paso a paso).

### Tech Stack Frontend

| Capa | Tecnología |
| :--- | :--- |
| Lenguaje | TypeScript (modo estricto) |
| UI | React 19 |
| Bundler | Vite |
| Estilos | Tailwind CSS 3 |
| HTTP Client | Axios |
| Testing | Vitest + React Testing Library |
| Linting | ESLint + Prettier |

### Levantar el Backend (antes de empezar)

El frontend espera un backend AlToque en `http://localhost:8080`. Está en el repositorio hermano `Backend_AlToque` y se levanta con Docker Compose:

1. **Clonar e ingresar al directorio del backend:**
   ```bash
   git clone https://github.com/GDSIAlToque/Backend_AlToque.git
   cd Backend_AlToque
   ```

2. **Configurar variables de entorno y setear `JWT_SECRET`** (obligatorio, mínimo 32 caracteres):
   ```bash
   cp .env.example .env
   openssl rand -base64 48   # generar un secreto seguro (base64 de 48 bytes)
   ```
   Pegá el resultado en el `.env`, en la línea `JWT_SECRET=`:
   ```bash
   JWT_SECRET=<el_secreto_generado>
   ```

3. **Levantar backend + PostgreSQL + Mailpit:**
   ```bash
   docker compose up --build -d
   ```

4. **Verificar que esté operativo:**
   ```bash
   curl -i http://localhost:8080/api/v1/health
   # HTTP 200 — {"status":"UP", ..., "components":{"database":{"status":"UP", ...}}}
   ```

Servicios que quedan corriendo:

| Servicio | Dirección |
| :--- | :--- |
| **Backend API** | http://localhost:8080 |
| Mailpit (UI de correos de verificación) | http://localhost:8025 |
| PostgreSQL | `localhost:5432` (uso interno del backend) |

> **Nota:** sin backend corriendo, el frontend sirve la UI pero todas las llamadas a la API fallan. Si ya levantaste el backend con su Docker Compose, podés saltear esta sección.

### Pasos para levantar el proyecto

1. **Clonar e ingresar al directorio del frontend:**
   ```bash
   git clone https://github.com/GDSIAlToque/Frontend_AlToque.git
   cd Frontend_AlToque
   ```

2. **Configurar variables de entorno:**
   ```bash
   cp .env.example .env
   ```
   Verificar que `VITE_API_BASE_URL` apunte a `http://localhost:8080`.

3. **Instalar dependencias:**
   ```bash
   npm install
   ```

4. **Levantar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abrir `http://localhost:4173/` en el navegador.

### Comandos disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta el servidor de desarrollo (Vite) en `http://localhost:4173/` |
| `npm run build` | Compila TypeScript y genera el bundle de producción en `dist/` |
| `npm run preview` | Previsualiza el build de producción en `http://localhost:4173/` |
| `npm run test` | Ejecuta la suite de tests con Vitest |
| `npm run test:watch` | Ejecuta los tests en modo watch |
| `npm run typecheck` | Verifica tipos TypeScript sin generar archivos (`tsc --noEmit`) |
| `npm run lint` | Ejecuta ESLint sobre el código fuente |

### Levantar con Docker (opcional)

```bash
docker compose up --build
```

El frontend quedará disponible en `http://localhost:4173/`.

> **Nota:** En Docker, Nginx proxyea las peticiones `/api/*` al backend (`altoque-backend:8080`) automáticamente. Asegurate de que el backend también esté levantado con Docker Compose en la misma red (`altoque-network`).
