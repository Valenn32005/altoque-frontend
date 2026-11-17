# Implementation Plan: Verificación de Identidad del Profesional (US 34)

**Branch**: `feature/us-34-verificacion-identidad` | **Date**: 2026-11-16 | **Spec**: [specs/38-verificacion-identidad-profesional/spec.md](spec.md)

**Input**: Feature specification from `/specs/38-verificacion-identidad-profesional/spec.md`

## Summary

Habilitar en el frontend el trámite de verificación de identidad del Profesional: accesos desde el panel inicial, "Mi perfil" y la barra lateral; una sección dedicada en `/verificar-identidad` que muestra el estado real (No verificada / Pendiente de revisión / Verificada), los intentos disponibles y el desafío de gesto vigente; captura de tres imágenes obligatorias (frente del DNI, dorso del DNI y selfie con el gesto) con validación local de formato y tamaño, previsualización privada y envío único; y la distinción pública "Identidad verificada" en el perfil cuando el backend confirma el estado.

La implementación reutiliza la arquitectura `página → hook → servicio → apiClient`, el patrón de servicio conmutable por `VITE_ENABLE_MOCK_API`, el manejo de errores tipados de portfolio y los tokens visuales `brand-*` del panel. El contrato del backend de la US 34 es la fuente de verdad para estados, límites, códigos de error y forma de las respuestas. La UI administrativa de revisión queda fuera de alcance.

## Technical Context

**Language/Version**: TypeScript 5 (modo estricto), React 19, JSX/TSX

**Primary Dependencies**: React Router 7, Axios 1.x, Tailwind CSS 3, lucide-react; Vitest 5 + jsdom + React Testing Library para pruebas

**Storage**: N/A en el cliente. Las imágenes viven en memoria como `File` y Object URLs de previsualización, revocadas al reemplazar, quitar, enviar o desmontar. No se usa `localStorage`, `sessionStorage`, IndexedDB ni caché persistente. El estado de verificación se consulta al backend en cada entrada.

**Testing**: Vitest + React Testing Library, tests colocados (`Foo.tsx` → `Foo.test.tsx`), `MemoryRouter` y mocks de servicio; comandos `npm run test`, `npm run lint`, `npm run typecheck`

**Target Platform**: SPA en navegadores modernos de escritorio y móvil, servida por Vite en desarrollo (`http://localhost:4173/`) y por Nginx en Docker/Render

**Project Type**: Web application (frontend SPA que consume la API de `altoque_backend`)

**Performance Goals**: Confirmación visual del resultado en menos de 10 s desde la respuesta del backend (SC-004); validaciones locales de formato/tamaño inmediatas, sin ida y vuelta; contador de desafío actualizado cada segundo sin re-render del formulario completo

**Constraints**: 5 MB máximo por imagen, JPG/JPEG/PNG, exactamente 3 imágenes por intento, 3 intentos para errores de captura, desafío de un solo uso con TTL de 10 minutos, timeout HTTP de 120 s (default de `apiClient`, no reducir), sin persistencia de imágenes, sin llamadas HTTP desde componentes

**Scale/Scope**: 1 página nueva, 1 hook, 1 servicio real + 1 mock, 1 archivo de tipos, componentes de captura/gesto/badge, 3 puntos de entrada y ajustes de tipos y perfil público/propio; alcance acotado a la US 34

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumplimiento | Evidencia |
|---|---|---|
| **I. Component & Service Separation (NON-NEGOTIABLE)** | ✅ Pasa | `IdentityVerificationPage` → `useIdentityVerification` → `identityVerificationService` → `apiClient`. Ningún componente usa `axios`/`fetch`; las URLs viven en el servicio. |
| **II. Strict Type Safety & Backend DTO Parity (NON-NEGOTIABLE)** | ✅ Pasa | Tipos inmutables en `src/types/identityVerification.ts` con paridad 1:1 con `IdentityVerificationStatusResponse`, `VerificationAttemptResponse` y `ErrorResponse`. Sin `any`; respuestas validadas con type guards y `unknown`. `ProfessionalProfile` incorpora `identityVerified?: boolean \| null` tal como lo expone el backend. |
| **III. Client-Side Form & State Validation (NON-NEGOTIABLE)** | ✅ Pasa | Validación previa al envío de obligatoriedad, archivo no vacío, extensión/MIME JPG/JPEG/PNG y tamaño ≤ 5 MB por imagen, con mensaje por imagen. La nitidez/legibilidad/facial/gesto los valida el backend y la UI muestra sus motivos; no se simula detección local poco confiable. |
| **IV. Environment-Driven Configuration (12-Factor App)** | ✅ Pasa | Se usa `VITE_API_BASE_URL` a través de `apiClient` y el switch existente `VITE_ENABLE_MOCK_API`; no se agregan URLs absolutas ni secretos. No se requieren variables nuevas. |
| **V. Developer Experience & Local Readiness** | ✅ Pasa | El flujo corre con `npm run dev` y el backend local; `quickstart.md` documenta prerrequisitos, mock y escenarios. El mock permite validar sin backend. |
| **VI. Visual Fidelity & UI Reference Compliance (NON-NEGOTIABLE)** | ✅ Pasa | La página reutiliza `DashboardLayout`, `PageContainer`, `Button` y los tokens `brand-*`; se alinea con `docs/ui-reference/dashboard-layout.html` y `AlToque_flujo_completo_v2.html` (Poppins/Figtree, contenedores, espaciados y estados existentes). No se introducen patrones visuales ajenos. |

**Resultado del gate**: sin violaciones. `Complexity Tracking` queda vacío.

## Backend Dependency

