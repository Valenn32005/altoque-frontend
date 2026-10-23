# Quickstart & Validation Guide: US 5 - Crear Solicitud de Servicio (Frontend)

**Feature**: `05-publicar-solicitud`
**Date**: 2026-10-23

## 1. Requisitos Previos

- Node 18+ (o el usado por el equipo). Backend de ALToque corriendo en local (ver specs del backend) o en la infraestructura compartida con `VITE_API_BASE_URL` apuntando al backend.
- Archivo `.env` del front a partir de `.env.example` con la URL del backend.

## 2. Puesta en Marcha

```bash
npm install
npm run dev
```

Verificar que `npm run build` y `npm run test` pasan en limpio antes de la validación manual.

## 3. Validación E2E de la publicación

1. Iniciar sesión con una cuenta **cliente**.
2. Desde el dashboard (rol cliente), usar el CTA `data-testid="new-solicitud-cta"` o la ruta directa `http://localhost:5173/solicitudes/nueva`.
3. Completar:
   - **Título**: "Instalación de termotanque"
   - **Descripción**: "El termotanque pierde agua por la base; no calienta."
   - **Oficio**: seleccionar un oficio del catálogo (opcional).
   - **Ubicación y disponibilidad**: completar.
   - **Fotos**: adjuntar 1–5 imágenes .jpg/.png y ver la preview.
4. Presionar **Publicar**:
   - El botón queda deshabilitado mientras se envía (doble clic no duplica).
   - Al terminar se muestra la confirmación **"¡Solicitud publicada!"**.
5. Con "Ver mis solicitudes" (`data-testid="see-my-requests"`) verificar que la solicitud nueva figura en Abierta, con oficio, ubicación, fecha y cantidad de fotos.

## 4. Validación de errores de la interfaz

| Caso | Cómo forzarlo | Mensaje esperado |
|---|---|---|
| Campo obligatorio vago | borrar título/descripción/ubicación/disponibilidad | "X es obligatorio/a." |
| Texto fuera de límite | pegar 201/501/256 caracteres | "X no puede superar los N caracteres." |
| Fotos de más | adjuntar 6 fotos | "Podés adjuntar hasta 5 fotos por solicitud." |
| Formato inválido | adjuntar .gif/.pdf | "Formato no válido. Solo se admiten JPG, JPEG o PNG." |
| Peso total | adjuntar fotos que sumen > 30 MB | "El peso total de las fotos supera los 30 MB." |
| Sesión inválida | token vencido | "Sesión no válida. Iniciá sesión nuevamente." |
| Sin backend | apagar la API y enviar | "No se pudo conectar con el servidor." |

## 5. Cobertura automática

- `src/services/solicitudService.test.ts` — multipart exacto, `trade_code` omitido si vacío, mapeo de errores.
- `src/utils/solicitudValidation.test.ts` — límites, formatos y peso.
- `src/hooks/useCreateSolicitud.test.ts` — éxito, error, bloqueo de doble envío.
- `src/pages/NewSolicitudPage.test.tsx` — render, validación, pantalla de éxito.
