# Quickstart & Validation Guide: US 15 — Responder a Disputa Iniciada por un Cliente

**Feature**: US 15 — Responder a Disputa (Profesional)
**Date**: 2026-11-16
**Status**: Ready for Validation

Esta guía detalla los pasos de verificación manual y automatizada para asegurar el correcto funcionamiento de los flujos de respuesta a reclamos por parte del profesional.

---

## 1. Prerrequisitos y Configuración Local

1. Clonar y posicionarse en la rama: `git checkout us-15-responder-a-disputa`
2. Instalar dependencias si no se hizo recientemente: `npm install`
3. Iniciar el entorno de desarrollo con mocks habilitados:
   ```bash
   VITE_ENABLE_MOCK_API=true npm run dev
   ```
   (La aplicación estará disponible en `http://localhost:4173/`).

---

## 2. Escenarios de Validación Manual (End-to-End)

### Escenario 1: Vista de Notificación de Nueva Disputa (`US15 · 01`)
1. Iniciar sesión como Profesional (o con mock activo con rol `PROFESSIONAL`).
2. Acceder a la ruta de la disputa: `/profesional/disputas/87`.
3. **Verificaciones visuales**:
   - Título "Tenés una nueva disputa".
   - Tarjeta con badge "NUEVA NOTIFICACIÓN", descripción del cliente entre comillas y contador de evidencias de la clienta.
   - Tarjeta lateral con cronómetro de tiempo regresivo (ej. `71 : 59 : 12`), fecha de apertura y vencimiento.
   - Tarjeta "En disputa · #REC-0087" con monto retenido ("$ 45.000 retenidos hasta resolver") y badge "Pendiente de Liberación".
   - Bloque de advertencia inferior "Respondé dentro de las 72 h".
   - Botón habilitado "Responder disputa".
4. Hacer clic en "Responder disputa". Se debe redirigir a `/profesional/disputas/87/responder`.

---

### Escenario 2: Validación de Errores en Formulario (`US15 · 03`)
1. En `/profesional/disputas/87/responder`, intentar enviar el formulario vacío haciendo clic en "Enviar evidencias".
2. **Verificaciones**:
   - Banner superior rojo "Revisá tus evidencias: Hay campos que superan el límite y una foto no válida...".
   - Mensaje "0 fotos válidas. Adjuntá al menos una foto" en sección 2.
   - No se realiza ninguna petición de red y el botón permanece bloqueado.
3. Escribir más de 500 caracteres en el campo de descargo:
   - Se muestra mensaje "El texto ingresado supera el límite permitido. Reducí el descargo a un máximo de 500 caracteres" y el contador se resalta en rojo.
4. Intentar seleccionar una imagen mayor a 5 MB (o archivo inválido):
   - Se exhibe la tarjeta del archivo fallido en rojo con "El archivo supera los 5 MB".

---

### Escenario 3: Carga Válida y Envío Exitoso (`US15 · 02`, `04` y `05`)
1. Reducir el descargo a menos de 500 caracteres (ej. "Reemplacé el flexible y sellé la conexión...").
2. Adjuntar de 1 a 2 fotos válidas (ej. `antes_conexion.jpg` y `despues_conexion.jpg`).
3. Pegar texto de chat relevante o presionar "Adjuntar texto exportado (.txt)" con un archivo válido de menos de 1000 caracteres.
4. Constatar que el contador indica "2 de 10 fotos adjuntas · Podés agregar 8 más" y el botón "Enviar evidencias" se habilita.
5. Hacer clic en "Enviar evidencias".
6. **Verificaciones de pantalla de éxito (`US15 · 05`)**:
   - Título "Descargo enviado".
   - Tarjeta con check y "Recibimos tus evidencias" indicando fecha y hora.
   - Resumen del descargo, fotos adjuntas y registro de chat.
   - Tarjeta "Enviado a tiempo" y estado "En revisión por el mediador".
   - Botón "Ir a mis trabajos".

---

### Escenario 4: Plazo Vencido de 72 Horas (`US15 · 06`)
1. Acceder a una disputa cuyo plazo de 72 horas ya ha expirado (ej. `#REC-0099` con mock configurado en `isExpired: true`).
2. **Verificaciones**:
   - Título "El plazo de respuesta terminó".
   - Alerta roja "El envío está inhabilitado · No recibimos tu respuesta dentro de las 72 h. Ya no podés presentar evidencias...".
   - Bloque "En revisión automática / administrador".
   - Cronómetro lateral en `00 : 00 : 00` con badge "PLAZO VENCIDO".
   - Botón "Enviar evidencias" deshabilitado.
   - Botón secundario "Ir a mis trabajos" funcional.

---

## 3. Comandos de Verificación Automatizada

```bash
# 1. Linting
npm run lint

# 2. Typechecking estricto
npm run typecheck

# 3. Pruebas unitarias y de componentes
npm run test -- src/components/disputes/
npm run test -- src/pages/ProfessionalDispute
```
