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

### Escenario 1: Flujo de Contratación y Pago Atómico del Cliente (página de pago)
1. Iniciar sesión como Cliente (`cliente@altoque.com`).
2. Navegar a una solicitud propia con cotizaciones recibidas (`/solicitudes/:id/presupuestos`).
3. Hacer clic en "Contratar" en una cotización: se navega a la página de pago (`/solicitudes/:id/presupuestos/:quotationId/pago`), no se abre un modal.
4. **Verificación visual de la página** (dos columnas; en 991 px o menos, una sola columna con el resumen arriba):
   - Encabezado con "← Volver", "{profesional} › Pago" y el título "Contratar y pagar".
   - Aviso destacado "Entorno de pruebas".
   - Columna izquierda "Medio de pago": tarjetas seleccionables "Tarjeta de crédito/débito" y "Billetera virtual" (borde y fondo verdes al elegir).
   - Columna derecha "Detalle del pago": servicio, profesional, monto formateado (ej. `$ 15.000,00`), "Total a pagar ahora", la leyenda de retención y el aviso de cotizaciones que pasarán a "Rechazadas".
   - Ningún elemento azul.
5. **Formulario de tarjeta**:
   - Escribir número, vencimiento, titular y CVV: la tarjeta visual se actualiza y agrupa el número de a 4 dígitos.
   - Salir de un campo vacío o inválido muestra el error debajo ("Requerido", "16 dígitos", "Formato MM/AA", "Mes inválido", "Tarjeta vencida", "Nombre muy corto", "3 dígitos").
   - Pulsar "Pagar con tarjeta de prueba →" con errores marca todos los campos y no envía nada.
   - En la pestaña Red de las herramientas del navegador, el POST a `accept-and-pay` lleva solo `paymentMethodCode` e `idempotencyKey`; en Almacenamiento no aparece ningún dato de tarjeta (ni en la URL).
6. **Prueba de Rechazo**:
   - Elegir el chip `FUND` (o `OTHE`) con el formulario válido y pulsar "Pagar con tarjeta de prueba →".
   - El botón se bloquea ("Procesando pago...").
   - Responde 402: se abre el modal de error con el mensaje de fondos insuficientes (o de rechazo del emisor) y se regenera la clave de idempotencia.
7. **Billetera virtual**:
   - Elegir "Billetera virtual": se carga `GET /api/v1/clients/me/wallet` y se muestra el saldo de la cuenta del cliente autenticado, el correo del cliente y el resumen del pago.
   - Usar una recarga rápida (`+$5.000`, `+$10.000` o `+$20.000`) o ingresar otro monto válido. El balance visible debe coincidir con el que devuelve `POST /api/v1/clients/me/wallet/topups`.
   - Si el saldo no alcanza, verificar el aviso de saldo insuficiente y que el pago esté deshabilitado. Tras recargar, el saldo debe provenir de la respuesta del backend.
   - "← Volver a los medios de pago" regresa al paso anterior; con saldo suficiente, "Pagar con billetera virtual" envía solo `WALLET` e `idempotencyKey`.
8. **Prueba de Aprobación**:
   - Elegir el chip `APRO` y pulsar "Pagar con tarjeta de prueba →".
   - Responde 200: se vuelve a la lista de cotizaciones, la solicitud pasa a estado `HIRED` ("Con cotización aceptada") y aparece el banner de éxito con número de comprobante `AT-AAAA-NNNNNN`.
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
