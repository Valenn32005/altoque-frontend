# UI & Service Contract — Verificación de Identidad del Profesional (US 34)

**Feature**: `specs/38-verificacion-identidad-profesional/spec.md`
**Date**: 2026-11-16

Este contrato define la interfaz que el frontend consume y la que expone internamente. La forma de los DTO, los límites y los códigos de error se rigen por el contrato del backend: `../altoque_backend/specs/34-verificacion-identidad-profesional/contracts/identity-verification-api.md`. Ante cualquier diferencia, prevalece el backend.

---

## 1. Endpoints consumidos

Base: `VITE_API_BASE_URL`; rutas relativas al host, como el resto de los servicios.

### 1.1 Consultar estado

`GET /api/v1/professionals/me/identity-verification`

- Autorización: `PROFESSIONAL` (Bearer inyectado por `apiClient`).
- Respuesta `200`: `IdentityVerificationStatus`.
- Errores: `401`, `403`, `404` (`PROFESSIONAL_PROFILE_NOT_FOUND`).

### 1.2 Generar o refrescar desafío

`POST /api/v1/professionals/me/identity-verification/challenge`

- Cuerpo: vacío.
- Respuesta `200`: `IdentityVerificationStatus` con el gesto nuevo.
- Errores: `409` (`ALREADY_VERIFIED`, `PENDING_ADMIN_REVIEW`); `401/403/404`.

### 1.3 Enviar intento

`POST /api/v1/professionals/me/identity-verification/attempts`

- `Content-Type`: `multipart/form-data`.
- Partes:

| Parte | Tipo | Obligatoria | Regla |
|---|---|---|---|
| `dniFront` | archivo | sí | JPG/JPEG/PNG ≤ 5 MB, no vacío |
| `dniBack` | archivo | sí | JPG/JPEG/PNG ≤ 5 MB, no vacío |
| `selfie` | archivo | sí | JPG/JPEG/PNG ≤ 5 MB, no vacío |
| `gestureCode` | texto | sí | Código del desafío vigente |

- Respuesta `200`: `IdentityVerificationAttemptResult` (`VERIFIED`, `FAILED` o `PENDING_REVIEW`).
- Errores: `400` (`MISSING_IMAGE`, `EMPTY_IMAGE`, `CHALLENGE_REQUIRED`, `CHALLENGE_EXPIRED`, `CHALLENGE_MISMATCH`, `INVALID_GESTURE`, `DNI_REQUIRED`), `401`, `403`, `404`, `409` (`ALREADY_VERIFIED`, `PENDING_ADMIN_REVIEW`, `ATTEMPTS_EXHAUSTED`), `413` (`IMAGE_TOO_LARGE`), `415` (`INVALID_IMAGE_FORMAT`), `503` (`PROVIDER_UNAVAILABLE`).
- Timeout: 120 s (default de `apiClient`). No se reduce.

### 1.4 Perfil público y propio

El backend ya incluye `identityVerified: boolean` en `ProfessionalProfileResponse` (ficha pública y propia). El frontend lo agrega a `ProfessionalProfile` como `identityVerified?: boolean | null` y no realiza peticiones adicionales para el badge.

---

## 2. Interfaz del servicio

```ts
export interface IIdentityVerificationService {
  getStatus(): Promise<IdentityVerificationStatus>;
  issueChallenge(): Promise<IdentityVerificationStatus>;
  submitAttempt(
    input: SubmitIdentityVerificationAttemptRequest,
  ): Promise<IdentityVerificationAttemptResult>;
}
```

Implementaciones:
- `identityVerificationServiceReal`: usa `apiClient`; construye `FormData` con las partes exactas; mapea errores a `IdentityVerificationApiError`.
- `identityVerificationMockService`: misma interfaz, estado en memoria y helpers `configure()` / `reset()`.
- `identityVerificationService = VITE_ENABLE_MOCK_API === 'true' ? mock : real`.

Reglas del servicio:
- No muta los `File` ni los guarda.
- No escribe en storage.
- No registra imágenes, nombres de archivo ni datos del DNI en consola.
- No fija `Content-Type` con boundary manual; sigue el patrón de `portfolioService` (`multipart/form-data` y Axios completa el boundary).
- Valida la forma de la respuesta con type guards; si es inválida, lanza `SERVER_ERROR`.

---

## 3. Contrato de la interfaz

### 3.1 Página `/verificar-identidad`

| Estado | Qué se muestra | Acciones |
|---|---|---|
| Cargando | Skeleton del panel | Ninguna |
| Error de carga | Mensaje + "Reintentar" | Reintentar |
| No verificada, sin desafío | Explicación + intentos disponibles + "Generar gesto" | Generar gesto |
| No verificada, desafío vigente | Tarjeta de gesto (emoji, etiqueta, vencimiento) + 3 cargadores + aviso de privacidad + "Enviar" | Cargar/reemplazar/quitar fotos, enviar |
| Desafío vencido | Tarjeta de gesto atenuada + "El gesto venció" + "Generar nuevo gesto" | Generar nuevo gesto |
| Enviando | Botón deshabilitado + progreso | Ninguna |
| Resultado verificado | Confirmación + badge + "Ir a mi perfil" | Ir a mi perfil |
| Resultado fallido | Motivos, imágenes a corregir, intentos restantes + nuevo gesto | Corregir fotos, reintentar |
| Pendiente de revisión | Explicación de revisión administrativa + sin formulario | Ninguna |
| Bloqueada por intentos | Explicación + sin formulario | Ninguna |
| Perfil inexistente | Mensaje + enlace a completar perfil | Ir a completar perfil |
| DNI no registrado | Mensaje + enlace a editar perfil | Ir a editar perfil |
| Sesión vencida | Mensaje + "Iniciar sesión" | Iniciar sesión |
| Sin permiso | Mensaje de permisos | Ninguna |

