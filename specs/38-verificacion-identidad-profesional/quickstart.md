# Quickstart — Verificación de Identidad del Profesional (US 34)

Guía de validación manual y automatizada del frente de la historia. Los detalles de tipos, estados y errores están en [`data-model.md`](./data-model.md) y en el contrato [`contracts/identity-verification-ui.md`](./contracts/identity-verification-ui.md); este documento no los repite.

---

## 1. Prerrequisitos

| Requisito | Detalle |
|---|---|
| Node.js | 18 o superior |
| Dependencias | `npm install` |
| Backend | `altoque_backend` en `http://localhost:8080` con la US 34 desplegada |
| Base de datos | Migraciones de la US 34 aplicadas (tablas de verificación y desafíos) |
| Proveedor de visión | Configurado en el backend; sin él, los envíos responderán `503 PROVIDER_UNAVAILABLE` |
| Cuenta de prueba | Profesional con perfil completo y DNI registrado |
| Imágenes de prueba | Frente y dorso de DNI en JPG/PNG ≤ 5 MB, y selfies con los cinco gestos |

Health check del backend:

```bash
curl -i http://localhost:8080/api/v1/health
```

---

## 2. Puesta en marcha

```bash
cd /home/martin/facultad/altoque/altoque_frontend
cp .env.example .env
npm install
npm run dev
```

La aplicación queda en `http://localhost:4173/` (Vite no usa el puerto 5173 en este repositorio) y el proxy reenvía `/api` al backend.

Variables relevantes de `.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8080
VITE_ENABLE_MOCK_API=false
```

Para recorrer los estados sin backend:

```dotenv
VITE_ENABLE_MOCK_API=true
```

El mock expone `configure(config)` y `reset()` (ver [`contracts/identity-verification-ui.md`](./contracts/identity-verification-ui.md) §4). Se usa en los tests y, para demos manuales, desde la consola del navegador una vez publicado en `window` por el arranque de desarrollo. Configuraciones útiles:

```js
// Un único intento exitoso
identityVerificationMockService.configure({ outcomes: ['VERIFIED'] });

// Tres fallos de captura consecutivos → pendiente de revisión
identityVerificationMockService.configure({ outcomes: ['FAILED', 'FAILED', 'FAILED'] });

// Inconsistencia de identidad → pendiente de revisión sin consumir intentos
identityVerificationMockService.configure({ outcomes: ['PENDING_REVIEW'] });

// Falla transitoria reintentable → no consume intento
identityVerificationMockService.configure({ outcomes: ['PROVIDER_UNAVAILABLE'] });

// Desafío de 30 segundos para probar el vencimiento
identityVerificationMockService.configure({ challengeTtlMs: 30_000 });

// Volver al estado inicial
identityVerificationMockService.reset();
```

> El mock no persiste imágenes ni estado en storage; recargar la página reinicia el proceso.

---

## 3. Escenarios de validación

### E1 — Acceso desde panel y perfil (US 1, FR-001/FR-003)

1. Iniciar sesión como Profesional con perfil completo.
2. En `/dashboard`, ubicar la acción "Verificar identidad" en los accesos rápidos y abrirla.
3. Volver y entrar por "Mi perfil" → tarjeta de verificación → "Verificar identidad".
4. Repetir desde el menú de perfil de la barra lateral.

**Esperado**: los tres caminos llevan a `/verificar-identidad`; se ve el estado real, los intentos disponibles y la explicación del próximo paso. Con rol Cliente o Admin no aparece el acceso y la ruta redirige según `ProtectedRoute`.

### E2 — Desafío de gesto (US 2)

1. Como Profesional sin verificación, entrar a la sección y generar el gesto.
2. Comparar emoji, nombre e instrucción con la respuesta del backend.
3. Recargar la página dentro de la vigencia.
4. Esperar el vencimiento y generar uno nuevo.

**Esperado**: el gesto coincide exactamente con el del backend; al recargar se conserva el vigente; al vencer se bloquea el envío, se informa y se puede regenerar sin consumir intentos.

### E3 — Validaciones locales de imagen (US 3, FR-008/FR-010)

1. Con gesto vigente, intentar enviar sin fotos.
2. Seleccionar un PDF o un GIF en el frente del DNI.
3. Seleccionar una imagen de más de 5 MB en el dorso.
4. Cargar las tres fotos válidas, previsualizarlas, reemplazar una y quitar otra.
5. Volver a cargar la faltante y enviar.

**Esperado**: cada error se muestra junto al cargador correspondiente, nombrando la imagen y el límite/formato; el envío permanece deshabilitado hasta tener las tres imágenes válidas; las previsualizaciones se revocan al reemplazar o quitar.

> Para generar un archivo de más de 5 MB: `head -c 6000000 /dev/urandom > /tmp/grande.jpg` (será rechazado por formato/contenido, pero sirve para el límite de tamaño si se renombra a `.jpg`).

### E4 — Resultado verificado (US 4, FR-015/FR-024)

1. Con mock: `configure({ outcomes: ['VERIFIED'] })` (o backend con imágenes válidas).
2. Completar las tres fotos y enviar.

