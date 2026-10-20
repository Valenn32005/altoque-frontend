# Implementation Plan: Inicialización del Proyecto Frontend AlToque

**Branch**: `00-frontend-inicio` | **Date**: 2026-10-15 | **Spec**: [specs/00-frontend-inicio/spec.md](spec.md)

**Input**: Feature specification from `/specs/00-frontend-inicio/spec.md`

## Summary

Inicialización técnica y arquitectónica de la base del frontend de AlToque utilizando **React 18**, **TypeScript** (modo estricto) y **Tailwind CSS**, empaquetado con **Vite** (propuesta a confirmar) y consumo de API mediante **Axios** (propuesta a confirmar).

Se implementa la estructura modular desacoplada requerida por la Constitución (`components`, `services`, `types`, `hooks`), soporte para configuración externa con variables de entorno (`.env.example`), tipado estricto alineado a los contratos del backend y una vista inicial de diagnóstico y bienvenida que consume activamente el endpoint `/api/v1/health` de AlToque para validar la conectividad de extremo a extremo.

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022 / Node.js 18+ o 20+ LTS

**Primary Dependencies**:
- React 18.x (`react`, `react-dom`)
- Tailwind CSS 3.x (`tailwindcss`, `postcss`, `autoprefixer`)
- Axios (`axios`) → **[CONFIRMADO POR EL EQUIPO]**
- Lucide React (`lucide-react`, para iconografía de estado e interfaz)

**Build Tool / Bundler**: Vite 5.x (`vite`, `@vitejs/plugin-react`) → **[CONFIRMADO POR EL EQUIPO]**

**Package Manager**: npm (con `package-lock.json`) → **[CONFIRMADO POR EL EQUIPO]**

**Testing**: Vitest, React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), jsdom → **[CONFIRMADO POR EL EQUIPO]**

**Storage**: LocalStorage / SessionStorage del navegador (N/A en esta historia de inicialización; reservado para sesión de usuario en historias posteriores)

**Target Platform**: Navegadores Web Modernos (Evergreen browsers: Chrome, Firefox, Safari, Edge)

**Project Type**: Single Page Application (SPA / Web Client)

**Performance Goals**:
- Tiempo de arranque en desarrollo con Vite < 1 segundo (`npm run dev`).
- Tiempo de carga inicial (First Contentful Paint - FCP) < 1.5s en red estándar.
- Tamaño total del bundle inicial comprimido (gzip) < 150 KB.

**Constraints**:
- Comando único de arranque local: `npm run dev` (o `docker compose up --build`).
- Estricto desacoplamiento en capas: Componentes UI nunca ejecutan llamadas de red directas; delegan en `src/services/` (Constitución I).
- Paridad estricta con los DTOs del backend: interfaces en `src/types/` sin uso de `any` (Constitución II).
- Configuración parametrizada por variables de entorno con prefijo `VITE_` y archivo `.env.example` (Constitución IV).
- Cero lógica de negocio (usuarios, perfiles, cotizaciones, solicitudes) en esta primera entrega.

**Scale/Scope**: Inicialización estructural modular y diagnóstica base para soportar el desarrollo concurrente de todas las vistas del MVP de AlToque.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | PASSED | Los componentes visuales (`src/components/`, `src/pages/`) no importan Axios ni realizan llamadas HTTP; la comunicación con `/api/v1/health` se encapsula en `src/services/health.ts` consumiendo la instancia centralizada `src/services/apiClient.ts`. |
| **II. Strict Type Safety & Backend DTO Parity** | PASSED | Se define la interfaz `HealthResponse` y `ComponentHealth` en `src/types/health.ts` que replica con precisión el esquema de `HealthResponseDTO` del backend (definido en `health-api.yaml`). Cero uso de `any`. |
| **III. Client-Side Form & State Validation** | PASSED | En esta historia inicial se modela el estado reactivo `HealthCheckUIState` para validar estados asíncronos y respuestas de red en el cliente antes de renderizar. Los futuros formularios contarán con validación tipada antes del dispatch. |
| **IV. Environment-Driven Configuration** | PASSED | La URL base del backend se parametriza en `VITE_API_BASE_URL` en `.env.example`. El cliente HTTP `apiClient.ts` consume `import.meta.env.VITE_API_BASE_URL` sin ninguna URL hardcodeada. |
| **V. Developer Experience & Local Readiness** | PASSED | El proyecto provee un comando único y predecible `npm run dev` (y Dockerfile/compose opcional), documentación clara en `README.md` y guía de pruebas en `quickstart.md`. |

