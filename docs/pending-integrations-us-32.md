# Documentación de Integraciones Pendientes: US 32 - Ver Perfil del Cliente

**Historia de Usuario**: US 32 - Ver perfil del Cliente (frontend)  
**Fecha**: 2026-10-19  
**Estado**: Implementado y testeado. Puntos de enlace documentados como pendientes para futuras historias.

---

## 1. Puntos de Acceso al Perfil del Cliente

De acuerdo a los criterios de aceptación de la US 32:
> *El Profesional puede acceder al perfil del Cliente desde el detalle de una Solicitud o desde un chat activo.*

Dado que las pantallas de **Detalle de Solicitud** y de **Chat Activo** corresponden a historias de usuario independientes y posteriores, se establecen los siguientes contratos de navegación para su futura incorporación:

### 1.1. Detalle de una Solicitud (`/solicitudes/:solicitudId` o `/requests/:requestId`)
- **Punto de integración visual**: En la sección de datos del cliente solicitante (encabezado o tarjeta lateral de la solicitud).
- **Acción / Componente**: Botón o enlace interactivo con el texto `"Ver perfil del cliente"`.
- **Ruta destino**: `/clients/${solicitud.clientId}` o `/clientes/${solicitud.clientId}`.
- **Ejemplo en React Router**:
  ```tsx
  import { Link } from 'react-router-dom';

  <Link
    to={`/clients/${solicitud.clientId}`}
    className="btn out sm"
  >
    Ver perfil del cliente
  </Link>
  ```

### 1.2. Chat Activo (`/chats/:chatId` o `/mensajes/:chatId`)
- **Punto de integración visual**: En la barra superior (header) de la conversación con el cliente, junto al nombre y avatar del cliente, o en el menú contextual del chat.
- **Acción / Componente**: Botón con el texto `"Ver perfil del cliente"` o avatar clickeable.
- **Ruta destino**: `/clients/${chat.clientId}` o `/clientes/${chat.clientId}`.
- **Ejemplo en React Router**:
  ```tsx
  import { useNavigate } from 'react-router-dom';

  const navigate = useNavigate();

  <button
    type="button"
    onClick={() => navigate(`/clients/${chat.clientId}`)}
    className="btn out sm"
  >
    Ver perfil del cliente
  </button>
  ```

---

## 2. Entorno y Rutas Disponibles

La aplicación cuenta con las siguientes rutas operativas para consultar el perfil:

| Ruta | Descripción |
| :--- | :--- |
| `/clients/:clientId` | Vista del perfil de Cliente para profesionales (ID numérico de cliente en URL). |
| `/clientes/:clientId` | Alias en español para la misma vista. |

Además, desde la página principal (`/`), se dispone de una sección interactiva de simulación que permite probar:
1. Acceso simulado desde Detalle de Solicitud (Cliente con historial y reseñas).
2. Acceso simulado desde Chat Activo (Cliente sin reseñas registradas).
3. Simulación de Error 400 (ID con formato inválido).
4. Simulación de Error 404 (Cliente no encontrado).
