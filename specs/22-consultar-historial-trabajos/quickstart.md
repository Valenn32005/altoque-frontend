# Quickstart: US 22 — Consultar Historial de Trabajos y Liquidaciones

**Feature**: `22-consultar-historial-trabajos` | **Date**: 2026-11-13

Esta guía detalla los escenarios de validación interactivos y automatizados para verificar la correcta implementación del Historial de Trabajos y Liquidación de Servicios.

---

## 1. Prerrequisitos

- Node.js 18+ (o Docker con `node:20-alpine`)
- Dependencias instaladas: `npm install`
- Servidor de desarrollo Vite: `npm run dev` (disponible en `http://localhost:4173/`)

---

## 2. Validación Automatizada (Tests)

Ejecutar la suite completa de pruebas unitarias y de integración de la feature:

```bash
# Ejecutar tests del servicio y mock
npm run test -- src/services/workHistoryService.test.ts
npm run test -- src/services/workHistoryService.mock.test.ts

# Ejecutar tests de hooks
npm run test -- src/hooks/useWorkHistory.test.ts

# Ejecutar tests de páginas y componentes
npm run test -- src/pages/ProfessionalWorkHistoryPage.test.tsx
npm run test -- src/pages/WorkSettlementDetailPage.test.tsx

# Verificación de tipos estricta y linter
npm run typecheck
npm run lint
```

---

## 3. Escenarios de Validación Manual (Con Mock API Activo)

Asegurarse de tener `VITE_ENABLE_MOCK_API=true` en `.env` (o variable de entorno):

### Escenario 1: Navegación y Conmutación de Pestañas
1. Iniciar sesión con un usuario con rol Profesional (o utilizar sesión simulada).
2. Navegar a `/mis-trabajos` desde la barra lateral o URL directa.
3. Verificar que se renderizan las pestañas "En curso (2)" y "Completados (3)".
4. Hacer clic en "Completados (3)":
   - Se debe actualizar la lista inmediatamente mostrando los 3 trabajos completados (`#SRV-2045`, `#SRV-2038`, `#SRV-2029`).
5. Volver a hacer clic en "En curso (2)":
   - Se muestran los trabajos `#SRV-2072` y `#SRV-2080`.

### Escenario 2: Filtrado por Período de Tiempo
1. En `/mis-trabajos`, hacer clic en "Cambiar período" en la barra superior.
2. Seleccionar "Rango personalizado":
   - Ingresar fecha Desde: `01/10/2026` y Hasta: `31/10/2026`.
   - Presionar "Aplicar período".
3. Verificar que la vista transiciona al estado vacío:
   - Título: "No hay trabajos en este período".
   - Texto: "No encontramos trabajos completados entre el 1 y el 31 de octubre de 2026."
   - Panel lateral: "Tus filtros están activos: Estado: Completados, Período: 1 oct – 31 oct 2026".
4. Hacer clic en "Restablecer este mes":
   - El período se restablece a noviembre 2026 y la lista vuelve a exhibir los trabajos.

### Escenario 3: Consulta de Liquidación de Trabajo Completado (con visita técnica)
1. En la pestaña "Completados", ubicar el trabajo `#SRV-2045` ("Cambio de válvula de agua").
2. Hacer clic en "Ver liquidación →".
3. Verificar la pantalla `/mis-trabajos/2045/liquidacion`:
   - Hero card: "TOTAL COBRADO POR EL SERVICIO: $ 60.000", badge `✓ Servicio completado · Importes cobrados`.
   - Desglose: Visita técnica `$ 8.000` y Monto cobrado al concluir `$ 52.000`.
   - Sidebar: Contexto de Ana López, fecha 10 nov 2026, nota informativa de liquidación por servicio.
4. Hacer clic en "Volver al historial":
   - Se regresa a `/mis-trabajos` conservando la pestaña "Completados".

### Escenario 4: Consulta de Liquidación de Trabajo En Curso
1. En la pestaña "En curso", ubicar el trabajo `#SRV-2072` ("Instalación de grifería").
2. Hacer clic en "Ver liquidación →".
3. Verificar la pantalla `/mis-trabajos/2072/liquidacion`:
   - Hero card: "TOTAL COBRADO HASTA EL MOMENTO: $ 8.000", badge `• En curso · Aún no hay cobro de cierre`.
   - Desglose: Visita técnica `$ 8.000` y Monto cobrado al concluir `"Pendiente de finalización"`.
4. Probar con trabajo `#SRV-2080` ("Revisión de calefón"):
   - Total hasta el momento: `$ 0`.
   - Visita técnica: `$ 0` ("No aplicó una visita técnica arancelada.").
   - Monto al concluir: `"Pendiente de finalización"`.

### Escenario 5: Manejo de Errores de Red
1. Simular desconexión o respuesta 500 del servicio al consultar el historial.
2. Verificar que se renderiza la vista de error: "No pudimos cargar tu historial" con el botón "Reintentar".
3. Al pulsar "Reintentar", se reintenta la carga sin perder la configuración de filtros seleccionada.
