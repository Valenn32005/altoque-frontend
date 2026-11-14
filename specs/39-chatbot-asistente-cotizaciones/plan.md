# Implementation Plan: Chatbot Asistente Contextual de Cotizaciones (US-39)

**Branch**: `39-chatbot-asistente-cotizaciones` | **Date**: 2026-11-14 | **Status**: Planned

## Summary
Implementar en el frontend de AlToque el asistente contextual de cotizaciones para clientes dentro del detalle de sus solicitudes abiertas. La solución comprende tipados TypeScript estrictos, servicio de integración con la API REST (`POST /api/v1/clients/me/service-requests/{requestId}/assistant/chat`), custom hook de manejo de estado en memoria efímera sin persistencia, componentes atómicos (`QuotationCard`, `ChatMessage`, `TypingIndicator`, `ChatInput`), orquestador (`AssistantChatWidget`) y disparador condicional (`AssistantChatTrigger`), con cobertura total de tests unitarios y respeto estricto de la arquitectura y la constitución del proyecto.

---

## Technical Context
- **Framework & Stack**: React 19, TypeScript 5 (strict mode), Vite 8, Tailwind CSS, Axios 1.x, Vitest + React Testing Library.
- **Base Paths & Styling**: Tokens de diseño del proyecto (`brand-*`, fuentes `Poppins` y `Figtree`), iconos con `lucide-react`.
- **Role & Auth**: `AuthContext` provee el usuario actual con `user.role === 'CLIENT'`. El token JWT viaja como Bearer mediante `apiClient`.
- **No Persistence**: El historial conversacional se almacena únicamente en memoria React local durante la visualización del widget y se reinicia al cerrar la sesión o ventana.

---

## Constitution Check
- [x] **Principio I (Component & Service Separation)**: Ningún componente ejecutará peticiones HTTP directamente. Todas las interacciones pasan por `assistantChatService.ts`, consumido por `useAssistantChat`.
- [x] **Principio II (Strict Type Safety & Backend DTO Parity)**: Tipado estricto en `src/types/assistantChat.ts` sin uso de `any`.
- [x] **Principio III (Client-Side Validation)**: El input de chat valida que no se envíen mensajes vacíos o con solo espacios. Se bloquea el doble envío durante `isProcessing`.
- [x] **Principio IV (Environment-Driven Configuration)**: Consumo de la base URL provista por `apiClient` / variables `VITE_API_BASE_URL`.
- [x] **Principio V (Developer Experience & Local Readiness)**: Ejecución y verificación local mediante `npm run dev`, `npm run typecheck`, `npm run lint` y `npm run test`.
- [x] **Principio VI (Visual Fidelity & UI Reference Compliance)**: Reutilización de tokens `brand-*`, tipografías y estilos consistentes con el diseño de AlToque.

---

## Step-by-Step Implementation Plan

### Step 1: TypeScript Types (`src/types/assistantChat.ts` & test)
1. Definir interfaces inmutables y tipos:
   - `MessageStatus` (`'sending' | 'delivered' | 'error'`).
   - `AssistantChatRole` (`'user' | 'assistant'`).
   - `QuotationCardItem`: `{ quotationId: number; professionalName: string; amount: number; estimatedDays: number; rating: number; hasDocumentation: boolean }`.
   - `HistoryMessageItem`: `{ role: AssistantChatRole; content: string }`.
   - `AssistantChatPayload`: `{ message: string; conversationHistory: readonly HistoryMessageItem[] }`.
   - `AssistantChatResponse`: `{ reply: string; quotationCards?: readonly QuotationCardItem[] }`.
   - `AssistantChatMessage`: `{ id: string; role: AssistantChatRole; content: string; status: MessageStatus; quotationCards?: readonly QuotationCardItem[]; timestamp: number; errorMessage?: string }`.
   - `AssistantChatApiError` clase personalizada de error.
2. Crear archivo de test/validación `src/types/assistantChat.test.ts`.

### Step 2: API Service & Mock (`src/services/assistantChatService.ts`)
1. Implementar `assistantChatServiceReal`:
   - Endpoint: `POST /api/v1/clients/me/service-requests/${requestId}/assistant/chat`.
   - Envío de payload `{ message, conversationHistory }`.
   - Manejo de respuestas 200, 400, 401/403, 500, 503 con `AssistantChatApiError`.
2. Implementar `assistantChatService.mock.ts` para modo mock cuando `VITE_ENABLE_MOCK_API === 'true'`.
3. Exportar `assistantChatService` condicional.
4. Crear tests unitarios en `src/services/assistantChatService.test.ts` cubriendo éxito, fallback sin tarjetas, error 503, validación de parámetros y sesión expirada.

### Step 3: Custom Hook `useAssistantChat` (`src/hooks/useAssistantChat.ts`)
1. Implementar hook `useAssistantChat(requestId: number)`:
   - Estado: `messages: AssistantChatMessage[]`, `isProcessing: boolean`, `error: string | null`.
   - Manejo de `sendMessage(text: string)`:
     - Prevenir si `isProcessing` es true o `text.trim()` está vacío.
     - Añadir mensaje de usuario optimista con estado `'sending'`.
     - Invocar `assistantChatService.sendMessage(requestId, payload)`.
     - En éxito: actualizar mensaje de usuario a `'delivered'`, insertar respuesta del asistente con sus `quotationCards` (si las tiene) y estado `'delivered'`.
     - En error: marcar mensaje de usuario como `'error'`, guardar mensaje de error en estado.
   - Manejo de `retryLastMessage()`:
     - Localizar último mensaje fallido y reintentar su envío con el historial anterior.
   - Manejo de `resetChat()`:
     - Limpiar estado de mensajes y errores a vacío.
