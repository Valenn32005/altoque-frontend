# Environment Configuration Contract

**Feature**: `00-frontend-inicio`  
**Date**: 2026-10-15  

---

## Variables de Entorno de la Aplicación Frontend

De acuerdo con el **Principio Constitucional IV (Environment-Driven Configuration)**, todas las URLs y parámetros variables deben inyectarse mediante variables de entorno en tiempo de construcción o ejecución local.

En Vite, solo las variables que comiencen con el prefijo `VITE_` son expuestas al código cliente mediante `import.meta.env.VITE_*`.

| Variable | Tipo | Requerida | Valor por defecto (Local) | Descripción |
| :--- | :---: | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | string (URL) | Sí | `http://localhost:8080` | URL base del servidor backend de AlToque donde se expone la API REST. |
| `VITE_APP_TITLE` | string | No | `AlToque - Marketplace de Servicios` | Título desplegado en la barra superior o cabecera de la aplicación. |
| `VITE_ENABLE_MOCK_API` | boolean | No | `false` | Flag opcional para activar respuestas mock en desarrollo si el backend no está disponible. |

---

## Archivo `.env.example` Requerido

```bash
# URL base del backend de AlToque (Spring Boot)
VITE_API_BASE_URL=http://localhost:8080

# Título de la aplicación
VITE_APP_TITLE=AlToque - Marketplace de Servicios

# Flags de desarrollo
VITE_ENABLE_MOCK_API=false
```
