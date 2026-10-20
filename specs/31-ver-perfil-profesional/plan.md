# Implementation Plan: Visualización del Perfil del Profesional (US 31)

**Branch**: `feature/us-31-ver-perfil-profesional` | **Date**: 2026-10-19 | **Spec**: [specs/31-ver-perfil-profesional/spec.md](spec.md)

**Input**: Feature specification from `/specs/31-ver-perfil-profesional/spec.md`

## Summary

Implementación en el frontend de AlToque del módulo de **Visualización del Perfil del Profesional (US 31)**. Esta funcionalidad permite a clientes y visitantes consultar la ficha pública completa de un profesional antes de contratarlo o solicitarle un presupuesto, consolidando en una vista responsiva su identidad, oficios y especialidades, credenciales declaradas (matrículas y declaraciones juradas), calificaciones con estrellas, listado de reseñas de otros usuarios y galería de trabajos previos (portfolio).

La solución se construye siguiendo estrictamente la **Constitución de AlToque**:
- **Desacoplamiento total** entre componentes visuales (`src/components/profile/`, `src/pages/ProfessionalProfilePage.tsx`), hook de ciclo de vida (`src/hooks/useProfessionalProfile.ts`) y servicio HTTP (`src/services/professionalService.ts`).
- **Paridad estricta de DTOs** con el backend (`ProfessionalProfileResponse` en `src/types/professional.ts`).
- **Validación del lado del cliente** de formato UUID antes de despachar peticiones.
- **Manejo robusto de estados**: skeleton loaders para carga, estados vacíos elegantes (sin reseñas o sin portfolio) y pantalla amigable de 404 / error de red con opción de reintento.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022 / Node.js 18+ o 20+ LTS

**Primary Dependencies**:
- React 19.x (`react`, `react-dom`)
- Tailwind CSS 3.x (`tailwindcss`, `postcss`, `autoprefixer`)
- Axios (`axios` versión 1.x) - cliente HTTP centralizado en `src/services/apiClient.ts`
- Lucide React (`lucide-react`) - iconografía para estrellas de calificación, indicadores de credenciales, oficios y navegación
- React Router DOM (`react-router-dom` v6/v7) - enrutamiento declarativo para la ruta `/profesionales/:id`

**Build Tool / Bundler**: Vite (`vite`, `@vitejs/plugin-react`)

**Package Manager**: npm (con `package-lock.json`)

**Testing**: Vitest (`vitest`), React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), jsdom

**Storage**: N/A para esta vista de consulta pública (sin persistencia en localStorage/cookies requerida)

**Target Platform**: Navegadores Web Modernos (Chrome, Firefox, Safari, Edge) tanto en escritorio como en dispositivos móviles (responsive desde 360px)

**Project Type**: Single Page Application (SPA / Web Client)

**Performance Goals**:
- Tiempo de carga percibido con skeleton loader < 1.5s en condiciones normales de red (SC-001).
- 0 Cumulative Layout Shift (CLS) perceptible gracias al esqueleto que replica la disposición de los bloques.
- Tamaño mínimo adicional de bundle.

**Constraints**:
- Respeto absoluto a los principios constitucionales (sin llamadas de red en componentes UI, cero uso de `any`, variables de entorno para API base).
- Omitir estrictamente la exposición de datos personales sensibles (DNI, teléfono, email, dirección exacta).
- Renderizado adaptativo y tolerante a ausencias de datos (profesional sin portfolio, profesional sin calificaciones).