### 3.2 Tarjeta de gesto

- Muestra `gestureEmoji` y `gestureLabel` del backend, sin sustituirlos por un catálogo local.
- Instrucción: "Realizá este gesto en tu selfie".
- Muestra tiempo restante (`role="timer"`, sin `aria-live` continuo) y anuncia el vencimiento con `role="status"`.
- Si `gestureExpiresAt` es `null`, no se muestra cuenta regresiva y se indica que debe generar un gesto.

### 3.3 Cargadores de imagen

- Tres espacios: frente del DNI, dorso del DNI y selfie.
- Cada espacio permite **adjuntar un archivo** y, cuando el dispositivo lo soporta, **tomar una foto** (`capture`); en escritorio la cámara puede no estar disponible y el archivo sigue siendo la vía válida.
- `accept=".jpg,.jpeg,.png,image/jpeg,image/png"`.
- Previsualización con `alt` descriptivo; botones "Reemplazar" y "Quitar".
- El error de cada imagen se asocia con `aria-describedby` y se muestra junto al espacio correspondiente.
- El envío se habilita solo con las tres imágenes válidas y un desafío vigente.
- Mientras se envía, los controles se deshabilitan.

### 3.4 Aviso de privacidad

Texto visible antes del envío:

> "Tus fotos son privadas: no se muestran en tu perfil público y se eliminan del sistema al finalizar la verificación. Solo se usan para validar tu identidad."

### 3.5 Resultado fallido

- Se muestran los `failureReasons` del backend.
- Si el motivo identifica una imagen ("frente del DNI", "dorso del DNI", "selfie"), se resalta ese cargador y se enfoca su mensaje.
- Se informa "Te quedan N intentos" usando `attemptsRemaining`.
- Se descartan las fotos enviadas y se muestra el nuevo desafío generado automáticamente.
- No se revelan datos del documento ni detalles internos del proveedor.

### 3.6 Pendiente de revisión

- Mensaje: "Tu solicitud quedó pendiente de revisión por un administrador. No necesitás enviar más fotos."
- Se muestran los intentos registrados, sin formulario ni acciones de envío.
- Si el estado proviene de una inconsistencia, se informa el motivo de forma genérica y sin datos sensibles.

### 3.7 Distinción pública

- Componente `IdentityVerifiedBadge`: texto "Identidad verificada", ícono `BadgeCheck`, tono azul de la identidad profesional.
- Se renderiza en `ProfileHeader` (perfil público) y en `ProfessionalProfileCard` (perfil propio) solo cuando `identityVerified === true`.
- `aria-label`: "Cuenta con identidad verificada".
- No se usa para credenciales ni se combina con la leyenda de la US 31.
- Nunca se muestran las imágenes del proceso ni enlaces a ellas.

---

## 4. Contrato del mock

```ts
type MockOutcome =
  | 'VERIFIED'
  | 'FAILED'
  | 'PENDING_REVIEW'
  | 'PROVIDER_UNAVAILABLE';

interface MockConfiguration {
  /** Resultados a consumir en orden; por defecto ['VERIFIED']. */
  outcomes?: readonly MockOutcome[];
  /** TTL del desafío en ms; por defecto 10 minutos. */
  challengeTtlMs?: number;
}

identityVerificationMockService.configure(config: MockConfiguration): void;
identityVerificationMockService.reset(): void;
```

Comportamiento:
- `getStatus()` inicia en `NO_VERIFICADA`, 0 intentos, sin gesto.
- `issueChallenge()` elige un gesto al azar del catálogo y fija `gestureExpiresAt`.
- `submitAttempt()` valida presencia, formato y tamaño; rechaza gesto vencido/incorrecto; consume un intento en `FAILED`; deriva a `PENDIENTE_DE_REVISION` al tercer fallo o ante `PENDING_REVIEW`; no consume en `PROVIDER_UNAVAILABLE`.
- Tras un intento procesado, el desafío queda consumido.
- No guarda imágenes.
- `reset()` vuelve al estado inicial y restaura la configuración por defecto.

---

## 5. Accesibilidad y responsive

- Todos los inputs tienen `label` visible y `aria-describedby` para el error.
- Errores y confirmaciones usan `role="alert"` / `role="status"`.
- El foco se mueve al mensaje de resultado cuando cambia el estado.
- Navegación completa por teclado; sin trampas de foco.
- Contraste y tokens `brand-*`; tipografías `Poppins`/`Figtree` según la constitución.
- Una columna en móvil; dos columnas (captura + gesto/estado) en escritorio.
- Áreas táctiles ≥ 44 px.

---

## 6. Fuera de alcance del contrato

- Endpoints de administración (`/api/v1/admin/identity-verifications...`), descarga de imágenes y resolución.
- Exposición de `identityVerified` en búsqueda y favoritos.
- Validación de autenticidad del documento ante RENAPER.
- DNI digital en PDF.
