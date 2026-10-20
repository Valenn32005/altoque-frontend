# Implementation Plan: Inicio de Sesión de Usuario

**Branch**: `004-login-de-cuenta` | **Date**: 2026-10-19 | **Spec**: [specs/004-login-de-cuenta/spec.md](spec.md)

**Input**: Feature specification from `/specs/004-login-de-cuenta/spec.md`

## Summary

Implementación de la funcionalidad de inicio de sesión de usuario para la plataforma AlToque, soportando tanto la autenticación tradicional (email y contraseña) como la federada (Google OAuth). 

El diseño se estructura bajo un estricto desacoplamiento por capas: componentes de interfaz (`LoginForm`, `GoogleLoginButton`, `LoginPage`), estado reactivo global con Context API (`AuthContext`, `useAuth`), validación previa en el cliente (< 100ms), capa de red desacoplada (`authService.ts` sobre `apiClient.ts`) con intercepción de tokens JWT en las cabeceras HTTP, persistencia segura en `localStorage` y manejo uniforme de errores de seguridad (mensajes genéricos contra enumeración de cuentas, gestión de cuentas no verificadas y advertencias de rate limiting).

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022 / Node.js 18+ o 20+ LTS

**Primary Dependencies**:
- React 19 (`react`, `react-dom`)
- Tailwind CSS 3.4 (`tailwindcss`, `postcss`, `autoprefixer`)
- Axios 1.20+ (`axios`) con instancia centralizada e interceptor Bearer JWT
- Google Identity Services SDK (GIS asíncrono para autenticación federada)

**Build Tool / Bundler**: Vite 8.x (`vite`, `@vitejs/plugin-react`)

**Package Manager**: npm (con `package-lock.json`)

**Testing**: Vitest (`vitest`), React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), jsdom

**Storage**: `localStorage` del navegador para almacenamiento de la entidad `UserSession` (`al_toque_session`)

**Target Platform**: Navegadores Web Modernos (Evergreen browsers: Chrome, Firefox, Safari, Edge)

**Project Type**: Single Page Application (SPA / Web Client)

**Performance Goals**:
- Retroalimentación de validación en el cliente < 100ms en tiempo real.
- Tiempo total de autenticación y redirección al Home < 2 segundos en condiciones estándar de red (SC-001).
- Tamaño añadido al bundle de producción < 25 KB.

**Constraints**:
- Estricta separación de capas (Constitución I): Componentes de UI jamás realizan llamadas directas de red (`axios` o `fetch`), delegando en `authService.ts`.
- Paridad estricta de DTOs con el backend (Constitución II): Interfaces inmutables en `src/types/auth.ts` sin uso de `any`.
- Validación exhaustiva en el cliente (Constitución III): Comprobación de obligatoriedad, longitud mínima y formato de email antes de emitir solicitudes HTTP.
- Configuración basada en entorno (Constitución IV): URLs base y credenciales públicas de Google parametrizadas vía variables `VITE_`.
- Protección contra enumeración: Mensaje uniforme "Correo electrónico o contraseña incorrectos" ante credenciales erróneas o usuarios inexistentes.

**Scale/Scope**: Módulo central de autenticación y sesión reutilizable para todas las pantallas privadas y operativas de AlToque.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principio Constitucional | Estado | Justificación / Evidencia Técnica |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | **PASSED** | Los componentes visuales (`LoginForm`, `GoogleLoginButton`, `LoginPage`, `Header`) no importan Axios ni realizan peticiones de red directas. Todo consumo de red está encapsulado en `src/services/authService.ts`, orquestado mediante el hook reactivo `src/hooks/useAuth.ts`. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASSED** | Se definen las interfaces TypeScript en `src/types/auth.ts` (`LoginRequest`, `LoginResponse`, `GoogleLoginRequest`, `AuthErrorResponse`) con coincidencia exacta con el contrato OpenAPI `auth-api.yaml` del backend. Ningún uso de `any`. |
| **III. Client-Side Form & State Validation** | **PASSED** | El formulario `LoginForm` ejecuta validaciones exhaustivas en el cliente en tiempo real (`onBlur`/`onChange`) y bloquea el submit si los campos son inválidos, brindando feedback instantáneo (< 100ms) y previniendo tráfico innecesario al backend. Se previene la concurrencia desactivando el botón durante `isSubmitting`. |
| **IV. Environment-Driven Configuration** | **PASSED** | La URL base de la API se lee de `VITE_API_BASE_URL` y el identificador de Google de `VITE_GOOGLE_CLIENT_ID`. Ambos constan en `env-contract.md` y `.env.example`. Ninguna URL o secreto está hardcodeado. |
| **V. Developer Experience & Local Readiness** | **PASSED** | Se entrega una guía de puesta en marcha y validación paso a paso en `quickstart.md` que permite a cualquier desarrollador verificar los 5 escenarios de aceptación de forma predecible con `npm run dev` y `npm test`. |

