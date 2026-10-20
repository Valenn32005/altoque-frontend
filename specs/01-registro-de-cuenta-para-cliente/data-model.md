# Data Model: Registro de Clientes en Frontend

Este documento define las entidades, esquemas de datos, validaciones y transiciones de estado para el registro y activación de cuentas de cliente en el frontend de AlToque.

---

## 1. Entidades Principales

### Cliente (User Profile / Auth State)
Representa al usuario registrado en el sistema bajo el rol de cliente.

| Campo | Tipo | Obligatorio | Descripción |
|---|---|:---:|---|
| `user_id` | `number` / `string` | Sí | Identificador único del usuario asignado por el backend |
| `full_name` | `string` | Sí | Nombre y apellido del cliente |
| `email` | `string` | Sí | Dirección de correo electrónico única normalizada |
| `profile_photo_url` | `string` | No | URL pública de la foto de perfil (obtenida de Google o vacía) |
| `access_token` | `string` | No | Token JWT de sesión activa tras autenticación |
| `is_verified` | `boolean` | Sí | Estado de activación de la cuenta |

---

### SolicitudDeRegistro (Registration Form State)
Estructura de datos capturada en el formulario de registro por correo y contraseña.

| Campo | Tipo | Validaciones en Cliente | Mensaje de Error en Cliente |
|---|---|---|---|
| `full_name` | `string` | Longitud mínima 2 caracteres, no vacío tras `trim()` | "El nombre completo debe tener al menos 2 caracteres." |
| `email` | `string` | Formato regex: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | "Ingresá un correo electrónico válido." |
| `password` | `string` | Longitud 8-20, >=1 mayúscula, >=1 minúscula, solo símbolos `/ # $ %` permitidos | "La contraseña debe cumplir con todos los requisitos de seguridad." |

---

### RequisitosDePassword (Password Evaluation State)
Estado de evaluación reactiva e interactiva de la contraseña mientras el usuario escribe.

| Criterio | Condición de Aprobación | Etiqueta Visual |
|---|---|---|
| `length` | `p.length >= 8 && p.length <= 20` | "Entre 8 y 20 caracteres" |
| `hasUpper` | `/[A-Z]/.test(p)` | "Al menos una letra mayúscula" |
| `hasLower` | `/[a-z]/.test(p)` | "Al menos una letra minúscula" |
| `allowedCharsOnly` | `p.length > 0 && /^[A-Za-z0-9/#$%]+$/.test(p)` | "Solo caracteres permitidos (letras, números y / # $ %)" |

---

### ResendVerificationState (Estado de Reenvío de Enlace)
Controla la capacidad y cuenta regresiva para solicitar nuevamente el correo de confirmación.

| Campo | Tipo | Descripción |
|---|---|---|
| `email` | `string` | Dirección a la que se reenviará el correo |
| `isSubmitting` | `boolean` | Estado de carga mientras se despacha la solicitud |
| `countdown` | `number` | Segundos restantes para desbloquear un nuevo intento (cooldown) |
| `feedbackMessage` | `string` | Mensaje de confirmación o advertencia de tasa límite (429) |

---

## 2. Transiciones de Estado del Registro

```mermaid
stateDiagram-v2
    [*] --> FormularioInicial

    state FormularioInicial {
        [*] --> Editando
        Editando --> ValidacionFallida: Error de validación local
        ValidacionFallida --> Editando: Corrige campos
        Editando --> Enviando: Clic en Crear Cuenta (Válido)
    }

    state RegistroGoogle {
        [*] --> ConsentimientoGoogle
        ConsentimientoGoogle --> Cancelado: Usuario cierra popup
        Cancelado --> FormularioInicial
        ConsentimientoGoogle --> DespachandoToken: id_token obtenido
    }

    Enviando --> EsperaVerificacion: 201 Created (Email enviado)
    Enviando --> ErrorConflicto: 409 Conflict (Email duplicado)
    Enviando --> ErrorServidor: 400 / 500 / Error de Red

    ErrorConflicto --> Reenviando: Clic en Reenviar Verificación (si no verificado)
    Reenviando --> EsperaVerificacion: 200 OK

    DespachandoToken --> SesionActiva: 201 Created (Token guardado)
    DespachandoToken --> ErrorGoogle: 409 / 503 / 500

    EsperaVerificacion --> ValidandoEnlace: Usuario abre /verificar-cuenta?token=...
    ValidandoEnlace --> SesionActiva: 200 OK (Token guardado)
    ValidandoEnlace --> EnlaceInvalido: 400 / 410 Gone

    SesionActiva --> [*]: Redirección a Inicio con sesión iniciada
```