El backend de la US 34 ya está implementado y es la fuente de verdad. Endpoints consumidos (detalle en [`contracts/identity-verification-ui.md`](./contracts/identity-verification-ui.md) y en `../altoque_backend/specs/34-verificacion-identidad-profesional/contracts/identity-verification-api.md`):

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/api/v1/professionals/me/identity-verification` | Estado, intentos y desafío vigente |
| `POST` | `/api/v1/professionals/me/identity-verification/challenge` | Generar o refrescar gesto |
| `POST` | `/api/v1/professionals/me/identity-verification/attempts` | Enviar las tres imágenes + `gestureCode` (multipart) |

Condiciones del contrato que condicionan la UI:

- El desafío se limpia tras **cualquier** intento procesado; hay que pedir uno nuevo antes del siguiente envío.
- Una inconsistencia de identidad deriva a `PENDIENTE_DE_REVISION` sin consumir los intentos restantes.
- El tercer fallo de captura deriva a `PENDIENTE_DE_REVISION`.
- `PROVIDER_UNAVAILABLE` (503) y los errores de red no consumen intento.
- `identityVerified` ya viene en `ProfessionalProfileResponse` (perfil público y propio); no se requiere endpoint adicional para el badge.
- La etiqueta y el emoji del gesto los provee el backend; el frontend no hardcodea el catálogo.

## Project Structure

### Documentation (this feature)

```text
specs/38-verificacion-identidad-profesional/
├── plan.md              # Este archivo
├── spec.md              # Especificación aprobada
├── research.md          # Fase 0: decisiones D1–D14
├── data-model.md        # Fase 1: tipos, máquina de estados, privacidad
├── quickstart.md        # Fase 1: guía de validación
├── contracts/
│   └── identity-verification-ui.md   # Contrato de servicio y UI
├── checklists/
│   └── requirements.md  # Checklist de calidad de la spec
└── tasks.md             # Fase 2 (/speckit.tasks — no creado aquí)
```

### Source Code (repository root)

```text
src/
├── types/
│   ├── identityVerification.ts          # NUEVO: estados, intentos, errores, validación
│   └── professional.ts                  # EDITAR: identityVerified en perfiles
├── services/
│   ├── identityVerificationService.ts       # NUEVO: implementación real + selector de mock
│   ├── identityVerificationService.mock.ts  # NUEVO: mock stateful con configure/reset
│   ├── apiClient.ts                     # REUTILIZAR: auth, timeout 120 s, manejo global
│   └── professionalService.ts(.mock.ts) # REUTILIZAR: DTO de perfil con identityVerified
├── hooks/
│   └── useIdentityVerification.ts       # NUEVO: carga, desafío, envío, expiración, reintentos
├── pages/
│   ├── IdentityVerificationPage.tsx     # NUEVO: composición de estados de la sección
│   ├── MyProfilePage.tsx                # EDITAR: tarjeta resumen / estado
│   └── ProfessionalProfilePage.tsx      # EDITAR: pasar identityVerified al header
├── components/
│   ├── identity/
│   │   ├── GestureChallengeCard.tsx     # NUEVO: emoji, etiqueta, vigencia
│   │   ├── IdentityImageUploader.tsx    # NUEVO: adjuntar/capturar, preview, errores por imagen
│   │   ├── IdentityPrivacyNotice.tsx    # NUEVO: aviso de privacidad
│   │   ├── IdentityVerificationStatusCard.tsx  # NUEVO: estados no verificada/pendiente/verificada
│   │   └── IdentityVerificationResult.tsx      # NUEVO: resultado del intento
│   ├── profile/
│   │   ├── IdentityVerifiedBadge.tsx    # NUEVO: distinción pública
│   │   ├── IdentityVerificationSummaryCard.tsx # NUEVO: acceso desde "Mi perfil"
│   │   ├── ProfileHeader.tsx            # EDITAR: badge público
│   │   └── ProfessionalProfileCard.tsx  # EDITAR: badge propio
│   ├── dashboard/
│   │   └── DashboardQuickActions.tsx    # EDITAR: acceso rápido del Profesional
│   └── layout/
│       └── FloatingSidebar.tsx          # EDITAR: ítem en menú de perfil
├── constants/
│   └── routes.ts                        # EDITAR: IDENTITY_VERIFICATION_PATH
├── utils/
│   └── identityImageValidation.ts       # NUEVO: formato, tamaño y mensajes por imagen
├── App.tsx                              # EDITAR: ruta protegida y layout de dashboard
└── test/
    └── setup.ts                         # REUTILIZAR: stubs de Object URL
```

**Structure Decision**: proyecto único de frontend, estructura existente por capas (`pages`, `components`, `hooks`, `services`, `types`, `utils`). Los tests son colocados junto a cada archivo. No se crean directorios de nivel superior ni se cambia el enrutador.

### Orden de implementación sugerido

1. `types/identityVerification.ts` + `utils/identityImageValidation.ts` (contrato y validaciones).
2. `services/identityVerificationService.ts` + mock + tests.
3. `hooks/useIdentityVerification.ts` + tests (máquina de estados, expiración, reintentos).
4. Componentes de identidad (`GestureChallengeCard`, `IdentityImageUploader`, aviso, estados, resultado) + tests.
5. `IdentityVerificationPage` + ruta y layout en `App.tsx` + tests.
6. Puntos de entrada (`DashboardQuickActions`, `FloatingSidebar`, `MyProfilePage`).
7. Badge público/propio (`IdentityVerifiedBadge`, `ProfileHeader`, `ProfessionalProfileCard`, tipos y mocks de perfil) + actualización de tests existentes.
8. `lint` → `typecheck` → `test`.

## Complexity Tracking

> Sin violaciones a la constitución; no se requiere justificación adicional.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |
