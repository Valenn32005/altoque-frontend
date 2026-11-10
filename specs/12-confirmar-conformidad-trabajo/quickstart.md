# Quickstart & Validation Guide: US 12 — Confirmar Conformidad del Trabajo

**Branch**: `feature/us-12-conformidad-trabajo` | **Date**: 2026-11-09 | **Spec**: [specs/12-confirmar-conformidad-trabajo/spec.md](spec.md)

---

## 1. Prerequisites & Setup

1. **Variables de entorno**:
   Asegurar que `.env` contenga la configuración para desarrollo local (con backend o con mock API):
   ```bash
   cp .env.example .env
   ```
2. **Instalación de dependencias**:
   ```bash
   npm install
   ```
3. **Ejecución del servidor de desarrollo**:
   ```bash
   npm run dev
   # Disponible en http://localhost:4173/
   ```

---

## 2. Validation Scenarios

### Scenario 1: Visualización del Código de Confirmación (Vista `us12-1.png`)
1. Iniciar sesión con un usuario con rol `CLIENT`.
2. Navegar a `/solicitudes` y seleccionar una solicitud en estado contratado (`HIRED` / "Pendiente") con cotización aceptada.
3. Verificar que la URL sea `/solicitudes/:id`.
4. **Resultado esperado**:
   - Se muestra la columna izquierda con datos del servicio y la tarjeta "Cotización aceptada" ($185.000, 2 días, Martín Sosa, botón "Abrir chat").
   - En la columna derecha, tarjeta "Estado del trabajo" con badge "Pendiente".
   - Título "Código de confirmación", icono de ojo "Solo vos podés verlo", caja destacada verde clara con código numérico (ej. `739124`).
   - Texto instructivo: "Compartilo con el profesional solo cuando el trabajo esté terminado y estés conforme".
   - Tarjeta inferior "¿No estás conforme?" con botón "Iniciar reclamo".

---

### Scenario 2: Apertura y Validación del Modal de Reclamo (Vista `us12-2.png`)
1. En la vista de detalle de la solicitud contratada, hacer clic en el botón "Iniciar reclamo".
2. **Resultado esperado**:
   - Se abre el modal "Iniciar reclamo".
   - Contiene el subtítulo identificando al profesional ("Contanos qué pasó con el trabajo de Martín Sosa...").
   - Campo "Descripción del problema" con contador de caracteres (0/500).
   - Aviso informativo: "No compartas el código. Mientras la disputa esté abierta, el trabajo no podrá marcarse como realizado."
   - Botón "Cancelar" cierra el modal sin cambios.
   - El formulario valida que el texto no supere 500 caracteres.

---

### Scenario 3: Envío de Reclamo y Transición a Disputa (Vista `us12-3.png`)
1. En el modal "Iniciar reclamo", ingresar una descripción (ej. "El equipo pierde agua dentro del living...") y pulsar "Enviar reclamo".
2. **Resultado esperado**:
   - El botón entra en estado de envío ("Enviando reclamo...").
   - El modal se cierra tras la respuesta exitosa.
   - Aparece el banner superior verde: "Tu reclamo fue enviado. La solicitud está En disputa. Podés consultar tu reclamo desde el detalle."
   - El badge del estado cambia a "En disputa".
   - El panel del código se reemplaza por "Confirmación no disponible" con mensaje explicativo y caja gris deshabilitada ("Código de confirmación no disponible").
   - La sección inferior muestra la tarjeta "Tu reclamo" con el botón "Ver reclamo".

---

## 3. Automated Test Execution

Para validar la suite completa de pruebas unitarias y de integración de la funcionalidad:

```bash
# Ejecución de todos los tests de Vitest
npm run test

# Ejecución específica de los tests de US 12
npm run test -- src/pages/ClientSolicitudDetailPage.test.tsx src/components/solicitudes/SolicitudConfirmationPanel.test.tsx src/components/solicitudes/InitiateClaimDialog.test.tsx

# Verificación de tipos TypeScript estricto
npm run typecheck

# Verificación de linter ESLint
npm run lint
```
