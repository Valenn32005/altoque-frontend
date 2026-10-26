# Quickstart: Validación de Configuración de Disponibilidad (US 21)

Esta guía detalla los pasos para validar end-to-end la funcionalidad de indicación de disponibilidad para trabajos urgentes.

---

## Prerrequisitos

1. **Entorno Node.js instalado** (v18+).
2. **Dependencias del proyecto instaladas**:
   ```bash
   npm install
   ```
3. **Servidor backend o mocks activos** con cuenta de usuario con rol `PROFESSIONAL`.

---

## Escenarios de Validación

### Escenario 1: Ejecución de Tests Automatizados

Ejecutar la suite de pruebas unitarias y de integración relacionadas con disponibilidad:

```bash
npm run test -- src/hooks/useProfessionalAvailability.test.ts src/pages/MiDisponibilidadPage.test.tsx
```

**Resultado esperado**:
- Todos los tests pasan (100% éxito).
- Cobertura de casos: carga inicial, activación, desactivación, rollback ante error y renderizado de avisos informativos.

---

### Escenario 2: Validación Visual y Funcional en el Navegador

1. Iniciar la aplicación en modo desarrollo:
   ```bash
   npm run dev
   ```
2. Iniciar sesión como Profesional (credenciales con rol `PROFESSIONAL`).
3. Navegar a la ruta:
   ```text
   http://localhost:5173/mi-disponibilidad
   ```
4. **Verificación Inicial (Desactivado - [US-21A.png](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/docs/ui-reference/US-21A.png))**:
   - Título: *"Mi disponibilidad"*.
   - Subtítulo: *"Configurá si querés recibir solicitudes urgentes."*.
   - Interruptor apagado.
   - Insignia: *"Inactivo · No recibís urgentes"*.
   - Avisos informativos visibles (callout azul y callout ámbar).
   - Sección *"Cómo funciona"* con sus 3 reglas.
5. **Acción de Activación (Activado - [US-21B.png](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/docs/ui-reference/US-21B.png))**:
   - Hacer click en el interruptor de *"Aceptar trabajos urgentes"*.
   - Verificar que el interruptor cambia a verde.
   - Verificar la aparición del banner verde superior:
     *"¡Listo, te activaste para trabajos urgentes! Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad."*
   - Verificar que la insignia cambia a *"Activo · Recibís urgentes"*.
6. **Persistencia tras recargar**:
   - Presionar `F5` (recargar página).
   - Verificar que el estado persiste en "Activo" con su banner e insignia correspondiente.
7. **Acción de Desactivación**:
   - Hacer click nuevamente en el interruptor.
   - Verificar que el interruptor se apaga, el banner verde desaparece y la insignia regresa a *"Inactivo · No recibís urgentes"*.

---

### Escenario 3: Manejo de Fallos de Red (Resiliencia y Rollback)

1. En las DevTools del navegador, activar el modo *Offline* en la pestaña *Network*.
2. Intentar cambiar la posición del interruptor.
3. **Resultado esperado**:
   - El interruptor revierte visualmente a su posición anterior (rollback).
   - La insignia se mantiene en el estado fidedigno previo.
   - Se muestra un mensaje de error notificando el problema de conexión.
