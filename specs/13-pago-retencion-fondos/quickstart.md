# Quickstart: Validación de US 13 — Pago y Retención de Fondos

Guía de verificación funcional y escenarios ejecutables de extremo a extremo para la US 13 en el frontend.

---

## 1. Prerrequisitos de Ejecución

1. **Dependencias y Entorno**:
   ```bash
   npm install
   cp .env.example .env
   ```
2. **Modo Mock (desarrollo autónomo)**:
   Asegurar en `.env`:
   ```bash
   VITE_ENABLE_MOCK_API=true
   ```
   *(Permite verificar todo el circuito sin requerir el backend levantado)*.
3. **Modo Real (integración)**:
   Asegurar el backend corriendo en `http://localhost:8080` con la rama `feature/us-13-pago-retencion-fondos` (que incluye el commit `17cc370` con `paymentId`).

---

## 2. Escenarios de Validación Funcional

### Escenario 1: Flujo de Contratación y Pago Atómico del Cliente
1. Iniciar sesión como Cliente (`cliente@altoque.com`).
2. Navegar a una solicitud propia con cotizaciones recibidas (`/solicitudes/:id/presupuestos`).
3. Hacer clic en "Contratar" en una cotización.
4. **Verificación visual del diálogo**:
   - Título "Confirmar contratación y pago".
   - Aviso destacado "Entorno de pruebas".
   - Opciones: `APRO` (aprobado), `FUND` (sin fondos), `OTHE` (rechazo emisor), `WALLET` (billetera virtual).
   - Monto formateado en moneda local (ej. `$ 15.000,00`).
5. **Prueba de Rechazo**:
   - Elegir `FUND` y presionar "Aceptar y pagar".
   - El botón se bloquea durante el envío.
   - Responde 402: se muestra mensaje de fondos insuficientes y se regenera la clave de idempotencia.
6. **Prueba de Aprobación**:
   - Elegir `APRO` y presionar "Aceptar y pagar".
   - Responde 200: se cierra el modal, la solicitud pasa a estado `HIRED` ("Con cotización aceptada") y aparece el banner de éxito con número de comprobante `AT-AAAA-NNNNNN`.
   - Botón "Ir al chat" conduce a `/chat?conversation=:id`.
   - Botón "Ver comprobante" conduce a `/mis-pagos/:id`.

### Escenario 2: Historial y Descarga de Comprobante PDF
1. Desde el menú de usuario del `DashboardLayout`, hacer clic en "Mis pagos" (`/mis-pagos`).
2. Verificar la tabla paginada con fecha, profesional, servicio, monto bruto y estado.
3. Hacer clic en "Ver detalle" o en una fila para ir a `/mis-pagos/:id`.
4. Verificar la línea de tiempo del pago y que NO se exhiban comisiones ni montos netos.
5. Presionar "Descargar comprobante PDF":
   - El botón indica "Descargando comprobante...".
   - Se inicia la descarga del archivo `comprobante-AT-AAAA-NNNNNN.pdf`.

### Escenario 3: Ventana de 48 hs y Reclamo Deshabilitado
1. Acceder al detalle de una solicitud en estado `COMPLETED` que tenga un pago asociado en `PENDING_RELEASE` (`/solicitudes/:id`).
2. En el panel lateral `SolicitudConfirmationPanel`:
   - Se visualiza la cuenta regresiva de la ventana de 48 hs de revisión basada en `releaseDueAt`.
   - El botón "Iniciar reclamo" se encuentra deshabilitado con el texto "Próximamente".

### Escenario 4: Vinculación de Cuenta Bancaria del Profesional
1. Iniciar sesión como Profesional (`profesional@altoque.com`).
2. Navegar a `/mi-cuenta-bancaria` (o desde el enlace en la campanita si recibió `PAYMENT_BANK_ACCOUNT_REQUIRED`).
3. Si no tiene cuenta (204), se muestra el formulario de alta.
4. Probar validaciones de cliente:
   - CUIT inválido (ej. `20-11111111-1`) -> muestra error de dígito verificador antes de enviar.
   - CBU con 20 dígitos -> muestra error de longitud exacta (22 dígitos).
5. Ingresar datos válidos y guardar:
   - Muestra confirmación y el CUIT enmascarado `20-******45-3`.
   - Si había liquidaciones pendientes, informa cuántas se transfirieron (`transferredPendingCount`).

### Escenario 5: Consulta de Liquidaciones del Profesional
1. Navegar a `/mis-liquidaciones`.
2. Verificar que la pantalla use colores del rol profesional (azul de marca, sin verde de marca como identidad).
3. Verificar el desglose de monto bruto, tasa de comisión (10%), monto de comisión y neto resultante.
4. Si hay liquidaciones `PENDING_TRANSFER`, se observa el banner invitando a registrar la cuenta bancaria.

---

## 3. Comandos de Verificación Automatizada

```bash
# Verificación estática de tipos
npm run typecheck

# Verificación de linter
npm run lint

# Ejecución de la suite completa de tests
npm test -- --run

# Verificación de build de producción
npm run build
```
