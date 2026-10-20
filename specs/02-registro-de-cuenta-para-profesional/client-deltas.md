# Client Deltas — DNI y flujo completo con Google

**Feature**: `02-registro-de-cuenta-para-profesional`.
**Estado**: contrato **sincronizado** y listo para implementar. Ya no hay supuestos ni dependencia pendiente.
**Fuentes**: `altoque_backend/specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml` v1.1.0.
**Regla**: no se modifica `specs/01-registro-de-cuenta-para-cliente` ni `docs/ui-reference/base.html`. Los cambios se implementan en el código de cliente dentro de esta feature.

---

## 1. Motivo y alcance

El contrato de cliente v1.1.0 incorpora:

1. **DNI obligatorio** en el alta con email y con Google.
2. **Contraseña obligatoria también con Google**.
3. El alta con Google deja de crearse al autenticar: el botón solo obtiene el `id_token` y la cuenta se crea al enviar el formulario completo.
4. La cuenta creada con Google nace **verificada y activa**, sin correo de verificación, y el `201` devuelve `access_token`.
5. Nombre y email de Google se derivan del `id_token`; el request no los acepta y la UI los muestra de solo lectura.

---

## 2. Regla del formulario

Con email o con Google, **siempre se completa el formulario entero, sin campos opcionales**:

- nombre completo;
- email;
- contraseña (con checklist y “Mostrar contraseña”);
- DNI (7 u 8 dígitos, limpiado por el frontend).

No hay campos opcionales ni una pantalla posterior de “completar perfil”.

---

## 3. Estado actual vs. contrato real

| Elemento | Actual | Contrato real / objetivo | Acción |
|---|---|---|---|
| Google | `POST /api/v1/register/google` con solo `id_token`; crea cuenta y guarda sesión al autenticar. | El botón solo obtiene `id_token` y autocompleta nombre/email. El alta se envía al confirmar el formulario con `id_token` + `dni` + `password`. | **Cambio de flujo.** |
| Nombre completo | Implementado y editable. | Se autocompleta desde el `id_token` y queda **de solo lectura**: el request no acepta `full_name`. | **Cambio a read-only.** |
| Email | Implementado, editable. | Con Google queda de solo lectura: el email de confianza sale del `id_token`. | **Cambio.** |
| Contraseña | Implementada; opcional en el flujo Google actual. | Obligatoria también con Google, con la misma política. | **Cambio de obligatoriedad.** |
| DNI | No existe. | Campo visible, limpiado, validado y obligatorio en email y Google. | **Alta.** |
| Foto de Google | Forma parte de la respuesta actual. | No se muestra; si viaja, lo hace dentro del `id_token`. `profile_photo_url` es opcional/nullable y no se renderiza. | **Cambio de UI.** |
| Crear cuenta | Ocurre al autenticar con Google. | Ocurre recién al enviar el formulario completo. | **Cambio de momento de alta.** |
| Respuesta Google | `{ user_id, full_name, email, profile_photo_url, access_token }`. | Misma forma; `profile_photo_url` opcional/nullable. La cuenta queda activa. | Ajuste de tipos. |
| Verificación por correo | Aplica al alta con email. | Sigue aplicando solo al alta con email. Google no envía correo. | Sin cambio para email. |
| Completar perfil | No existe. | No debe existir. | Sin cambio. |

---

## 4. Flujo con Google (contrato real)

1. La persona toca “Registrarme con Google”.
2. Google devuelve el `id_token`.
3. El frontend decodifica el payload **sin validar la firma** y autocompleta nombre y email.
4. **En ese momento NO se crea la cuenta ni se guarda sesión.**
5. Nombre y email quedan de solo lectura. La foto no se muestra.
6. La persona completa obligatoriamente:
   - contraseña, con la política habitual (8–20, mayúscula, minúscula y un carácter de `/ # $ %`);
   - DNI (7 u 8 dígitos, limpiado por el frontend).
7. Al enviar el formulario completo se crea la cuenta con:

```json
{
  "id_token": "<google-id-token>",
  "dni": "12345678",
  "password": "Altoque#2026"
}
```

8. El backend responde `201`:

