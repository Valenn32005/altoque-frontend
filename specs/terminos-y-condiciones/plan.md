# Implementation Plan: Implementación de Términos y Condiciones y Validación en Registros

**Branch**: `feature/terminos-y-condiciones` | **Date**: 2026-10-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/terminos-y-condiciones/spec.md`

## Summary

Incorporar la documentación legal institucional mediante la creación de la página pública `/terminos-y-condiciones`, la inclusión de hipervínculos de acceso permanente en los pies de página (tanto en la portada pública como en el panel privado `/dashboard`), y la implementación obligatoria de una casilla de verificación con enlace que abre en nueva pestaña (`target="_blank"`) en los formularios de registro de Clientes y Profesionales, bloqueando el botón de envío hasta su aceptación explícita.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto)

**Primary Dependencies**: React 19, React Router v6, Tailwind CSS, Lucide React

**Storage**: N/A (contenido legal estático y estado reactivo en memoria en formularios)

**Testing**: Vitest + React Testing Library

**Target Platform**: Navegadores Web modernos (Desktop y Mobile responsivo)

**Project Type**: Single Page Application (Web Frontend)

**Performance Goals**:
- Carga y renderizado inmediato de la página `/terminos-y-condiciones` en < 1s
- Habilitación reactiva instantánea del botón de envío (< 50ms) al alternar el checkbox de aceptación

**Constraints**:
- Cumplimiento estricto del Principio VI de la Constitución: tipografía `Poppins` para títulos y `Figtree` para párrafos, paleta de colores institucional (`--brand-blue`, `--ink`, `--muted`, `--line`, etc.)
- Validación obligatoria en el cliente antes de habilitar el envío (Principio III)
- Preservación íntegra de los datos del formulario al abrir los términos en pestaña nueva mediante `target="_blank"` y `rel="noopener noreferrer"`

**Scale/Scope**:
- 1 nueva página: `src/pages/TermsAndConditionsPage.tsx`
- 1 nuevo componente reutilizable: `src/components/auth/TermsCheckbox.tsx`
- Modificaciones en 2 flujos de registro: `ClientRegisterForm.tsx` y `ProfessionalDeclarationStep.tsx` (con su flujo padre `ProfessionalRegistrationFlow.tsx`)
- Modificaciones en 2 componentes de layout: `Footer.tsx` y `DashboardLayout.tsx`
- Actualización de constantes de rutas en `routes.ts` y enrutador `App.tsx`
- Suites de pruebas para componentes y flujos modificados

---

## Constitution Check

*GATE: Evaluado antes de Fase 0 y re-evaluado tras Fase 1 design.*

| Principio Constitucional | Estado | Justificación |
|---|:---:|---|
| **I. Component & Service Separation** | **PASS** | La vista de Términos y Condiciones y la casilla de aceptación son componentes puramente visuales y de estado de interfaz. No introducen llamadas `fetch` o `axios` en componentes; las llamadas existentes de registro permanecen en `authService.ts`. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASS** | Todas las interfaces (`TermsCheckboxProps`, estados de formulario y props de componentes) se tipan estrictamente con TypeScript sin uso de `any`. |
| **III. Client-Side Form & State Validation** | **PASS** | El botón de registro se mantiene deshabilitado a nivel cliente mientras `termsAccepted` sea `false`, asegurando que no se despache ninguna petición al backend sin la aceptación explícita. |
| **IV. Environment-Driven Configuration** | **PASS** | La navegación a la vista de Términos y Condiciones utiliza rutas relativas configuradas mediante constantes del enrutador centralizado (`src/constants/routes.ts`). |
| **V. Developer Experience & Local Readiness** | **PASS** | Se provee la guía de verificación paso a paso en `quickstart.md` y suite de pruebas ejecutables mediante `npm run test`. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASS** | La nueva página y los componentes reutilizan la paleta de tokens oficial (`brand-blue`, `brand-ink`, `brand-muted`, `brand-line`), las fuentes institucionales `Poppins` y `Figtree`, y el estilo de checkboxes y botones definido en la aplicación. |

---

## Project Structure

### Documentation (this feature)

```text
specs/terminos-y-condiciones/
├── spec.md              # Especificación funcional de requisitos
├── plan.md              # Este plan de implementación
├── research.md          # Decisiones técnicas y de arquitectura
├── data-model.md        # Modelo de datos y diagrama de estados de consentimiento
├── quickstart.md        # Guía de verificación manual y automatizada
├── contracts/
│   └── ui-contracts.md  # Contratos de componentes, interfaces y rutas
└── checklists/
    └── requirements.md  # Validación de calidad del requerimiento
```

### Source Code (repository root)

```text
src/
├── constants/
│   └── routes.ts                               # Definición de TERMS_AND_CONDITIONS_PATH
├── components/
│   ├── auth/
│   │   ├── TermsCheckbox.tsx                   # Componente reutilizable de casilla y link target="_blank"
│   │   ├── TermsCheckbox.test.tsx              # Tests unitarios del componente
│   │   ├── ClientRegisterForm.tsx              # Integración de TermsCheckbox y bloqueo de botón
│   │   ├── ClientRegisterForm.test.tsx         # Tests del formulario de cliente con la casilla
│   │   └── professional/
│   │       ├── ProfessionalDeclarationStep.tsx # Integración de TermsCheckbox en paso de confirmación
│   │       ├── ProfessionalDeclarationStep.test.tsx
│   │       └── ProfessionalRegistrationFlow.tsx # Coordinación del estado termsAccepted
│   └── layout/
│       ├── Footer.tsx                          # Enlace a Términos y Condiciones
│       ├── Footer.test.tsx                     # Tests de visualización y link en Footer
│       └── DashboardLayout.tsx                 # Inclusión del Footer en el panel privado
├── pages/
│   ├── TermsAndConditionsPage.tsx              # Vista pública con el documento legal estructurado
│   ├── TermsAndConditionsPage.test.tsx         # Tests de renderizado del documento legal
│   ├── ClientRegisterPage.test.tsx             # Test de integración del botón bloqueado
│   └── ProfessionalRegisterPage.test.tsx       # Test de integración del botón bloqueado
└── App.tsx                                     # Registro de la ruta /terminos-y-condiciones
```

**Structure Decision**: Se mantiene la arquitectura modular de React bajo `src/`, encapsulando el nuevo componente reutilizable en `components/auth/`, la página en `pages/`, la persistencia de rutas en `constants/routes.ts` y las modificaciones de navegación en `components/layout/`.

---

## Complexity Tracking

*No hay violaciones constitucionales ni adición de librerías externas innecesarias. La solución utiliza las capacidades existentes de React, React Router y Tailwind CSS.*