**Esperado**: la pantalla confirma "Verificada" y ofrece "Ir a mi perfil"; el formulario desaparece. En `/mi-perfil` y en el perfil público (`/profesionales/:id` visto como Cliente) aparece el badge "Identidad verificada". No se ofrece un nuevo trámite.

### E5 — Tres fallos de captura (US 5, FR-016/FR-018)

1. `configure({ outcomes: ['FAILED', 'FAILED', 'FAILED'] })`.
2. Enviar tres intentos, corrigiendo las fotos entre uno y otro.

**Esperado**: cada resultado informa motivo, imagen a corregir e intentos restantes (2, 1, 0); tras cada intento procesado se descartan las fotos y se genera un gesto nuevo; al tercero, el estado pasa a "Pendiente de revisión", se bloquean los envíos y se explica la revisión administrativa.

### E6 — Inconsistencia de identidad (FR-017)

1. `configure({ outcomes: ['PENDING_REVIEW'] })`.
2. Enviar un intento.

**Esperado**: el estado pasa de inmediato a "Pendiente de revisión" sin consumir los intentos restantes; el mensaje no revela datos del documento; no hay formulario.

### E7 — Desafío vencido y regeneración (FR-007)

1. `configure({ outcomes: ['VERIFIED'], challengeTtlMs: 30_000 })`.
2. Generar el gesto con las fotos ya cargadas y esperar 30 segundos.
3. Intentar enviar y luego generar un gesto nuevo.

**Esperado**: el envío se bloquea con aviso de vencimiento; las fotos se conservan; el gesto nuevo habilita el envío sin consumir intentos.

### E8 — Falla transitoria y red (FR-014/FR-020)

1. `configure({ outcomes: ['PROVIDER_UNAVAILABLE'] })`.
2. Enviar un intento.

**Esperado**: mensaje reintentable, sin consumir intento, con las fotos y el gesto conservados. Con el backend real, detener el backend antes de enviar y comprobar el mismo comportamiento de red sin duplicar el intento.

### E9 — Privacidad (US 6, FR-025/FR-026/FR-027)

1. Antes de enviar, verificar el aviso de privacidad visible.
2. Con DevTools → Application, comprobar que no hay imágenes ni blobs en `localStorage`, `sessionStorage` ni IndexedDB.
3. Enviar y salir de la sección; volver a entrar.
4. Como Cliente, abrir el perfil público del profesional.
5. Revisar la respuesta del backend en Network: no debe incluir imágenes ni URLs de imágenes.

**Esperado**: el aviso está presente; no queda ninguna imagen persistida; las previsualizaciones se revocan al enviar/desmontar; el perfil público solo muestra el badge, nunca fotos del DNI o selfie.

### E10 — Accesibilidad y responsive (FR-029)

1. Recorrer la sección solo con teclado.
2. Revisar foco en errores y resultado.
3. Repetir en viewport móvil (≤ 640 px).

**Esperado**: todos los controles son alcanzables, los inputs tienen label, los errores usan `aria-describedby` y `role="alert"`, el contador usa `role="timer"`, y el layout pasa a una columna sin desbordes.

---

## 4. Pruebas automatizadas

```bash
npm run test -- src/services/identityVerificationService.test.ts
npm run test -- src/services/identityVerificationService.mock.test.ts
npm run test -- src/hooks/useIdentityVerification.test.ts
npm run test -- src/pages/IdentityVerificationPage.test.tsx
npm run test -- src/components/identity/IdentityImageUploader.test.tsx
npm run test -- src/components/identity/GestureChallengeCard.test.tsx
npm run test -- src/components/profile/IdentityVerifiedBadge.test.tsx
```

Verificación completa antes de cerrar:

```bash
npm run lint
npm run typecheck
npm run test
```

---

## 5. Criterios de aceptación verificables

| Criterio | Escenario |
|---|---|
| SC-001 | E1 |
| SC-002 | E2 + E3 + E4 (cronometrar el recorrido completo) |
| SC-003 | E3 |
| SC-004 | E4 |
| SC-005 | E9 |
| SC-006 | E5 |
| SC-007 | E7 |
| SC-008 | E4/E5/E6 |
| SC-009 | Revisión manual de claridad de mensajes en E3/E5 |

---

## 6. Problemas frecuentes

| Síntoma | Causa probable | Acción |
|---|---|---|
| `503 PROVIDER_UNAVAILABLE` | Proveedor de visión no configurado o caído | Reintentar; el intento no se consume |
| `404 PROFESSIONAL_PROFILE_NOT_FOUND` | Cuenta sin perfil profesional | Completar el perfil desde la gestión |
| `DNI_REQUIRED` | Perfil sin DNI registrado | Cargar el DNI en la gestión de perfil |
| `CHALLENGE_REQUIRED` al enviar | Desafío consumido o nunca generado | Generar un gesto nuevo |
| `ATTEMPTS_EXHAUSTED` | Tercer fallo registrado | Esperar la revisión administrativa |
| El badge no aparece | `identityVerified` falso o perfil cacheado | Recargar el perfil y confirmar el estado en la sección |
