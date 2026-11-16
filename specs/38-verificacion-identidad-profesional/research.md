# Research — Verificación de Identidad del Profesional (US 34)

**Feature**: `specs/38-verificacion-identidad-profesional/spec.md`
**Date**: 2026-11-16

Este documento resuelve las decisiones técnicas del frontend. No quedan incógnitas de alcance: el contrato del backend de la US 34 es la fuente de verdad para estados, límites, errores y resultados.

---

## D1. Página dedicada con ruta propia

- **Decisión**: implementar una página dedicada en `/verificar-identidad`, protegida para `PROFESSIONAL` y renderizada con el layout del dashboard (barra lateral, sin Header/Footer públicos).
- **Rationale**: el flujo incluye tres capturas, previsualizaciones, un desafío con vencimiento y resultados con múltiples estados. Un modal o una pestaña de edición de perfil quedaría sobrecargado, perdería el estado al cambiar de pestaña y no permitiría un enlace directo. La ruta dedicada facilita además el acceso desde el panel, el perfil y la barra lateral, y el testeo aislado.
- **Alternativas consideradas**:
  - Modal dentro de "Mi perfil": descartado por el tamaño del flujo, la captura con cámara y la imposibilidad de deep-link.
  - Pestaña nueva en `EditProfilePage`: descartado porque mezcla edición de datos con un proceso transaccional de intentos y porque el formulario de edición ya tiene tres pestañas con estado propio.
  - Mantener todo en el dashboard: descartado por ruido visual y porque la verificación no es una acción cotidiana.

## D2. Orquestación página → hook → servicio → apiClient

- **Decisión**: `IdentityVerificationPage` consume `useIdentityVerification`; el hook consume `identityVerificationService`; el servicio usa `apiClient`. Ningún componente llama a `axios` ni arma URLs.
- **Rationale**: cumple el Principio I de la constitución y replica el patrón vigente de portfolio, pagos y solicitudes. El hook concentra carga de estado, desafío, envío, expiración y recuperación ante errores; la página solo compone la vista.
- **Alternativas consideradas**:
  - Fetch directo en la página: rechazado por la constitución.
  - Servicio que devuelva estado de UI: rechazado; el servicio debe reflejar el DTO del backend y el hook traduce a estado de interfaz.

## D3. Contrato del backend como fuente de verdad

- **Decisión**: tipar el estado, el desafío y el resultado en paridad estricta con `../altoque_backend/specs/34-verificacion-identidad-profesional/contracts/identity-verification-api.md`. El frontend no redefine gestos, intentos, TTL ni límites; los consume.
- **Rationale**: evita divergencias (por ejemplo, un catálogo de gestos distinto) y permite que el backend cambie el TTL o el máximo de intentos por configuración sin romper la UI. La etiqueta y el emoji del gesto también los provee el backend.
- **Alternativas consideradas**:
  - Hardcodear los cinco gestos y sus etiquetas en el frontend: rechazado; duplicaría el catálogo y podría desalinearse.
  - Calcular intentos restantes en el cliente: rechazado; el backend es la autoridad y ya devuelve `attemptsRemaining`.

## D4. Ciclo de vida del desafío de gesto

- **Decisión**:
  - El gesto se muestra con el emoji y la etiqueta que devuelve el backend, más una instrucción textual ("Realizá este gesto en tu selfie").
  - La vigencia se calcula con `gestureExpiresAt` y un contador local; al llegar a cero se deshabilita el envío y se ofrece "Generar nuevo gesto".
  - El desafío es de un solo uso. Después de cualquier intento procesado que no termine en "Verificada" ni "Pendiente de revisión", el hook solicita automáticamente un nuevo desafío y la página descarta las fotos enviadas.
  - Al entrar a la página con `blockingReason === 'CHALLENGE_REQUIRED'`, se solicita un desafío automáticamente una sola vez.
- **Rationale**: replica el comportamiento real del backend (el gesto se limpia tras cada intento) y evita que el profesional reenvíe con un gesto consumido, lo que produciría un error de contrato.
- **Alternativas consideradas**:
  - Mantener el mismo gesto tras un fallo: rechazado; el backend lo invalida.
  - Generar el gesto en el cliente: rechazado; el backend lo asocia al intento y valida la coincidencia.
  - No mostrar cuenta regresiva: rechazado; el TTL de 10 minutos sorprendería al usuario.

## D5. Validación en cliente: solo lo que el cliente puede verificar

