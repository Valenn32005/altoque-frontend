# Feature Specification: US 32 - Ver Perfil del Cliente (Frontend)

**Feature Branch**: `feature/us-32-perfil-cliente`  
**Created**: 2026-10-19  
**Status**: In Progress  

## User Description & Value Proposition

**Como** Profesional de AlToque  
**Quiero** visualizar el perfil de un Cliente  
**Para** conocer su reputación e historial dentro de la plataforma antes de enviar una cotización de trabajo.

---

## Criterios de Aceptación

1. **Acceso**: El Profesional puede acceder al perfil del Cliente a través de su ruta (`/clients/:clientId` o `/clientes/:clientId`), originado desde el detalle de una Solicitud o desde un chat activo. (Si las pantallas de Solicitud o Chat aún no existen en el frontend, se proveen enlaces pendientes/demostración documentados).
2. **Información básica**: Se muestra nombre completo (`fullName`), foto de perfil (`avatarUrl` o imagen por defecto/avatar con iniciales) y ubicación aproximada/zona (`approximateZone`).
3. **Calificación promedio**: Se muestra la calificación promedio en estrellas y formato decimal otorgada por otros Profesionales (`averageRating` y `totalReviewsCount`).
4. **Historial de actividad**: Se muestra la cantidad de solicitudes publicadas (`totalRequestsCount`) y las contrataciones concretadas (`completedHiringsCount`).
5. **Comentarios de profesionales**: Se muestra el listado de comentarios y calificaciones dejadas por otros Profesionales, con leyenda explícita indicando que es visible únicamente para la comunidad de Profesionales.

---

## Integración con el Backend

Consume `GET /api/v1/clients/{clientId}/profile` con encabezado `Authorization: Bearer <jwt>`.

### Respuesta Exitosa (HTTP 200)
```json
{
  "clientId": "uuid",
  "fullName": "Nombre y Apellido",
  "avatarUrl": "https://... o null",
  "approximateZone": "Palermo, CABA",
  "memberSince": "2026-01-15T10:00:00Z",
  "averageRating": 4.5,
  "totalReviewsCount": 12,
  "totalRequestsCount": 5,
  "completedHiringsCount": 4,
  "reviews": [
    {
      "reviewId": "uuid",
      "rating": 5,
      "comment": "Excelente cliente, muy clara la comunicación y pago al toque.",
      "createdAt": "2026-10-10T14:30:00Z",
      "professionalName": "Juan Pérez"
    }
  ]
}
```

### Respuestas de Error
Formato homogéneo: `{ "timestamp": "ISO", "status": number, "error": string, "message": string, "path": string }`
- **400**: Identificador del cliente con formato inválido.
- **401**: Usuario no autenticado (token ausente o inválido).
- **403**: Usuario no autorizado (no posee rol Profesional).
- **404**: Cliente inexistente o dado de baja.
- **Fallo de red**: Error de conectividad / servidor inalcanzable.

---

## Estados Visuales de la Pantalla

1. **Cargando**: Estado interactivo con feedback visual accesible mientras se obtiene la información del cliente.
2. **Perfil con datos**: Visualización completa del perfil, métricas de historial y reseñas.
3. **Cliente sin reseñas**: Calificación promedio en 0 y lista de reseñas vacía con mensaje explicativo amigable ("Este cliente todavía no tiene calificaciones.").
4. **Avatar ausente**: Fallback visual estilizado mediante avatar de iniciales con la paleta de Cliente (`#178052`) o imagen genérica.
5. **Mensajes diferenciados de error**:
   - 400: "El identificador del cliente no tiene un formato válido."
   - 401: "Debés iniciar sesión como profesional para consultar este perfil."
   - 403: "Acceso denegado. Esta información es visible únicamente para profesionales verificados."
   - 404: "El cliente solicitado no existe o no se encuentra disponible."
   - Fallo de Red: "Error de conexión. Verificá tu conexión a internet o intentá nuevamente más tarde."

---

## Alcance y Delimitación

- **En Alcance**: Pantalla de perfil de Cliente (`ClientProfilePage`), componentes visuales asociados, hook de consulta (`useClientProfile`), servicio API (`clientProfileService`), interfaces TypeScript (`src/types/clientProfile.ts`), ruta SPA (`/clients/:clientId`) y pruebas automatizadas con Vitest y React Testing Library.
- **Fuera de Alcance**: Sistema de login y gestión de sesiones JWT completa, publicación de solicitudes, creación o edición de reseñas, chat en tiempo real.
