# Data Model: Términos y Condiciones y Validación en Registros

**Feature**: [spec.md](./spec.md) | **Date**: 2026-10-26

## Entidades y Modelos de Datos

### 1. Modelo de Contenido Legal (`TermsSection`)

Representa la estructura informativa estática de la vista de Términos y Condiciones.

| Campo | Tipo | Requerido | Descripción |
|---|---|:---:|---|
| `id` | `string` | Sí | Identificador semántico de la sección (ej. `'normas-de-uso'`, `'responsabilidades'`). |
| `title` | `string` | Sí | Título visible del apartado legal. |
| `content` | `string[]` | Sí | Conjunto de párrafos y directivas legales que componen la cláusula. |

#### Secciones Predefinidas:
1. **Normas Generales de Uso de la Plataforma**: Reglas de convivencia, elegibilidad de los usuarios y veracidad de la información de cuenta.
2. **Relación entre Clientes y Profesionales**: Delimitación del rol de AlToque como facilitador de encuentro digital; los acuerdos comerciales y la prestación de los oficios son independientes.
3. **Responsabilidades sobre los Servicios**: Compromiso del profesional en la ejecución de trabajos presupuestados y diligencia del cliente en la descripción de las solicitudes.
4. **Tratamiento y Protección de Datos Personales**: Políticas de confidencialidad, uso de datos para contacto técnico y resguardo bajo estándares de privacidad.
5. **Deslinde y Limitación de Responsabilidad**: Exención de AlToque ante daños indirectos, fallas ajenas a la infraestructura o incumplimientos entre particulares.
6. **Vigencia y Modificaciones**: Cláusula de actualización de condiciones legales y canales de contacto formal.

---

### 2. Estado de Consentimiento en Formularios (`RegistrationConsentState`)

Representa el estado en memoria que controla la habilitación del botón de envío en los flujos de registro (`ClientRegisterForm` y `ProfessionalDeclarationStep`).

| Campo | Tipo | Valor Inicial | Validación / Regla |
|---|---|:---:|---|
| `termsAccepted` | `boolean` | `false` | Debe ser estrictamente `true` para permitir el envío del formulario. |
| `declarationAccepted` *(Solo Profesional)* | `boolean` | `false` | Declaración jurada de oficios; debe ser `true`. |
| `isSubmitDisabled` | `boolean` | `true` | Calculado: `!termsAccepted || hasFieldErrors || isSubmitting || requiresGoogleReauth`. |

---

## Diagrama de Transición de Estados del Botón de Registro

```text
[ Inicio: Formulario cargado ]
        │
        ▼
 (termsAccepted = false) ───────────► [ Botón de Registro: DESHABILITADO ]
        │                                           ▲
        │ Usuario completa campos válidos           │
        ▼                                           │
 (Campos válidos, termsAccepted = false) ───────────┤
        │                                           │
        │ Usuario marca [x] Términos y Condiciones  │ Usuario desmarca [ ]
        ▼                                           │
 (Campos válidos, termsAccepted = true)  ───────────┼──────┐
        │                                                  │
        ▼                                                  │
 [ Botón de Registro: HABILITADO ]                         │
        │                                                  │
        │ Usuario hace clic en "Crear cuenta"              │
        ▼                                                  │
 [ Estado Enviando (Spinner) ]                             │
        │                                                  │
        ▼                                                  ▼
 [ Envío completado / Navegación ]        [ Error en validación de campos ]
```
