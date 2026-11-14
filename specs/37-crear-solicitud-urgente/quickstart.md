# Quickstart: Validación de solicitud urgente (US 37)

**Feature**: `specs/37-crear-solicitud-urgente/spec.md`  
**Contrato**: [contracts/service-requests-urgent.md](contracts/service-requests-urgent.md)  
**Modelo de datos**: [data-model.md](data-model.md)

## Prerrequisitos

- Node 18+ y dependencias instaladas en `altoque_frontend` (`npm install`).
- Backend de AlToque disponible en `http://localhost:8080` con la rama `feature/us-37-Creacion-de-solicitudes-urgentes`.
- Un usuario con rol `CLIENT` autenticado (registro o login existente).
- Al menos un profesional de prueba verificado, activo, con `accepts_urgent=true`, del oficio a usar y con cobertura de la zona de la solicitud.
- Variables de entorno del frontend copiadas desde `.env.example` a `.env` (`VITE_API_BASE_URL=http://localhost:8080`, sin `VITE_ENABLE_MOCK_API` para la prueba integrada).

## Ejecución

```bash
cd altoque_frontend
npm run dev          # Vite en http://localhost:4173/
```

Verificación de calidad antes de cerrar:

```bash
npm run lint
npm run typecheck
npm run test
```

Pruebas puntuales del flujo:

```bash
npm run test -- src/pages/NewUrgentSolicitudPage.test.tsx
npm run test -- src/components/solicitudes/UrgentConditionsDialog.test.tsx
npm run test -- src/components/layout/DashboardLayout.test.tsx
npm run test -- src/services/solicitudService.test.ts
```

## Escenarios de validación end-to-end

### E1. Acceso dedicado desde el dashboard

1. Iniciar sesión como Cliente y abrir `/dashboard`.
2. Verificar que existen dos accesos distintos: "Crear solicitud urgente" (destacado, con acento rojo/ámbar) y "Publicar una solicitud" (convencional).
3. Hacer clic en "Crear solicitud urgente".

**Esperado**: se abre `/solicitudes/urgente` directamente, con el formulario en modo urgente y sin ningún checkbox para activar la urgencia.

### E2. Formulario urgente

1. En `/solicitudes/urgente`, revisar los campos de disponibilidad.

**Esperado**: no hay selección de fechas, días ni franjas; se muestra "Lo antes posible" como disponibilidad fija. Título, descripción, oficio opcional, ubicación y fotos siguen disponibles con sus validaciones habituales.

### E3. Advertencia de costos y confirmación

1. Completar título, descripción y una dirección válida del autocompletado.
2. Verificar el aviso visible sobre tarifas diferenciadas y pago previo de la visita técnica.
3. Presionar "Publicar solicitud urgente".

**Esperado**: se abre un diálogo que reitera urgencia, disponibilidad inmediata y condiciones de costo. "Cancelar" cierra el diálogo sin publicar y conserva los datos.

### E4. Publicación exitosa

1. Confirmar en el diálogo.

**Esperado**:
- Se muestra la pantalla "Solicitud urgente publicada" con insignia "Urgente" y disponibilidad "Lo antes posible".
- Si `notifiedProfessionalsCount > 0`, el mensaje indica cuántos profesionales elegibles fueron alertados.
- Si `notifiedProfessionalsCount === 0`, el mensaje informa que no hubo profesionales disponibles en ese momento pero que la solicitud urgente ya quedó publicada.
- En el backend, `ServiceRequest.isUrgent = true` y `ServiceRequest.status = OPEN`.
- En `GET /api/v1/clients/me/service-requests`, la solicitud aparece con `isUrgent: true`.

### E5. Insignia en "Mis solicitudes" y detalle

1. Ir a `/solicitudes`.
2. Abrir el detalle de la solicitud urgente recién creada.

**Esperado**: la solicitud recién creada muestra la insignia "Urgente" y "Lo antes posible" tanto en el listado como en la vista de detalle; las solicitudes convencionales no muestran la insignia.

### E6. Alerta prioritaria al profesional

1. Con el profesional elegible logueado en otra sesión, abrir su panel de solicitudes/notificaciones.
2. Publicar la solicitud urgente desde el Cliente.

**Esperado**: el profesional recibe la notificación/alerta en tiempo real con la solicitud marcada como urgente en su feed; un profesional con `accepts_urgent=false`, inactivo, no verificado o fuera de cobertura no la recibe.

### E7. Sin profesionales elegibles

1. Publicar una solicitud urgente con un oficio sin profesionales elegibles disponibles.

**Esperado**: la publicación responde 201 con `notifiedProfessionalsCount: 0`, la solicitud queda `OPEN` y visible en el feed, y el Cliente ve el mensaje de que no hubo profesionales disponibles en ese momento pero su solicitud urgente ya está publicada, sin que la operación falle.

### E8. Error y reintento

1. Detener el backend o simular un error 5xx al confirmar.
2. Verificar el mensaje de error y reintentar con el backend disponible.

**Esperado**: se muestra un mensaje de error claro, el formulario conserva todos los datos y aparece un botón "Reintentar"; el reintento publica una única solicitud urgente y no duplica el pedido.

### E9. Doble envío

1. Hacer doble clic rápido en "Confirmar y publicar".

**Esperado**: el botón se deshabilita durante el envío y se crea una sola solicitud.

### E10. Control de acceso

1. Abrir `/solicitudes/urgente` sin sesión o con rol Profesional.

**Esperado**: redirección a login o al panel correspondiente con el mensaje de permisos; el formulario no se muestra.

## Notas de verificación manual

**Estado de la implementación (2026-11-13)**: E1–E10 (T040, T044) **no se ejecutaron manualmente**: no había backend ni navegador en esta sesión. La cobertura automatizada que sí se ejecutó: `npm run lint`, `npm run typecheck`, `npm run test` (268 archivos, 2706 tests OK) y tests unitarios backend `ServiceRequestServiceImplTest`, `UrgentProfessionalMatcherTest`, `ServiceRequestControllerSecurityTest` (OK). Pendiente: recorrer E6/E7 con backend real y confirmar por logs que cancelar una urgente no genera alertas nuevas (T045).

Riesgo/alcance aceptado para esta iteración:

- **SC-005 (95% de las alertas en ≤ 10 s)**: no se automatiza. Se valida con pruebas manuales cronometradas y con los logs del backend (`UrgentServiceRequestListener` y el despacho de notificaciones), registrando la marca de tiempo de creación y la de envío de la alerta.
- **SC-006 (0% de alertas a profesionales no elegibles)**: no se automatiza. Se valida con pruebas manuales usando un profesional no elegible (`accepts_urgent=false`, inactivo, no verificado o fuera de cobertura) y revisando en los logs del backend que no recibe la notificación.
- Ambas métricas quedan documentadas como verificación manual/logs en esta iteración; su automatización queda como deuda técnica futura y no bloquea la entrega de US 37.

## Resultado esperado global

- El flujo urgente se completa en menos de 2 minutos.
- El 100% de las publicaciones muestra el aviso de costos antes de confirmar.
- La insignia "Urgente" aparece en la confirmación, en "Mis solicitudes", en el detalle y en el feed del Profesional.
- Las alertas llegan solo a profesionales elegibles y el Cliente recibe el mensaje correspondiente a `notifiedProfessionalsCount`.
