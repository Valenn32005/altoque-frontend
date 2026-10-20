# Implementation Plan: Registro de Clientes en Frontend

**Branch**: `feature/registro-de-cuenta-para-cliente` | **Date**: 2026-10-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/01-registro-de-cuenta-para-cliente/spec.md`

## Summary

Implementar la pantalla y flujo de registro de clientes en [altoque_frontend](file:///home/martin/facultad/altoque/altoque_frontend) integrando con la API del backend ya implementada en la rama `dev` de `altoque_backend` (`POST /register`, `POST /register/google`, `POST /verify`, `POST /resend-verification`).

La interfaz se construirá con apego estricto a la plantilla visual obligatoria de `docs/ui-reference/base.html` (Principio VI de la Constitución), replicando la estructura de grilla responsiva `.reg-lay`, el panel informativo de cliente `.reg-info` con badge y lista de ventajas, la tarjeta centrada `.card` con el ícono asomado `.peek svg`, el botón de Google Sign-In, los inputs con etiquetas `.fl` / `.f`, y validación dinámica de contraseñas con checks en tiempo real.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto)

**Primary Dependencies**: React 18, React Router v6, Axios, Tailwind CSS

**Storage**: `localStorage` para almacenamiento del token de sesión (`authToken`) gestionado por `src/services/apiClient.ts`

**Testing**: Vitest + React Testing Library

**Target Platform**: Navegadores Web modernos (Desktop y Mobile responsivo)

**Project Type**: Single Page Application (Web Frontend)

**Performance Goals**:
- Validación de formulario en cliente en menos de 50ms por tecla presionada
- Despacho y retroalimentación de estados de carga en menos de 100ms
- Cumplimiento de tiempos de respuesta de backend según criterios de spec

**Constraints**:
- Cumplimiento estricto del Principio VI: No introducir estilos arbitrarios; reutilizar las clases CSS, tokens de color (`--cred: #178052`, `--card`, `--line`, etc.), tipografía (`Poppins`, `Figtree`) y layout definidos en `docs/ui-reference/base.html`
- Validar siempre en cliente antes de enviar cualquier petición HTTP al servidor (Principio III)
- Paridad total entre las interfaces TypeScript en `src/types/auth.ts` y los DTOs de `altoque_backend` (Principio II)

**Scale/Scope**:
- 2 páginas: `/registro/cliente` y `/verificar-cuenta`
- 3 componentes modulares en `src/components/auth/`
- 1 servicio `src/services/authService.ts`
- 1 archivo de tipos `src/types/auth.ts`
- Actualización de navegación en `Header.tsx` y enrutador `App.tsx`

---

## Constitution Check

*GATE: Evaluado antes de Fase 0 y re-evaluado tras Fase 1 design.*

| Principio Constitucional | Estado | Justificación |
|---|:---:|---|
| **I. Component & Service Separation** | **PASS** | Toda llamada a red se encapsula en `src/services/authService.ts`. Los componentes de UI en `src/components/auth/` y `src/pages/` consumen el servicio sin realizar llamadas HTTP directas. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASS** | Se crearon los contratos en `contracts/auth-api.ts` y se reflejarán en `src/types/auth.ts` sin uso de `any`, mapeando idénticamente los Request y Response DTOs de `altoque_backend`. |
| **III. Client-Side Form & State Validation** | **PASS** | El formulario valida obligatoriedad, formato de correo y política estricta de contraseñas (8-20 caracteres, mayúscula, minúscula, caracteres permitidos `/ # $ %`) con indicadores interactivos antes del envío. |
| **IV. Environment-Driven Configuration** | **PASS** | La URL base de la API se lee desde `VITE_API_BASE_URL` y las credenciales de Google OAuth desde `VITE_GOOGLE_CLIENT_ID`, sin hardcodear URLs absolutas. |
| **V. Developer Experience & Local Readiness** | **PASS** | La solución se ejecuta con `npm run dev` y cuenta con suite de pruebas ejecutables mediante `npm run test`. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASS** | El layout `.reg-lay`, los estilos de inputs `.fl`, botones `.go`, `.gbtn`, tipografías `Poppins`/`Figtree` y colores institucionales de cliente provienen directamente de `docs/ui-reference/base.html`. |

---

## Project Structure

### Documentation (this feature)

```text
specs/01-registro-de-cuenta-para-cliente/
├── plan.md              # Este plan de implementación
├── research.md          # Decisiones de arquitectura y UI
├── data-model.md        # Entidades, validaciones y diagramas de estado
├── quickstart.md        # Guía de validación y pruebas manuales/E2E
├── contracts/
│   ├── auth-api.ts      # Contrato de DTOs y métodos de API
│   └── ui-contracts.md  # Contrato de componentes y tokens de diseño
└── checklists/
    └── requirements.md  # Checklist de calidad de requisitos
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── auth/
│   │   ├── ClientRegisterForm.tsx       # Formulario visual de registro de cliente
│   │   ├── PasswordRequirementList.tsx  # Indicador reactivo de requisitos de contraseña
│   │   └── VerificationNotice.tsx       # Aviso post-registro con botón de reenvío
│   └── layout/
│       └── Header.tsx                   # Incorporación de enlace "Crear cuenta"
├── pages/
│   ├── ClientRegisterPage.tsx           # Página /registro/cliente
│   ├── ClientRegisterPage.test.tsx      # Tests de integración de la página
│   ├── VerifyAccountPage.tsx            # Página /verificar-cuenta (?token=...)
│   └── VerifyAccountPage.test.tsx       # Tests de flujo de activación de cuenta
├── services/
│   ├── apiClient.ts                     # Cliente Axios con interceptor de token existente
│   ├── authService.ts                   # Métodos HTTP para registro y verificación
│   └── authService.test.ts              # Tests unitarios del servicio de auth
├── types/
│   └── auth.ts                          # DTOs y tipos de autenticación
└── App.tsx                              # Configuración de rutas /registro/cliente y /verificar-cuenta
```

**Structure Decision**: Estructura modular estándar de React SPA bajo `src/`, respetando la separación entre presentación (`components/`, `pages/`), lógica de red (`services/`) y tipado estricto (`types/`).

---

## Complexity Tracking

*No hay violaciones constitucionales ni sobrecarga de patrones innecesarios. Se reutilizan las librerías existentes en el proyecto (`react-router-dom`, `axios`, `vitest`).*
