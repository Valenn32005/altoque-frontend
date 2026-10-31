# Quickstart Validation Guide: US 23 — Ver Mis Cotizaciones (Frontend)

Este documento describe los escenarios de verificación rápida y ejecución de pruebas para asegurar el correcto funcionamiento de la US 23 en el frontend.

## 1. Pruebas Automatizadas

Ejecutar las suites de pruebas unitarias y de integración relacionadas:

```bash
# Typecheck estricto
npm run typecheck

# Tests unitarios del servicio de cotizaciones y mocks
npm run test src/services/quotationService.test.ts
npm run test src/services/quotationService.mock.test.ts

# Tests de hooks de cotizaciones
npm run test src/hooks/useProfessionalQuotations.test.ts
npm run test src/hooks/useProfessionalQuotationDetail.test.ts

# Tests de componentes y página
npm run test src/pages/ProfessionalQuotationsPage.test.tsx
```

## 2. Validación Manual en Modo Mock

1. Iniciar el entorno de desarrollo con API Mock habilitada:
   ```bash
   VITE_ENABLE_MOCK_API=true npm run dev
   ```
2. Acceder a `http://localhost:4173/`.
3. Iniciar sesión como usuario con rol `PROFESSIONAL`.
4. Navegar a `http://localhost:4173/mis-cotizaciones` (o mediante el nuevo icono en la barra lateral o menú de usuario).
5. Validar:
   - Visualización de la lista de cotizaciones con badges de estado (`Enviada`, `Aceptada`, `Rechazada`, `Cancelada`).
   - Filtrar por estado utilizando los tabs/filtros y comprobar que la lista se actualiza al instante.
   - Probar el estado vacío seleccionando un filtro sin elementos.
   - Abrir el detalle de una cotización y comprobar notas, tiempo estimado y desglose de la solicitud.
   - Hacer clic en "Ver solicitud" y comprobar redirección a `/solicitudes/:id`.
