# Implementation Plan: Configuración de Disponibilidad para Trabajos Urgentes (US 21)

**Branch**: `21-aceptar-trabajos-urgentes` | **Date**: 2026-10-25 | **Spec**: [specs/21-aceptar-trabajos-urgentes/spec.md](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/specs/21-aceptar-trabajos-urgentes/spec.md)

**Input**: Feature specification from `specs/21-aceptar-trabajos-urgentes/spec.md`

## Summary

Implementar la pantalla y flujo de usuario para que el profesional configure su disponibilidad para recibir solicitudes urgentes en AlToque (US 21), garantizando fidelidad visual total con los mockups aprobados (`docs/ui-reference/US-21A.png` y `docs/ui-reference/US-21B.png`). La solución utiliza la arquitectura estándar desacoplada (Componente -> Hook -> Servicio) conectada a los endpoints ya existentes en el backend (`GET /api/v1/professionals/me/profile` y `PATCH /api/v1/professionals/me/profile`), con persistencia inmediata, rollback ante errores de red, banners informativos y feedback reactivo.

## Technical Context

**Language/Version**: TypeScript 5.6+ (modo estricto)  
**Primary Dependencies**: React 19, React Router v6, Tailwind CSS, Lucide React, Axios  
**Storage**: Backend REST API (`/api/v1/professionals/me/profile`) con persistencia en PostgreSQL; sesión en `localStorage` (JWT)  
**Testing**: Vitest + React Testing Library + jsdom  
**Target Platform**: Navegador web responsive (Desktop / Mobile)  
**Project Type**: Single Page Application (SPA) - Módulo Frontend  
**Performance Goals**: Conmutación y feedback de estado en <300ms en el cliente; respuesta de persistencia en <3s  
**Constraints**: Reversión visual automática (rollback) y prevención de doble clic (`disabled` durante la petición); adhesión irrestricta a la referencia visual ([US-21A.png](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/docs/ui-reference/US-21A.png) y [US-21B.png](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/docs/ui-reference/US-21B.png))  
**Scale/Scope**: 1 vista principal (`/mi-disponibilidad`), 1 custom hook (`useProfessionalAvailability`), tests asociados y navegación en `DashboardLayout`  

## Constitution Check

*GATE: Evaluado en pre-diseño y ratificado post-diseño.*

- [x] **Principle I: Component & Service Separation (NON-NEGOTIABLE)**  
  *Cumple*: La UI en `MiDisponibilidadPage` no realiza llamadas HTTP directas. Consume el custom hook `useProfessionalAvailability`, el cual delega en `professionalService` (`professionalServiceReal` y mocks).
- [x] **Principle II: Strict Type Safety & Backend DTO Parity (NON-NEGOTIABLE)**  
  *Cumple*: Se reutilizan y extienden las interfaces inmutables de `src/types/professional.ts` (`ProfessionalProfileOwnResponse`, `UpdateProfessionalProfileRequest`) en paridad exacta con el contrato del backend. Prohibido el uso de `any`.
- [x] **Principle III: Client-Side Form & State Validation (NON-NEGOTIABLE)**  
  *Cumple*: Validación de tipo booleano en el cliente, bloqueo de clics concurrentes mientras se ejecuta una mutación, y manejo explícito de fallos con rollback.
- [x] **Principle IV: Environment-Driven Configuration (12-Factor App)**  
  *Cumple*: Reutiliza `apiClient` configurado mediante variables de entorno (`VITE_API_URL`). Sin URLs hardcodeadas.
- [x] **Principle V: Developer Experience & Local Readiness**  
  *Cumple*: Ejecución directa mediante `npm run dev` y suite de tests con `npm run test`.
- [x] **Principle VI: Visual Fidelity & UI Reference Compliance (NON-NEGOTIABLE)**  
  *Cumple*: Maquetación idéntica a `docs/ui-reference/US-21A.png` y `docs/ui-reference/US-21B.png` (tipografía, espaciados, badges, switch, callouts azul y ámbar, banner verde de confirmación y tarjeta "Cómo funciona").

## Project Structure

### Documentation (this feature)

```text
specs/21-aceptar-trabajos-urgentes/
├── plan.md              # Este plan de implementación
├── research.md          # Decisiones arquitectónicas y de diseño (Fase 0)
├── data-model.md        # Entidades, DTOs y máquina de estados (Fase 1)
├── quickstart.md        # Guía de validación y escenarios de prueba (Fase 1)
├── contracts/
│   └── availability-api.yaml # Contrato OpenAPI para disponibilidad (Fase 1)
└── checklists/
    └── requirements.md  # Checklist de calidad de requerimientos
```

### Source Code (repository root)

```text
src/
├── components/
│   └── layout/
│       └── DashboardLayout.tsx      # Enlace a Mi Disponibilidad en navegación de profesional
├── hooks/
│   ├── useProfessionalAvailability.ts      # Custom hook para gestión de disponibilidad
│   └── useProfessionalAvailability.test.ts # Tests unitarios del hook
├── pages/
│   ├── MiDisponibilidadPage.tsx      # Pantalla principal US 21
│   └── MiDisponibilidadPage.test.tsx # Tests de integración de la pantalla
├── services/
│   ├── professionalService.ts       # Método updateMyProfile ya integrado
│   └── professionalService.mock.ts  # Soporte de mock para active en perfil profesional
├── types/
│   └── professional.ts              # DTOs existentes (ProfessionalProfileOwnResponse, etc.)
└── App.tsx                          # Registro de ruta protegida /mi-disponibilidad (rol PROFESSIONAL)
```

**Structure Decision**: Se mantiene la estructura modular del repositorio AlToque, ubicando la nueva pantalla en `src/pages/`, el hook en `src/hooks/` y configurando la ruta protegida en `src/App.tsx`.

## Complexity Tracking

*No hay violaciones constitucionales que requieran justificación.*