## Project Structure

### Documentation (this feature)

```text
specs/00-frontend-inicio/
├── spec.md              # Feature specification
├── plan.md              # This file (/speckit-plan output)
├── research.md          # Phase 0 output (Technical decisions & alternatives to confirm)
├── data-model.md        # Phase 1 output (DTO interfaces and UI state models)
├── quickstart.md        # Phase 1 output (Local run & validation guide)
└── contracts/           # Phase 1 output
    ├── backend-health-api.yaml # OpenAPI spec for backend health check
    ├── env-contract.md         # Environment variables specification
    └── ui-contracts.md         # Service signatures and UI component props
```

### Source Code (repository root)

```text
.
├── .env.example                               # Plantilla de variables de entorno (VITE_API_BASE_URL, etc.)
├── .gitignore                                 # Reglas de exclusión git (node_modules, dist, .env)
├── README.md                                  # Guía paso a paso para desarrolladores
├── index.html                                 # Punto de entrada HTML de Vite
├── package.json                               # Dependencias del proyecto y scripts npm
├── package-lock.json                          # Lockfile determinístico de dependencias
├── tsconfig.json                              # Configuración estricta del compilador TypeScript
├── tsconfig.node.json                         # Configuración TypeScript para entorno de build (Vite/PostCSS)
├── vite.config.ts                             # Configuración del bundler Vite y plugins React
├── tailwind.config.js                         # Configuración del sistema de diseño Tailwind CSS
├── postcss.config.js                          # Configuración de PostCSS y Autoprefixer
└── src/
    ├── main.tsx                               # Punto de entrada de la aplicación React
    ├── App.tsx                                # Componente raíz y layout base
    ├── index.css                              # Importación de directivas @tailwind y estilos base
    ├── assets/                                # Recursos estáticos, logos e íconos SVG
    ├── components/                            # Componentes de presentación visual
    │   ├── layout/                            # Navbar, Footer, Contenedor principal
    │   │   ├── Header.tsx
    │   │   └── Footer.tsx
    │   └── ui/                                # Componentes atómicos reutilizables
    │       ├── Button.tsx
    │       ├── StatusBadge.tsx
    │       └── HealthStatusCard.tsx
    ├── hooks/                                 # Custom hooks para lógica reactiva
    │   └── useHealthCheck.ts                  # Hook para ciclo de vida de diagnóstico del backend
    ├── pages/                                 # Pantallas principales
    │   └── HomePage.tsx                       # Vista de bienvenida con sección de diagnóstico
    ├── services/                              # Capa de red y consumo de APIs externas
    │   ├── apiClient.ts                       # Instancia Axios con baseURL e interceptores base
    │   └── health.ts                          # Servicio para invocar /api/v1/health
    └── types/                                 # Interfaces TypeScript espejo de los DTOs del backend
        └── health.ts                          # HealthResponse, ComponentHealth, SystemStatus
```

**Structure Decision**:
Se adopta la estructura SPA modular moderna basada en React + TypeScript + Vite. Toda la lógica de presentación se organiza en `src/components` y `src/pages`, mientras que la infraestructura de comunicación de red se aísla de forma estricta en `src/services`, y los modelos de datos en `src/types`, cumpliendo con la Constitución del proyecto.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

*No se registran violaciones a los principios constitucionales. Todos los lineamientos de arquitectura, tipado y configuración fueron satisfechos.*