```json
{
  "user_id": 202,
  "full_name": "Martín Gómez",
  "email": "martin@example.com",
  "profile_photo_url": "https://lh3.googleusercontent.com/...",
  "access_token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

9. El frontend guarda `access_token` con `setAuthToken`, muestra la cuenta activa y ofrece continuar a la aplicación.
10. El frontend **no envía nombre, email ni foto como datos de confianza**.
11. No hay pantalla de “completar perfil”.

### 4.1 Token de Google vencido

El backend responde `403 GOOGLE_INVALID_TOKEN` tanto para token inválido como vencido, de otra audiencia o con email no verificado. No hay un código separado de expiración.

Al recibirlo:

1. conservar nombre/email mostrados, contraseña, DNI, foco y estado del formulario;
2. anular el `id_token` y marcar el estado como `expired`;
3. mostrar: “El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.”;
4. impedir el reenvío del alta hasta obtener un token nuevo;
5. al volver a tocar el botón, reemplazar solo el token y la identidad si cambió; no borrar contraseña ni DNI.

### 4.2 Google no configurado

`503 GOOGLE_NOT_CONFIGURED`: se informa que Google no está disponible, se vuelve al método email, se habilita la edición del correo y se conservan nombre, contraseña y DNI para completar el alta con email.

---

## 5. Contrato de alta con email

`POST /api/v1/register` → `201`

```json
{
  "full_name": "Martín Gómez",
  "email": "martin@example.com",
  "password": "Altoque#2026",
  "dni": "12345678"
}
```

```json
{
  "user_id": 201,
  "message": "Verification email sent"
}
```

- La respuesta **no** incluye `email`, `access_token` ni `verification_required`.
- La cuenta queda pendiente de verificación y se muestra la confirmación de correo.
- No se guarda sesión en este paso.

### 5.1 DNI

| Aspecto | Contrato real |
|---|---|
| Campo JSON | `dni` |
| Tipo | `string` |
| Formato | `^[0-9]{7,8}$`, exactamente 7 u 8 dígitos ASCII |
| Separadores | No se aceptan; el frontend los elimina antes de enviar |
| Obligatoriedad | Sí, en email y Google |
| Unicidad | Global |
| Ausente/vacío | `400 VALIDATION_ERROR`, `field: dni` |
| Formato inválido | `400 INVALID_DNI`, `field: dni` |
| Duplicado | `409 DNI_ALREADY_REGISTERED`, `field: dni` |

Limpieza en el frontend:

```ts
const sanitizeDni = (raw: string) => raw.replace(/[^0-9]/g, '');
```

- Se aplica en `onChange` y antes de enviar.
- `12.345.678`, `12 345 678` y `12-345-678` se convierten en `12345678`.
- No se convierte a número: se conservan ceros a la izquierda.
- Un valor de 9 dígitos no se trunca, incluido el pegado con separadores (`123.456.789`); se conserva y se muestra el error.
- La contraseña no se recorta ni se transforma.

---

## 6. UI

- Insertar el campo **DNI** después de “Mostrar contraseña” y antes de “Crear cuenta”, respetando el orden del mockup.
- Con Google, nombre y email se muestran como campos de solo lectura (`readOnly`, `aria-readonly="true"`).
- La foto de Google no se renderiza.
- Reutilizar:
  - `label.fl` para la etiqueta;
  - `input type="text"` con `inputMode="numeric"`, `autoComplete="off"`, `maxLength={20}` y `onChange`/`onPaste` con `sanitizeDni`;
  - `aria-invalid` y `aria-describedby` cuando haya error;
  - `p.err` con `role="alert"` para el mensaje;
  - `p.hint`: “Ingresá 7 u 8 números, sin puntos ni espacios.”
- No introducir clases ni tokens nuevos: el diseño sale de `docs/ui-reference/base.html`.
- Mantener el layout `.card` y el orden general del formulario.
- No agregar una pantalla de “completar perfil”.
- La pantalla de éxito con Google debe informar cuenta activa, no “revisá tu correo”.

### 6.1 Copy

| Contexto | Texto |
|---|---|
| Etiqueta | “DNI” |
| Placeholder | “12345678” |
| Ayuda | “Ingresá 7 u 8 números, sin puntos ni espacios.” |
| Error vacío | “Ingresá tu DNI.” |
| Error de formato | “El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.” |
| DNI duplicado | “Ya existe una cuenta con ese DNI.” |
| Email de Google | “Email de tu cuenta de Google” (solo lectura) |
| Nombre de Google | “Nombre de tu cuenta de Google” (solo lectura) |
| Aviso tras Google | “Completá contraseña y DNI para terminar tu registro. El nombre y el email de Google no se pueden editar.” |
| Error de Google | “No pudimos completar el registro con Google. Intentá nuevamente o continuá con email.” |
| Token de Google vencido | “El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.” |
| Google no configurado | “El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.” |
| Cuenta activa con Google | “Tu cuenta ya está activa.” + “Continuar a la aplicación” |
| Email pendiente | “Revisá tu correo” + reenvío |

---

## 7. Errores reales

| HTTP | Error | Tratamiento |
|---:|---|---|
| 400 | `VALIDATION_ERROR` | Errores por campo; `dni` ausente/vacío bajo DNI. |
| 400 | `INVALID_DNI` | Error bajo DNI; conservar formulario; no crear cuenta. |
| 403 | `GOOGLE_INVALID_TOKEN` | Token inválido o vencido: conservar datos, pedir nuevo token, no crear cuenta ni sesión. |
| 409 | `EMAIL_ALREADY_REGISTERED` | Error principal de correo; el cliente incluye `resend_verification` y puede ofrecer reenvío. |
| 409 | `DNI_ALREADY_REGISTERED` | Error bajo DNI; no crear cuenta duplicada. |
| 500 | `INTERNAL_ERROR` | Mensaje amigable y reintento; conservar datos. |
| 503 | `GOOGLE_NOT_CONFIGURED` | Aviso de no disponible; volver a email y desbloquear correo. |
| — | Cancelación de Google | Volver al formulario sin crear cuenta ni sesión y sin perder datos. |
| — | Red | Mensaje amigable y reintento; conservar datos. |

No se renderiza `message` del backend: el 409 de cliente dice “El email ya está registrado” en español, pero el copy se decide por código.

---

## 8. Archivos a modificar

| Archivo | Cambio |
|---|---|
| `src/types/auth.ts` | Agregar `dni` a `RegisterClientRequest`; cambiar `RegisterGoogleRequest` a `{ id_token, dni, password }`; `profile_photo_url?` en `RegisterGoogleResponse`. |
| `src/components/auth/ClientRegisterForm.tsx` | Campo DNI con limpieza y validación; Google solo autocompleta nombre/email; ambos de solo lectura; foto no renderizada; formulario completo; estados de token vencido y no configurado. |
| `src/services/authService.ts` | `registerWithGoogle` envía `id_token` + `dni` + `password`; `registerClient` acepta `dni`. |
| `src/pages/ClientRegisterPage.tsx` | Guardar `access_token` recién con el `201` de Google; mostrar cuenta activa; no crear cuenta ni sesión al tocar Google; manejo de errores reales. |
| `src/components/auth/ClientRegisterForm.test.tsx` | DNI válido/inválido/vacío/duplicado; Google sin cuenta/sesión; nombre/email de solo lectura; foto no mostrada; contraseña obligatoria; token vencido. |
| `src/pages/ClientRegisterPage.test.tsx` | Payloads exactos de email y Google; `setAuthToken` solo tras el 201; sin “completar perfil”; errores. |
| `src/utils/dni.ts` | Utilidad pura compartida con profesional. |
| `src/utils/authErrorMessages.ts` | Copy de errores de cliente, incluido `GOOGLE_INVALID_TOKEN` y `GOOGLE_NOT_CONFIGURED`. |
| `specs/01-registro-de-cuenta-para-cliente/` | **No modificar.** El contrato real se toma de su `api.yaml`; los cambios de cliente se documentan aquí. |

---

## 9. Criterios de aceptación

- [ ] El formulario de cliente muestra el campo DNI en el orden del mockup.
- [ ] El DNI se limpia de puntos, espacios, guiones y letras antes de validar y enviar.
- [ ] El DNI se valida con `^[0-9]{7,8}$` antes de enviar; un valor de 9 dígitos no se trunca.
- [ ] Un DNI inválido muestra un mensaje específico bajo el campo y bloquea el envío.
- [ ] El payload de email incluye `full_name`, `email`, `password` y `dni`.
- [ ] El botón de Google solo obtiene el `id_token` y autocompleta nombre/email; no crea cuenta ni guarda sesión.
- [ ] Con Google, nombre y email son de solo lectura y la foto no se muestra.
- [ ] La contraseña y el DNI son obligatorios con Google.
- [ ] El alta con Google envía `id_token` + `dni` + `password`, sin nombre, email ni foto.
- [ ] El `201` de Google guarda `access_token` y muestra la cuenta activa.
- [ ] `403 GOOGLE_INVALID_TOKEN` conserva los datos, pide volver a tocar Google y no crea cuenta ni sesión.
- [ ] `503 GOOGLE_NOT_CONFIGURED` permite continuar con email sin perder datos.
- [ ] `INVALID_DNI` y `DNI_ALREADY_REGISTERED` se muestran bajo el campo DNI.
- [ ] El alta con email, la verificación de cuenta y el reenvío siguen funcionando.
- [ ] No existe una pantalla de “completar perfil”.
- [ ] No se modificó `specs/01-registro-de-cuenta-para-cliente`.
- [ ] Los estilos provienen de `base.html`; no se agregaron estilos ad hoc.

---

## 10. Discrepancias y decisiones

| Punto | Contrato de cliente | Contrato de profesional | Decisión |
|---|---|---|---|
| `maxLength` de email | 255 | 254 | Validar 254 en ambos. |
| Respuesta de alta con email | `{ user_id, message }` | Agrega `professional_id`, `email`, `verification_required: true` | No compartir el tipo de respuesta. |
| 409 de email | Incluye `resend_verification` | `fields: []` | Cliente usa la marca; profesional ofrece reenvío secundario. |
| `profile_photo_url` | Opcional/nullable | Opcional/nullable | No renderizar. |
| Token Google vencido | `403 GOOGLE_INVALID_TOKEN` | `403 GOOGLE_INVALID_TOKEN` | Mismo tratamiento: conservar datos y pedir token nuevo. |
| Nombre con Google | Derivado del token | Derivado del token | Solo lectura en ambos: el request no acepta `full_name`. |
| `accessToken` en verify | Obligatorio | Obligatorio | Guardar siempre al verificar. |

> La decisión de nombre de solo lectura reemplaza la suposición anterior de “nombre revisable”. El contrato real no acepta `full_name` en el alta con Google; permitir editarlo produciría una declaración jurada distinta de la que registra el servidor.