## Project Structure

### Documentation (this feature)

```text
specs/004-login-de-cuenta/
├── spec.md              # Especificación funcional de la feature
├── plan.md              # Este archivo (/speckit-plan)
├── research.md          # Fase 0: Decisiones arquitectónicas y justificaciones
├── data-model.md        # Fase 1: Entidades DTO, modelos de sesión y máquina de estados
├── quickstart.md        # Fase 1: Guía de ejecución, escenarios de prueba y validación
├── checklists/
│   └── requirements.md  # Checklist de calidad de requisitos
└── contracts/           # Fase 1: Contratos formales
    ├── auth-api.yaml    # Especificación OpenAPI 3.0 para endpoints de autenticación
    ├── ui-contracts.md  # Firmas de servicios, hooks e interfaces de componentes UI
    └── env-contract.md  # Contrato de variables de entorno (12-Factor App)
```

### Source Code (repository root)

```text
src/
├── types/
│   ├── health.ts                      # Tipos de diagnóstico de salud (existente)
│   └── auth.ts                        # DTOs de autenticación y tipos de sesión (LoginRequest, LoginResponse, etc.)
├── services/
│   ├── apiClient.ts                   # Cliente Axios centralizado con interceptor de token JWT
│   ├── apiClient.test.ts              # Pruebas del cliente HTTP
│   ├── health.ts                      # Servicio de salud (existente)
│   ├── health.test.ts                 # Pruebas de servicio de salud (existente)
│   ├── authService.ts                 # Servicio de autenticación y persistencia de sesión
│   └── authService.test.ts            # Pruebas unitarias con mocks para login y almacenamiento
├── context/
│   ├── AuthContext.tsx                # Contexto global y proveedor de estado de autenticación
│   └── AuthContext.test.tsx           # Pruebas de integración de AuthContext
├── hooks/
│   ├── useHealthCheck.ts              # Hook de diagnóstico (existente)
│   ├── useAuth.ts                     # Hook de acceso rápido a operaciones de sesión
│   └── useNavigation.ts               # Hook liviano de navegación SPA (History API)
├── utils/
│   ├── validation.ts                  # Funciones puras de validación de email y contraseña
│   └── validation.test.ts             # Pruebas unitarias de validación
├── components/
│   ├── ui/
│   │   ├── Button.tsx                 # Botón reutilizable con variantes y estados de carga (existente)
│   │   ├── StatusBadge.tsx            # Badge de estado (existente)
│   │   ├── HealthStatusCard.tsx       # Tarjeta de salud (existente)
│   │   ├── Input.tsx                  # Input reutilizable para formularios con soporte de errores
│   │   └── Alert.tsx                  # Banner visual reutilizable para notificaciones y alertas
│   ├── layout/
│   │   ├── Header.tsx                 # Header adaptativo que refleja el usuario autenticado y navegación
│   │   └── Footer.tsx                 # Pie de página (existente)
│   └── auth/
│       ├── LoginForm.tsx              # Formulario interactivo con validaciones, concurrencia y alertas
│       ├── LoginForm.test.tsx         # Pruebas de componentes y accesibilidad de LoginForm
│       └── GoogleLoginButton.tsx      # Botón de autenticación federada con Google Identity Services
├── pages/
│   ├── HomePage.tsx                   # Vista principal de bienvenida y estado del sistema
│   ├── LoginPage.tsx                  # Vista dedicada de autenticación
│   └── LoginPage.test.tsx             # Pruebas de renderizado y flujo de LoginPage
├── App.tsx                            # Orquestación de vistas (Home / Login) y AuthProvider
├── main.tsx                           # Punto de entrada de la aplicación
└── vite-env.d.ts                      # Declaraciones de tipos para variables de entorno de Vite
```

**Structure Decision**: 
Se adopta la estructura modular estándar del frontend de AlToque, extendiendo `src/components/auth/` para componentes específicos de inicio de sesión, `src/context/` para el estado global de autenticación, `src/services/authService.ts` para el consumo de la API REST e inyección de tokens en `src/services/apiClient.ts`, y `src/pages/LoginPage.tsx` para la pantalla de acceso.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

*Ninguna violación constitucional detectada. La arquitectura se adhiere 100% a los principios rectores de AlToque.*