**Scale/Scope**: Vista de consulta pública central para el flujo de conversión y contratación en la plataforma AlToque.

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | PASSED | Los componentes UI (`src/components/profile/*`, `src/pages/ProfessionalProfilePage.tsx`) no contienen llamadas directas a Axios ni fetch. Toda la interacción de red se encapsula en `src/services/professionalService.ts` a través de `apiClient.ts`, y se consume reactivamente mediante `useProfessionalProfile.ts`. |
| **II. Strict Type Safety & Backend DTO Parity** | PASSED | Se define `src/types/professional.ts` como espejo exacto del contrato OpenAPI 3.0 expuesto por el backend (`backend-profile-api.json`). Tipado estricto, inmutable (`readonly`) y con cero uso de `any`. |
| **III. Client-Side Form & State Validation** | PASSED | El hook `useProfessionalProfile` valida el formato del identificador UUID antes de enviar la solicitud al backend; si es inválido, activa inmediatamente el estado `INVALID_UUID` evitando peticiones infructuosas. |
| **IV. Environment-Driven Configuration** | PASSED | La URL base del backend se consume exclusivamente de `import.meta.env.VITE_API_BASE_URL` centralizado en `src/services/apiClient.ts`. |
| **V. Developer Experience & Local Readiness** | PASSED | Se documenta en `quickstart.md` la puesta en marcha, comandos de prueba unitaria (`npm test`) y escenarios de validación manual. |

---

## Project Structure

### Documentation (this feature)

```text
specs/31-ver-perfil-profesional/
├── spec.md                     # Feature specification (requisitos, historias de usuario y criterios de éxito)
├── plan.md                     # This file (/speckit-plan output)
├── research.md                 # Phase 0 output (decisiones de routing, íconos y arquitectura)
├── data-model.md               # Phase 1 output (interfaces TypeScript y modelos de estado)
├── quickstart.md               # Phase 1 output (guía de ejecución y validación local)
├── checklists/
│   └── requirements.md         # Checklist de calidad de especificación
└── contracts/                  # Phase 1 output
    ├── backend-profile-api.json # Especificación OpenAPI 3.0 del backend
    └── ui-contracts.md          # Firmas de servicios, hooks y props de componentes
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── layout/
│   │   ├── Header.tsx                         # Header común existente
│   │   └── Footer.tsx                         # Footer común existente
│   ├── profile/                               # Componentes específicos del perfil profesional
│   │   ├── ProfileHeader.tsx                  # Cabecera: avatar, nombre, badges de oficios y CTA
│   │   ├── SpecialtiesList.tsx                # Especialidades técnicas agrupadas por oficio
│   │   ├── CredentialsCard.tsx                # Credenciales declaradas (matrícula y declaración jurada)
│   │   ├── RatingSummaryCard.tsx              # Resumen numérico de estrellas y total de reseñas
│   │   ├── ReviewsList.tsx                    # Lista de opiniones y estado sin reseñas
│   │   ├── ReviewCard.tsx                     # Tarjeta individual de reseña
│   │   ├── PortfolioGallery.tsx               # Cuadrícula fotográfica de proyectos previos
│   │   ├── ProfileSkeleton.tsx                # Skeleton de carga reactivo
│   │   └── ProfileErrorView.tsx               # Vistas de error amigable (404 / 500 / reintento)
│   └── ui/
│       ├── Button.tsx                         # Botón base existente
│       └── StatusBadge.tsx                    # Badge base existente
├── hooks/
│   ├── useHealthCheck.ts                      # Hook existente
│   └── useProfessionalProfile.ts              # Hook para ciclo de vida de carga de perfil
├── pages/
│   ├── HomePage.tsx                           # Página existente
│   └── ProfessionalProfilePage.tsx            # Página contenedora de la vista de perfil (/profesionales/:id)
├── services/
│   ├── apiClient.ts                           # Instancia Axios existente
│   ├── health.ts                              # Servicio existente
│   └── professionalService.ts                 # Servicio para invocar GET /api/professionals/:id
└── types/
    ├── health.ts                              # Tipos existentes
    └── professional.ts                        # DTOs y modelos inmutables de perfil profesional
```

**Structure Decision**:
Se utiliza la arquitectura modular en capas de AlToque, encapsulando la lógica de presentación del perfil en `src/components/profile/`, la página de ruta en `src/pages/ProfessionalProfilePage.tsx`, el hook reactivo en `src/hooks/useProfessionalProfile.ts`, el servicio de red en `src/services/professionalService.ts` y las definiciones de tipos en `src/types/professional.ts`.

---

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

*No se registran violaciones ni desvíos a los principios constitucionales. Todos los requisitos y principios de diseño modular fueron cumplidos satisfactoriamente.*
