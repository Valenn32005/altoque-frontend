<!--
Sync Impact Report:
- Version change: 1.2.0 → 1.2.1 (PATCH: corrección de referencia documental)
- Modified principles: VI. Visual Fidelity & UI Reference Compliance (solo se corrigió la ruta de la referencia base; las reglas visuales no cambiaron).
- Modified sections: None
- Added sections: None
- Removed sections: None
- Follow-up TODOs: None
-->

# AlToque Frontend Constitution

## Core Principles

### I. Component & Service Separation (NON-NEGOTIABLE)
El frontend debe mantener un desacoplamiento estricto entre la capa visual y la capa de comunicación de red:
`Component (UI) -> Service (API Client) -> Backend API`
- Los **Componentes** (`src/components/`, `src/pages/`) son responsables exclusivos de la presentación visual, estado de interfaz y captura de eventos. Prohibido realizar llamadas `fetch` o `axios` directas dentro de componentes de UI.
- Los **Servicios** (`src/services/`) encapsulan todas las peticiones HTTP, manejo de endpoints, serialización y parametrización de cabeceras/tokens.
- Los **Hooks personalizados** (`src/hooks/`) orquestan el ciclo de vida y estado asíncrono entre servicios y componentes.

### II. Strict Type Safety & Backend DTO Parity (NON-NEGOTIABLE)
- Todas las estructuras de datos intercambiadas con la API deben tener interfaces TypeScript explícitas e inmutables definidas en `src/types/`.
- Dichas interfaces deben coincidir exactamente con los esquemas de Request y Response DTOs expuestos por el backend de AlToque.
- Se prohíbe el uso de `any` para modelos de datos y respuestas de red; cualquier caso excepcional de tipado dinámico debe utilizar `unknown` con type guards o validación en runtime.

### III. Client-Side Form & State Validation (NON-NEGOTIABLE)
- Todo formulario o captura de datos de usuario debe validarse exhaustivamente en el cliente antes de despachar una solicitud HTTP al backend.
- Esto garantiza feedback inmediato al usuario (UX ágil), previene peticiones inválidas innecesarias al servidor y asegura coherencia con las reglas de validación del backend.

### IV. Environment-Driven Configuration (12-Factor App)
- Toda la configuración dependiente del entorno (URL base de la API backend, puertos, variables públicas) debe parametrizarse mediante variables de entorno (ej. prefijo `VITE_`).
- Se prohíbe hardcodear URLs absolutas en el código fuente.
- Se debe proveer un archivo `.env.example` con valores predeterminados para desarrollo local sin requerir configuración manual compleja.

### V. Developer Experience & Local Readiness
- El proyecto debe permitir a cualquier integrante del equipo clonar el repositorio y ejecutar la aplicación localmente mediante un único comando estandarizado (usando Docker / Docker Compose o script `npm run dev`).
- La documentación del repositorio (`README.md`) debe mantenerse actualizada y contener instrucciones claras de instalación, ejecución y verificación.

### VI. Visual Fidelity & UI Reference Compliance (NON-NEGOTIABLE)
Toda pantalla, vista y componente del frontend DEBE seguir estrictamente el formato visual, maquetación y diseño definidos en las referencias base del proyecto:
- **Referencia de flujo completo:** `docs/ui-reference/AlToque_flujo_completo_v2.html`.
- **Referencia del dashboard:** `docs/ui-reference/dashboard-layout.html`.
- **Layout y Espaciados:** Respetar los contenedores, paddings, margins, grid y márgenes responsivos definidos en las referencias.
- **Paleta de Colores y Tokens:** Utilizar exclusivamente los tokens de color (`--blue`, `--cyan`, `--ice`, `--ink`, `--muted`, `--line`, variables de identidad de Cliente y Profesional) y sus equivalentes en Tailwind / CSS variables.
- **Tipografía:** Utilizar exclusivamente las fuentes y pesos especificados (`Poppins` para encabezados y `Figtree` para cuerpo y elementos de interfaz).
- **Componentes y Estados:** Reutilizar la estructura HTML semántica, estilos de botones, campos de entrada, tarjetas y estados (hover, active, disabled, focus) de las referencias base.
- **Prohibición de Estilos Desalineados:** Queda terminantemente prohibido introducir estilos ad-hoc o patrones visuales arbitrarios que se aparten del sistema de diseño establecido en dichas referencias.

## Technical Stack & Standards

- **Lenguaje:** TypeScript (modo estricto)
- **Librería UI:** React 19
- **Estilos:** Tailwind CSS / CSS modular
- **Bundler / Build Tool:** Vite (propuesta a confirmar)
- **Cliente HTTP:** Axios / Fetch nativo (propuesta a confirmar: Axios)
- **Linter & Formatter:** ESLint + Prettier
- **Testing:** Vitest / React Testing Library (propuesta a confirmar)

## Governance

- Esta constitución rige todas las decisiones de diseño, especificaciones, planes y código del frontend de AlToque.
- Cualquier excepción a estos principios debe justificarse explícitamente en la sección de Complexity Tracking del plan de implementación.

**Version**: 1.2.1 | **Ratified**: 2026-10-15 | **Last Amended**: 2026-11-13