- **Decisión**: validar obligatoriedad, archivo no vacío, extensión/MIME JPG/JPEG/PNG y tamaño máximo de 5 MB por imagen antes de enviar. La nitidez, legibilidad, PDF417, similitud facial y gesto se validan en el servidor; la UI muestra los motivos devueltos y asocia cada uno a la imagen correspondiente cuando el mensaje la identifica.
- **Rationale**: cumple el Principio III sin prometer una detección de nitidez poco confiable en el navegador. La validación local evita viajes inútiles de hasta 15 MB y consume cero intentos.
- **Alternativas consideradas**:
  - Analizar nitidez en el cliente con Canvas/Laplaciano: rechazado por complejidad, falsos negativos y duplicación del proveedor.
  - Delegar todo al servidor: rechazado; el Principio III exige validación previa y la UX se degrada.

## D6. Errores tipados y mapeo a la imagen afectada

- **Decisión**: `IdentityVerificationApiError` con unión de códigos (dominio + HTTP derivados), mensaje del backend y `statusCode`. El hook traduce:
  - `MISSING_IMAGE`, `EMPTY_IMAGE`, `INVALID_IMAGE_FORMAT`, `IMAGE_TOO_LARGE`: error asociado a la imagen que indique el mensaje (frente, dorso o selfie) y conservación de los archivos.
  - `CHALLENGE_REQUIRED`, `CHALLENGE_EXPIRED`, `CHALLENGE_MISMATCH`, `INVALID_GESTURE`: descarte del desafío, generación de uno nuevo y conservación de las fotos.
  - `PROVIDER_UNAVAILABLE`, `NETWORK_ERROR`: mensaje reintentable, sin descartar fotos ni consumir intento.
  - `ALREADY_VERIFIED`, `PENDING_ADMIN_REVIEW`, `ATTEMPTS_EXHAUSTED`: recarga del estado real y vista correspondiente.
  - `PROFESSIONAL_PROFILE_NOT_FOUND`, `DNI_REQUIRED`: mensaje con enlace a la gestión de perfil.
  - `UNAUTHORIZED`, `FORBIDDEN`: sesión vencida o permisos.
- **Rationale**: el backend devuelve `ErrorResponse { code, message }`; usar el código y no el texto evita errores por cambios de redacción. Asociar el error a la imagen concreta es un requisito explícito de la historia.
- **Alternativas consideradas**:
  - Mostrar un único error genérico: rechazado; incumple "especificando qué imagen corregir".
  - Parsear solo el mensaje: rechazado por fragilidad.

## D7. Privacidad de las previsualizaciones

- **Decisión**: mantener los `File` en estado de React y las previsualizaciones como Object URLs creadas en el componente de carga, revocadas al reemplazar, quitar, enviar o desmontar. No usar `localStorage`, `sessionStorage`, IndexedDB ni base64 persistente.
- **Rationale**: los Object URLs se liberan de forma determinista y no dejan copias persistentes. Guardar base64 en el estado o en storage incrementaría la memoria y el riesgo de retención. El backend no devuelve URLs de imágenes, por lo que la UI no tiene nada que cachear.
- **Alternativas consideradas**:
  - `FileReader` + data URL: rechazado por consumo de memoria y por la dificultad de garantizar la revocación.
  - Sin previsualización: rechazado; el usuario no podría confirmar que la foto es legible.
  - Guardar borradores en storage: rechazado por privacidad.

## D8. Distinción pública de identidad verificada

- **Decisión**: usar el campo `identityVerified` que el backend ya expone en el perfil público y en el perfil propio. Mostrar un badge "Identidad verificada" en `ProfileHeader` (perfil público) y en `ProfessionalProfileCard` (perfil propio), más un acceso/estado en "Mi perfil".
- **Rationale**: no requiere una petición adicional para un cliente que visita el perfil y mantiene la distinción separada de las credenciales. El backend ya calcula el valor.
- **Alternativas consideradas**:
  - Consultar el endpoint de verificación desde el perfil público: rechazado; requeriría rol Profesional y no está disponible para clientes.
  - Extender búsqueda y favoritos: fuera de alcance; esos DTO hoy devuelven `isVerified` como placeholder y no reflejan la identidad.
  - Reutilizar el badge de credenciales: rechazado; confundiría identidad con autenticidad de matrícula y contradiría la leyenda de la US 31.

## D9. Puntos de entrada

- **Decisión**: tres accesos para el Profesional:
  1. `DashboardQuickActions` con la acción "Verificar identidad".
  2. Tarjeta resumen en "Mi perfil" (`IdentityVerificationSummaryCard`) con estado verificado o CTA.
  3. Ítem "Verificar identidad" en el menú de perfil de `FloatingSidebar` (solo profesionales).
