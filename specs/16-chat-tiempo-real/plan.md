# Implementation Plan: US 16 — Chat en Tiempo Real entre Cliente y Profesional

**Branch**: `feature/us-16-chat` | **Date**: 2026-11-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/16-chat-tiempo-real/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

Extender el chat interno existente (US 9: bandeja + thread de texto con polling) para cubrir los criterios de US 16: envío de imágenes de la falla (`.jpg`, `.jpeg`, `.png`, máximo 5 MB) con validación previa y visualización ampliable, indicaciones de ubicación como texto con enlaces a mapas clickeables, refresco automático de la conversación, modo solo lectura cuando la contratación finalizó o fue cancelada, y accesos de navegación a los chats. El backend ya expone el contrato completo (`ChatController` + `specs/016-chat-tiempo-real/contracts/chat-api.yaml`): listado de conversaciones, historial, `POST /messages` (texto) y `POST /messages/images` (multipart). El trabajo es exclusivamente frontend: tipos DTO, servicio, hooks, componentes y tests.

## Technical Context

**Language/Version**: TypeScript 5 (strict, `noImplicitAny`, `strictNullChecks`, `useUnknownInCatchVariables`)

**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React

**Storage**: N/A en frontend; las imágenes se sirven desde la URL pública `/media/{storageKey}` del backend y se normalizan con `toMediaSrc`

**Testing**: Vitest 5 + jsdom + React Testing Library (`src/test/setup.ts`, globals habilitados)

**Target Platform**: Web SPA (navegadores modernos), servida por Vite en dev (`:4173`) y Nginx en Docker

**Project Type**: Web application (frontend SPA consumiendo API REST)

**Performance Goals**: mensajes nuevos visibles ≤ 5 s (polling de 5 s en thread, 30 s en bandeja); historial de 200 mensajes renderizado < 2 s; subida de imágenes ≤ 5 MB sin bloquear la UI

**Constraints**: validación cliente de formato/tamaño antes de enviar; errores 409/413/415 mapeados a mensajes claros; sin WebSocket/SSE (el backend solo ofrece REST); respetar tokens de diseño AlToque

**Scale/Scope**: conversaciones 1:1 por trabajo contratado; 2 rutas existentes (`/chat` y `/chat?conversation=:id`); 1 página, 3–4 componentes de chat, 2 hooks, 1 servicio

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumplimiento | Evidencia |
| --- | --- | --- |
| I. Component & Service Separation (NON-NEGOTIABLE) | PASA | Las llamadas HTTP quedan en `src/services/chatService.ts`; la orquestación en `src/hooks/useChat.ts`; `ChatPage` y componentes solo renderizan y capturan eventos. |
| II. Strict Type Safety & Backend DTO Parity (NON-NEGOTIABLE) | PASA | Se extienden `ChatMessage` (`type`, `attachment`) y `ConversationSummary` (`lastMessageType`) con type guards, en paridad con `ConversationMessageDTO`, `ChatAttachmentDTO` y `ConversationSummaryDTO`. Sin `any`. |
| III. Client-Side Form & State Validation (NON-NEGOTIABLE) | PASA | Nueva validación de imágenes en `src/utils/chatValidation.ts` (extensión, MIME, 0 bytes, ≤ 5 MB) ejecutada antes del POST; el rechazo del servidor se refleja como error de UI. |
| IV. Environment-Driven Configuration (12-Factor App) | PASA | Se reutiliza `apiClient` con `VITE_API_BASE_URL` y `toMediaSrc`; no se hardcodean URLs. `VITE_ENABLE_MOCK_API` selecciona el servicio mock. |
| V. Developer Experience & Local Readiness | PASA | Sin dependencias nuevas; `npm run dev`/`test`/`typecheck`/`lint` existentes. Se agrega `chatService.mock.ts` para correr sin backend. |
| VI. Visual Fidelity & UI Reference Compliance (NON-NEGOTIABLE) | PASA | Se reutilizan `DashboardLayout`, tokens `brand-*`, tipografías `font-heading`/Figtree y patrones de burbujas/diálogos ya presentes en `ChatPage` y `PortfolioPhotosDialog`. |

**Post-design re-check (Phase 1)**: sin violaciones. No se requiere Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/16-chat-tiempo-real/
├── plan.md              # Este archivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/           # Fase 1
│   └── chat-frontend-contract.md
├── checklists/
│   └── requirements.md
├── spec.md
└── tasks.md             # Fase 2 (/speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── constants/
│   └── routes.ts                     # (existente) CHAT_PATH, chatConversationPath
├── types/
│   └── chat.ts                       # EXTENDER: MessageType, ChatAttachment, lastMessageType, guards, códigos de error 409/413/415
├── utils/
│   ├── chatValidation.ts             # NUEVO: validateChatImage(file) + formateo de tamaño
│   └── mediaUrl.ts                   # (existente) toMediaSrc
├── services/
│   ├── chatService.ts                # EXTENDER: sendImage, mapeo de errores, selección real/mock
│   └── chatService.mock.ts           # NUEVO: mock en memoria con imágenes y modo lectura
├── hooks/
│   └── useChat.ts                    # EXTENDER: sendImage, isUploading, readOnly, merge de polling sin duplicados
├── components/
│   ├── chat/
│   │   ├── ChatMessageBubble.tsx     # NUEVO: texto con links + imagen + hora
│   │   ├── ChatImageLightbox.tsx     # NUEVO: ampliación de imagen
│   │   ├── ChatComposer.tsx          # NUEVO: texto + adjuntar imagen + validación + estados
│   │   └── ChatConversationList.tsx  # NUEVO (extraído de ChatPage): bandeja y estados
│   └── layout/
│       └── DashboardLayout.tsx       # EXTENDER: ítem "Chats" (MessageCircle) para CLIENT y PROFESSIONAL
├── pages/
│   └── ChatPage.tsx                  # EXTENDER: usa los componentes nuevos, modo solo lectura y refresco
└── test/
    └── setup.ts                      # (existente) createObjectURL/revokeObjectURL mockeados
```

**Structure Decision**: Aplicación web de un solo proyecto. Se mantiene la estructura existente `pages/ + components/ + hooks/ + services/ + types/ + utils/` y se agrupa la UI específica del chat en `src/components/chat/` (hoy todo vive en `ChatPage.tsx`, que quedaría demasiado grande). Las rutas y la integración de navegación ya existen y solo se amplían.

## Complexity Tracking

> No hay violaciones constitucionales que justificar.
