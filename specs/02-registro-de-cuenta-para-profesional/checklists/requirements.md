# Specification Quality Checklist: Registro de Profesionales en Frontend

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-10-20
**Feature**: [spec.md](../spec.md)
**Contrato**: sincronizado con `altoque_backend` (`01-registro-de-cuenta-para-cliente` v1.1.0 y `02-registro-de-cuenta-para-profesional` v1.1.0).

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified
- [x] El contrato de DNI y Google está sincronizado; no quedan supuestos ni marcas de “dependencia de backend”
- [x] El DNI es obligatorio en cliente y profesional, con email y Google; el frontend lo limpia antes de enviar
- [x] La contraseña es obligatoria también en el registro con Google
- [x] El botón de Google no crea cuenta ni guarda sesión: solo obtiene el `id_token` y autocompleta nombre/email
- [x] Con Google, nombre y email son de solo lectura y la foto no se muestra
- [x] El alta con Google envía `id_token` + `dni` + `password` (+ oficios y declaración) y no envía nombre, email ni foto como datos de confianza
- [x] El `403 GOOGLE_INVALID_TOKEN` por token vencido conserva los datos y pide volver a tocar el botón
- [x] No existe una pantalla de “completar perfil”
- [x] Los cambios de cliente están documentados en `client-deltas.md` sin modificar `specs/01-registro-de-cuenta-para-cliente`

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification
- [x] Las tareas de DNI y Google están integradas al flujo normal, sin marcadores de dependencia
- [x] Los endpoints, payloads, respuestas, nullabilidad y códigos HTTP/error son los reales del backend
- [x] El flujo de Google cliente ya no crea cuenta ni guarda sesión al tocar el botón; guarda `access_token` recién con el `201`

## Notes

- Validación revalidada el 2026-10-20 contra los contratos reales `api.yaml` v1.1.0 y `registro-de-cuenta-para-profesional.openapi.yaml` v1.1.0.
- Se verificaron y sincronizaron: `POST /api/v1/register`, `POST /api/v1/register/google`, `POST /api/v1/register/professional`, `POST /api/v1/register/professional/google`, `GET /api/v1/trades`, `POST /api/v1/verify` y `POST /api/v1/resend-verification`; DTOs; `dni`; códigos `INVALID_DNI`, `DNI_ALREADY_REGISTERED`, `INVALID_DECLARATION`, `GOOGLE_INVALID_TOKEN` y `GOOGLE_NOT_CONFIGURED`; `fields` (`[]`, `null`, ausente); `profile_photo_url` nullable; `access_token` de Google; `verification_required` true/false; `accessToken` camelCase.
- DNI y Google forman parte del flujo normal; las tareas se integraron y terminan en T050.
- El DNI se valida como `^[0-9]{7,8}$` después de limpiar puntos, espacios, guiones y caracteres no numéricos. Se conserva como string para no perder ceros a la izquierda y no se trunca un valor de 9 dígitos.
- El `id_token` vencido no tiene un código propio: el backend responde `403 GOOGLE_INVALID_TOKEN`. El frontend conserva todos los datos, anula el token y pide renovarlo; no reenvía el token viejo ni crea cuenta/sesión.
- Las cuentas creadas con Google nacen verificadas y activas; el alta devuelve `access_token` y no envía correo. La verificación por correo aplica solo al alta con email.
- Se detectaron y documentaron discrepancias entre los contratos de cliente y profesional: `maxLength` de email (255 vs 254), forma del 409 de email (`resend_verification` vs `[]`), respuesta de alta con email, `accessToken` obligatorio en verify para ambos roles y nombre derivado del `id_token` no editable. El detalle está en `contracts/backend-contract.md`.
- Decisiones vigentes: `APP_VERIFICATION_BASE_URL=http://localhost:4173/verificar-cuenta` (sin alias `/verify`); tras un `409` el reenvío es opción secundaria y `ACCOUNT_ALREADY_VERIFIED` se informa como cuenta ya activa; el texto de `/verificar-cuenta` es neutro para ambos roles.
- Sin marcadores `[NEEDS CLARIFICATION]` pendientes.
- Planificación completada: `plan.md`, `research.md`, `data-model.md`, `contracts/` y `quickstart.md` sincronizados.
- Tareas generadas en `tasks.md` (50 tareas, T001–T050, integradas al flujo normal).
- Implementación completada en `src/` según los artefactos de la feature; la referencia visual es `docs/ui-reference/AlToque_flujo_completo_v2.html`.
- Cierre automatizado del 2026-10-20: `npm run test` (236 pruebas, 36 archivos), `npm run typecheck`, `npm run lint` y `npm run build` pasan sin errores.
- La validación manual de `quickstart.md` y el registro de SC-005 con 20 altas quedan pendientes de ejecución contra un backend local con credenciales de Google; no fue posible en este entorno porque `http://localhost:8080` no estaba disponible.
