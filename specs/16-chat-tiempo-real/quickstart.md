# Quickstart Validation Guide: US 16 — Chat en Tiempo Real (Frontend)

Guía para validar de punta a punta el chat Cliente–Profesional con texto, imágenes, indicaciones de ubicación, refresco automático y modo solo lectura.

## 1. Prerrequisitos

- Node.js ≥ 18 LTS.
- Dependencias instaladas: `npm install`.
- Opción A (recomendada para UI): mock en memoria → `VITE_ENABLE_MOCK_API=true`.
- Opción B (integración real): backend en `http://localhost:8080` (`curl -i http://localhost:8080/api/v1/health`) y `.env` con `VITE_API_BASE_URL=http://localhost:8080`.
- Para la Opción B se necesita una cotización aceptada entre un cliente y un profesional (flujo US 4B + US 9).

## 2. Comandos

```bash
# Typecheck estricto y lint
npm run typecheck
npm run lint

# Suites relacionadas
npm run test src/services/chatService.test.ts
npm run test src/services/chatService.mock.test.ts
npm run test src/hooks/useChat.test.ts
npm run test src/pages/ChatPage.test.tsx
npm run test src/components/layout/DashboardLayout.test.tsx

# Suite completa
npm run test

# Dev server (puerto 4173)
npm run dev
# o sin backend:
VITE_ENABLE_MOCK_API=true npm run dev
```

## 3. Validación manual — Mock

1. `VITE_ENABLE_MOCK_API=true npm run dev` y abrir `http://localhost:4173/`.
2. Iniciar sesión como `CLIENT` (o `PROFESSIONAL`).
3. Verificar que la barra lateral muestra el ítem **Chats** y que al hacer click navega a `/chat`.
4. En la bandeja comprobar: contraparte, título del trabajo, vista previa y marca de imagen en el último mensaje.
5. Abrir una conversación (`/chat?conversation=1`):
   - Enviar texto con una dirección y un link de mapa; confirmar que el link abre en pestaña nueva.
   - Adjuntar un `.jpg`/`.png` de menos de 5 MB; confirmar burbuja de imagen y ampliación en lightbox (cierre con Escape).
   - Intentar adjuntar un `.gif` y un archivo de más de 5 MB; confirmar mensajes de error y que no se envía nada.
   - Enviar un mensaje vacío; confirmar que no se envía.
6. Refresco automático: abrir la misma conversación en otra pestaña/sesión y confirmar que un mensaje nuevo aparece en ≤ 5 s sin recargar.
7. Modo solo lectura: usar la conversación mock marcada como finalizada; confirmar aviso "el chat es de solo lectura", controles deshabilitados e historial visible.

## 4. Validación manual — Backend real

1. Levantar backend y frontend (`npm run dev`), iniciar sesión como Cliente con cotización aceptada.
2. Abrir el chat desde `ClientQuotationCard` o desde el ítem **Chats**; confirmar que la conversación corresponde al trabajo contratado.
3. Enviar texto y una imagen válida; verificar en la sesión del Profesional (otro navegador/incógnito) que ambos mensajes aparecen en ≤ 5 s.
4. Intentar enviar una imagen > 5 MB: el backend responde 413; la UI debe mostrar el mensaje del servidor.
5. Intentar un archivo con extensión válida pero contenido inválido: el backend responde 415; la UI debe mostrar el mensaje del servidor.
6. Cancelar/finalizar la contratación (flujo US 18 u operación equivalente) y reintentar enviar: el backend responde 409; la UI pasa a solo lectura y conserva el historial.
7. Acceder con una cuenta ajena a `/chat?conversation=<id>`: debe mostrarse "La conversación no existe o no participás de ella." sin filtrar datos.
8. Cerrar sesión y abrir `/chat`: debe redirigir al login.

## 5. Resultados esperados

| Escenario | Resultado |
| --- | --- |
| Mensaje de texto enviado | Visible para ambas partes, con autor y hora; refresco ≤ 5 s |
| Imagen válida (≤ 5 MB, jpg/jpeg/png) | Burbuja con miniatura y lightbox funcional |
| Imagen inválida o > 5 MB | Rechazo con mensaje claro; sin mensaje creado |
| Indicación de ubicación / link de mapa | Texto íntegro y enlace clickeable en pestaña nueva |
| Conversación de trabajo finalizado/cancelado | Historial legible; composer deshabilitado con aviso |
| Usuario no participante | Mensaje de conversación no disponible; sin datos del trabajo |
| Backend caído | Error de red con opción "Reintentar"; sin pérdida del borrador |

## 6. Referencias

- Contrato de servicio y UI: [contracts/chat-frontend-contract.md](./contracts/chat-frontend-contract.md)
- Modelo de datos y validaciones: [data-model.md](./data-model.md)
- Requisitos y criterios: [spec.md](./spec.md)
- Contrato del backend: `Backend_AlToque/specs/016-chat-tiempo-real/contracts/chat-api.yaml`
