# Quickstart & Verification Guide: Chatbot Asistente Contextual de Cotizaciones (US-39)

## Objetivos
Proporcionar una guía rápida de validación local y pruebas automatizadas para comprobar el correcto funcionamiento del asistente de cotizaciones.

---

## 1. Validación de Tipos y Compilación
Ejecutar typecheck para asegurar cero errores de tipos TypeScript:
```bash
npm run typecheck
```

## 2. Ejecución de Tests Unitarios
Ejecutar los tests unitarios correspondientes a los servicios, hooks y componentes creados:
```bash
# Ejecutar tests del servicio
npm run test -- src/services/assistantChatService.test.ts

# Ejecutar tests del hook
npm run test -- src/hooks/useAssistantChat.test.ts

# Ejecutar tests de los componentes
npm run test -- src/components/assistant/QuotationCard.test.tsx
npm run test -- src/components/assistant/ChatMessage.test.tsx
npm run test -- src/components/assistant/ChatInput.test.tsx
npm run test -- src/components/assistant/AssistantChatWidget.test.tsx
npm run test -- src/components/assistant/AssistantChatTrigger.test.tsx
```

## 3. Verificación de Linteo y Estilo
```bash
npm run lint
```

## 4. Escenario de Verificación en Entorno Local (UI Flow)
1. Iniciar la aplicación con `npm run dev`.
2. Iniciar sesión como usuario Cliente (`CLIENT`).
3. Navegar a una solicitud abierta con cotizaciones recibidas (ej. `/solicitudes/1/presupuestos`).
4. Verificar que se muestra el botón / trigger "Asistente de Cotizaciones".
5. Hacer clic en el trigger:
   - Se abre el widget de chat con estado inicial limpio y campo de entrada enfocado.
6. Enviar mensaje "Recomendame la opción más económica":
   - El mensaje se agrega en el hilo a la derecha (burbuja de usuario).
   - El input y el botón se deshabilitan.
   - Se muestra el indicador visual de escritura (TypingIndicator).
   - Llega la respuesta del asistente con su texto y una o más `QuotationCards`.
   - Cada tarjeta muestra nombre del profesional, precio, días, calificación y badge de documentación.
   - Al hacer clic en "Ver detalle de cotización", navega a la cotización correspondiente.
7. Simular error de red (o respuesta 503):
   - Se muestra mensaje de error con botón "Reintentar".
   - Al tocar "Reintentar", se reenvía el mensaje previo con el historial acumulado.
8. Cerrar el widget y volver a abrirlo:
   - Se comprueba que el estado en memoria se reinició limpiamente.