- **Rationale**: cumple el criterio de acceso desde panel y gestión de perfil, y ofrece un camino consistente desde la barra lateral sin agregar ruido a la navegación principal.
- **Alternativas consideradas**:
  - Solo una entrada en el dashboard: rechazado; el criterio exige ambas.
  - Ítem en la navegación principal: rechazado; la verificación es una acción puntual, no una sección de uso diario.

## D10. Mock conmutable y stateful

- **Decisión**: `identityVerificationService.mock.ts` implementa la misma interfaz con estado en memoria: desafío aleatorio, TTL, intentos, estados y resultados. Expone `configure({ outcomes, challengeTtlMs })` y `reset()` para tests y demos; `PROVIDER_UNAVAILABLE` se configura como un outcome. Por defecto, un intento válido devuelve `VERIFIED`.
- **Rationale**: permite recorrer todos los estados sin backend y testear la máquina de estados de forma determinista. El switch sigue el patrón `VITE_ENABLE_MOCK_API`.
- **Alternativas consideradas**:
  - Fixtures estáticos: rechazado; no permiten probar la secuencia de tres intentos ni la transición a revisión.
  - Solo backend real: rechazado; los tests serían lentos y dependientes de servicios externos.

## D11. Timeout del envío

- **Decisión**: usar el timeout por defecto de `apiClient` (120 s) para estado, desafío y envío. No reducirlo.
- **Rationale**: el proveedor puede tardar hasta 30 s y el arranque en frío de Render puede sumar decenas de segundos; además se suben hasta 15 MB. El valor ya está justificado en el repositorio y no se debe acortar sin evidencia.
- **Alternativas consideradas**:
  - 60 s como en portfolio: rechazado; el pipeline de visión es más lento que una subida simple.
  - Timeout específico más corto: rechazado; aumentaría los falsos errores.

## D12. Estrategia de pruebas

- **Decisión**: tests colocados con Vitest y RTL:
  - `identityVerificationService.test.ts`: endpoints, FormData, mapeo de errores y ausencia de persistencia.
  - `identityVerificationService.mock.test.ts`: máquina de estados, tres fallos, inconsistencia, 503, TTL.
  - `useIdentityVerification.test.ts`: carga, desafío automático, expiración, envío exitoso/fallido/pendiente, conservación de archivos y regeneración.
  - `IdentityVerificationPage.test.tsx`: estados, validación de imágenes, aviso de privacidad, bloqueo de envío y resultado.
  - `IdentityImageUploader.test.tsx`: errores por imagen, reemplazo/eliminación y revocación de Object URLs.
  - `GestureChallengeCard.test.tsx`: emoji/etiqueta, contador y expiración.
  - `IdentityVerifiedBadge.test.tsx` y actualizaciones de `ProfileHeader.test.tsx`, `ProfessionalProfileCard.test.tsx` y `MyProfilePage.test.tsx`.
- **Rationale**: cubre la lógica de red, la máquina de estados y la privacidad sin depender de un backend. Se usan mocks de servicio y `MemoryRouter`, como el resto del repositorio.
- **Alternativas consideradas**:
  - Solo tests de página: rechazado; no aíslan el mapeo de errores.
  - E2E con navegador: no hay infraestructura en el repositorio.

## D13. Accesibilidad y responsive

- **Decisión**: etiquetas asociadas a cada input, `aria-describedby` para errores, `role="alert"` para resultados fallidos, `role="status"` para confirmaciones, contador visible con `role="timer"` y anuncio de expiración. Layout de una columna en móvil y dos en escritorio; botones táctiles de al menos 44 px.
- **Rationale**: la captura con cámara se usa mayormente en móvil y los errores deben ser comprensibles sin depender del color.
- **Alternativas consideradas**:
  - Solo mensajes visuales: rechazado por accesibilidad.

## D14. Fuera de alcance

- **Decisión**: no se implementa la UI de administración para listar, ver imágenes ni resolver solicitudes; el backend ya la expone y será una historia aparte. Tampoco se modifican búsqueda, favoritos, notificaciones (el backend ya emite la notificación) ni la leyenda de credenciales.
- **Rationale**: mantiene el alcance de la historia alineado con los criterios de aceptación y evita duplicar trabajo administrativo.
- **Alternativas consideradas**:
  - Incluir el panel admin en esta entrega: rechazado por alcance; requeriría permisos, descarga de imágenes privadas y auditoría propios de una historia administrativa.

---

## Incógnitas restantes

Ninguna. Los límites (5 MB, JPG/JPEG/PNG, 3 intentos, TTL 10 min), los estados, los códigos de error y la forma del resultado están definidos por el contrato del backend y por la especificación.
