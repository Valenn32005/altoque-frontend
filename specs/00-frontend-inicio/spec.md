# Feature Specification: Inicialización del Proyecto Frontend AlToque

**Feature Branch**: `00-frontend-inicio`

**Created**: 2026-10-15

**Status**: Ready for Planning

**Input**: User description: "Inicialización del proyecto frontend de AlToque. Un desarrollador del equipo debe poder clonar el repositorio, levantar la aplicación localmente con un solo comando y verificar que está funcionando mediante una vista inicial que valide la conectividad con el backend (/api/v1/health). El proyecto debe quedar con la estructura base modular (components, services, types, hooks) lista para que las próximas historias de usuario agreguen funcionalidad, con React 18, TypeScript, Tailwind CSS, configuración por variables de entorno y un README con instrucciones claras para levantarlo. Fuera de alcance: lógica de negocio de usuarios, solicitudes, cotizaciones o flujos de autenticación."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Levantamiento local con un solo comando (Priority: P1)

Como desarrollador del equipo AlToque, quiero clonar el repositorio y ejecutar un único comando para levantar el servidor de desarrollo del frontend, de modo que pueda visualizar la aplicación en el navegador de inmediato sin fricciones de configuración ni dependencias globales no estandarizadas.

**Why this priority**: Es la base indispensable para el trabajo en equipo y el desarrollo iterativo. Permite a cualquier integrante comprobar rápidamente que el entorno está operativo.

**Independent Test**: Se clona el repositorio en un entorno limpio con Node.js (o Docker), se instalan dependencias y se ejecuta `npm run dev` (o `docker compose up --build`). Se verifica que el servidor de desarrollo inicie en el puerto configurado (ej. `http://localhost:5173`) sin errores de compilación ni advertencias bloqueantes.

**Acceptance Scenarios**:

1. **Given** el repositorio clonado y las dependencias instaladas, **When** el desarrollador ejecuta el comando de arranque local, **Then** el servidor de desarrollo Vite/React inicia en menos de 5 segundos y queda escuchando peticiones en el puerto asignado.
2. **Given** el servidor en ejecución, **When** el desarrollador abre la URL en su navegador web, **Then** se renderiza la página de bienvenida y diagnóstico con los estilos de Tailwind aplicados correctamente.

---

### User Story 2 - Verificación de conectividad con Backend vía Health Check (Priority: P1)

Como desarrollador o evaluador, quiero que la pantalla inicial del frontend consulte el endpoint de estado del backend (`/api/v1/health`) y muestre visualmente el estado del sistema (frontend operativo, backend UP/DOWN y base de datos UP/DOWN), para verificar de forma integral la comunicación cliente-servidor.

**Why this priority**: Valida de extremo a extremo que el cliente HTTP, la configuración de URLs base por variables de entorno y las interfaces de tipos (DTOs) funcionan en armonía con el backend.

**Independent Test**: Con el backend levantado en su puerto correspondiente y el frontend corriendo, se accede a la vista inicial. Se valida que se realice una petición `GET` a `/api/v1/health`, responda 200 OK y la interfaz muestre una tarjeta de estado con indicador verde ("Backend Conectado - PostgreSQL UP"). Si el backend está apagado, la interfaz muestra un indicador visual amigable en rojo informando el fallo de conexión sin romper la aplicación.

**Acceptance Scenarios**:

1. **Given** el backend de AlToque corriendo y saludable, **When** el usuario carga la aplicación frontend, **Then** se ejecuta la llamada asíncrona a través de `healthService`, se tipa la respuesta con `HealthResponse` y se muestra el estado "Sistema Operativo" con los detalles de salud del backend y base de datos.
2. **Given** el backend no está disponible o la URL de API es errónea, **When** el usuario carga la aplicación, **Then** el frontend captura el error de red a través de la capa de servicio y muestra un banner/alerta visual indicando "Backend No Disponible" sin producir errores no controlados en la consola.

---

### User Story 3 - Estructura base modular y configuración por variables de entorno (Priority: P2)

Como desarrollador de frontend, quiero disponer de una arquitectura de directorios estandarizada (`src/components/`, `src/services/`, `src/types/`, `src/hooks/`), tipado estricto en TypeScript y configuración centralizada mediante variables de entorno, para poder implementar las futuras pantallas de negocio (registro, solicitudes, cotizaciones) de forma consistente y ordenada.

**Why this priority**: Evita la deuda técnica inicial y asegura el cumplimiento estricto de la Constitución del frontend (separación de componentes y servicios, paridad de DTOs).

**Independent Test**: Se inspecciona el árbol de código fuente y se constata la presencia de carpetas para componentes, servicios, tipos e interfaces, la configuración de Tailwind en `tailwind.config.js`, `tsconfig.json` con modo estricto y un archivo `.env.example` con la variable `VITE_API_BASE_URL`.

**Acceptance Scenarios**:

1. **Given** el código fuente del proyecto, **When** se examina la estructura, **Then** ningún componente visual contiene llamadas directas a `axios` o `fetch`, sino que delega en funciones de `src/services/`.
2. **Given** el archivo `.env.example`, **When** un desarrollador define un valor alternativo para `VITE_API_BASE_URL` en su `.env`, **Then** el cliente HTTP apunta a dicha URL sin requerir modificaciones en el código fuente.

---

### User Story 4 - Guía de puesta en marcha en README (Priority: P2)

Como nuevo desarrollador que se suma al equipo de frontend, quiero consultar una guía clara en `README.md` que detalle prerrequisitos, instalación, comandos de desarrollo y variables de entorno, para poder comenzar a colaborar inmediatamente.

**Why this priority**: Asegura la reproducibilidad y agiliza el onboarding de los integrantes del equipo AlToque.

**Independent Test**: Un usuario sin conocimientos previos del repositorio sigue paso a paso las instrucciones del `README.md` y logra levantar la aplicación localmente sin consultar a otros compañeros.

**Acceptance Scenarios**:

1. **Given** las instrucciones del `README.md`, **When** un desarrollador sigue la sección de inicio rápido, **Then** logra instalar dependencias, configurar el archivo `.env` y ejecutar el entorno de desarrollo de forma exitosa.

---

## Technical Constraints & Boundaries

- **Enfoque inicial sin lógica de negocio**: No se incluyen modelos ni componentes de usuarios, clientes, profesionales, cotizaciones ni pagos.
- **TypeScript estricto**: No se admite uso de `any`.
- **Desacoplamiento UI / Red**: La UI consume hooks y servicios; nunca cliente HTTP directo en componentes.
- **Configuración desacoplada**: Puerto y URL base del backend gestionados por variables de entorno.
