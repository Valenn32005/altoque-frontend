# Quickstart & Validation Guide: US 17 - Editar Solicitud Activa (Frontend)

**Feature**: `17-editar-solicitud-activa`
**Date**: 2026-10-23

## 1. Requisitos Previos

Mismos requisitos de la US 5 (Node, `.env`, backend corriendo) y una cuenta cliente con al menos una solicitud publicada (publicala con la guía de la US 5).

## 2. Puesta en Marcha

```bash
npm install
npm run dev
```

## 3. Validación E2E de la edición

1. Iniciar sesión con la cuenta cliente → Dashboard → CTA `data-testid="my-solicitudes-cta"` (o `/solicitudes`).
2. En el listado, verificar:
   - Orden más recientes primero y badge de estado (Abierta / En cotización / ...).
   - Meta de cada tarjeta: oficio · ubicación · "Publicada el ..." · N fotos.
   - Las solicitudes activas tienen acción **Editar**; las no editables muestran el hint `data-testid="not-editable-hint"` y no la ofrecen.
3. Entrar en Editar sobre una solicitud activa:
   - El formulario aparece precargado (título, descripción, oficio, ubicación, disponibilidad, galería actual).
4. **Caso conservar fotos**: modificar solo el título → Guardar → se muestra "Cambios guardados" con el mismo N de fotos; al volver al listado, el título nuevo aparece.
5. **Caso reemplazar fotos**: seleccionar una o más fotos nuevas (el conjunto actual se reemplaza por completo) → Guardar → al volver al listado, verificar la galería nueva y su cantidad.
6. Verificar que no hay doble envío (doble clic en Guardar no duplica la edición).

## 4. Validación de errores

| Caso | Cómo forzarlo | Resultado esperado |
|---|---|---|
| 409 estado no editable | cambiar el estado a HIRED desde otra vía y guardar desde la pantalla ya abierta | Mensaje del backend: "La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede editarse." |
| 404 | URL con id inexistente `/solicitudes/9999/editar` | "La solicitud solicitada no existe." y botón "Volver a mis solicitudes" |
| Sesión expirada | token vencido | "Sesión no válida. Iniciá sesión nuevamente." |
| Sin backend | API apagada | "No se pudo conectar con el servidor." |
| Validación | campo vacío / > límite | Mensajes inline idénticos a la creación |

## 5. Cobertura automática

- `solicitudService.test.ts`: listado/detalle/edición (con y sin `photos`), errores por HTTP.
- `useMisSolicitudes.test.ts`, `useUpdateSolicitud.test.ts`: estados y anti-doble-envío.
- `EditSolicitudPage.test.tsx`, `MisSolicitudesPage.test.tsx`: precarga, envío, 409, acciones según estado.