2. Crear tests exhaustivos en `src/hooks/useAssistantChat.test.ts`:
   - Envío exitoso e incorporación al historial.
   - Bloqueo de doble envío mientras `isProcessing` es true.
   - Manejo de fallo 503 con activación de estado de error.
   - Reintento exitoso del último mensaje fallido conservando el historial previo.
   - Limpieza al ejecutar `resetChat()`.

### Step 4: Componente `QuotationCard` (`src/components/assistant/QuotationCard.tsx`)
1. Diseñar tarjeta compacta reutilizable:
   - Muestra: `professionalName`, monto formateado en moneda local, días estimados de trabajo, rating con icono de estrella y badge de documentación verificada ("Documentación verificada" / "Sin documentación").
   - Botón de acción "Ver detalle de cotización" con navegación hacia la cotización (`clientQuotationDetailPath` o callback `onSelectQuotation`).
2. Crear test unitario en `src/components/assistant/QuotationCard.test.tsx`:
   - Renderizado correcto de datos, badge condicional según `hasDocumentation` y disparo de acción de navegación.

### Step 5: Componente `ChatMessage` (`src/components/assistant/ChatMessage.tsx`)
1. Diseñar burbuja de mensaje:
   - Rol `user`: alineación a la derecha, color destacado (`bg-brand-blue` o `bg-brand-ink`, texto blanco).
   - Rol `assistant`: alineación a la izquierda con avatar del asistente, fondo suave (`bg-brand-ice` o `bg-slate-100`), texto oscuro.
   - Renderizado opcional de `QuotationCard` si el mensaje contiene `quotationCards`.
   - Estado `error`: badge de advertencia y botón interactivo "Reintentar".
2. Crear test unitario en `src/components/assistant/ChatMessage.test.tsx`.

### Step 6: Componente `TypingIndicator` (`src/components/assistant/TypingIndicator.tsx`)
1. Implementar indicador visual sutil de 3 puntos animados con Tailwind (`animate-bounce`).
2. Crear test en `src/components/assistant/TypingIndicator.test.tsx` verificando renderizado y atributos ARIA de accesibilidad.

### Step 7: Componente `ChatInput` (`src/components/assistant/ChatInput.tsx`)
1. Implementar input:
   - `textarea` o input de texto con auto-focus opcional.
   - Enviar al presionar el botón de envío o tecla `Enter` (sin `Shift`).
   - `Shift + Enter` inserta salto de línea sin enviar.
   - Botón de enviar deshabilitado si el texto tras `trim()` está vacío o si `isProcessing` es true.
2. Crear test unitario en `src/components/assistant/ChatInput.test.tsx`:
   - Bloqueo al enviar vacío o solo espacios.
   - Envío con click y con tecla Enter.
   - Soporte multilínea con Shift+Enter.
   - Deshabilitación reactiva durante `isProcessing`.

### Step 8: Componente `AssistantChatWidget` (`src/components/assistant/AssistantChatWidget.tsx`)
1. Implementar contenedor principal:
   - Panel emergente / drawer accesible con encabezado (título "Asistente de Cotizaciones", badge de estado y botón cerrar con icono `X`).
   - Zona central con scroll automático al último mensaje.
   - Renderizado del hilo de conversación con `ChatMessage`.
   - Muestra de `TypingIndicator` cuando `isProcessing` esté activo.
   - Banner de error con opción "Reintentar" ante fallos.
   - Pie de página con `ChatInput`.
   - Al invocar el cierre: ejecuta `resetChat()` para reiniciar el historial local en memoria.
2. Crear test unitario en `src/components/assistant/AssistantChatWidget.test.tsx`.

### Step 9: Componente `AssistantChatTrigger` (`src/components/assistant/AssistantChatTrigger.tsx`)
1. Implementar botón flotante o botón contextual:
   - Control de visibilidad: renderiza `null` si `user?.role !== 'CLIENT'` o si `quotationsCount <= 0`.
   - Al hacer click: abre el widget.
2. Crear test unitario en `src/components/assistant/AssistantChatTrigger.test.tsx`.

### Step 10: Integración en Vistas de Solicitud y Cotizaciones
1. Integrar el trigger y widget en:
   - `src/pages/ClientSolicitudDetailPage.tsx`: en el detalle de la solicitud.
   - `src/pages/ClientQuotationsPage.tsx`: en la pantalla de revisión y comparación de cotizaciones.
2. Verificar que los tests existentes de ambas páginas sigan pasando y agregar pruebas de interacción con el asistente.

---

## Verification Plan
1. **Lint & Formato**:
   ```bash
   npm run lint
   ```
2. **Chequeo de Tipos**:
   ```bash
   npm run typecheck
   ```
3. **Tests Unitarios**:
   ```bash
   npm run test -- src/types/assistantChat.test.ts src/services/assistantChatService.test.ts src/hooks/useAssistantChat.test.ts src/components/assistant/
   npm run test
   ```
