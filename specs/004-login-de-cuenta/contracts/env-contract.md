# Environment Variables Contract

**Feature**: `004-login-de-cuenta`  
**Date**: 2026-10-19  

---

## Variables de Entorno Requeridas

Conforme al **Principio Constitucional IV (Environment-Driven Configuration)**, todas las variables externas se configuran mediante el archivo `.env` utilizando el prefijo `VITE_` requerido por Vite.

| Variable | Tipo | Obligatoria | Valor Predeterminado Local | Descripción |
|---|---|:---:|---|---|
| `VITE_API_BASE_URL` | String (URL) | **Sí** | `http://localhost:8080` | URL base de la API backend de AlToque donde se exponen los endpoints `/api/v1/login` y `/api/v1/health`. |
| `VITE_GOOGLE_CLIENT_ID` | String | **No** (opcional en dev) | `""` | Identificador público de cliente OAuth 2.0 emitido por Google Cloud Console para habilitar Google Identity Services. Si está vacío, el botón de Google opera en modo informativo/simulado. |

---

## Plantilla `.env.example`

```bash
# URL base de la API Backend de AlToque (Spring Boot)
VITE_API_BASE_URL=http://localhost:8080

# Google OAuth 2.0 Web Client ID para inicio de sesión federado
VITE_GOOGLE_CLIENT_ID=your-google-client-id-here.apps.googleusercontent.com
```

### Reglas de Seguridad
1. Se prohíbe commitear archivos `.env` o `.env.local` con claves o secretos. El archivo `.gitignore` debe contener siempre `.env*` excepto `.env.example`.
2. Las variables de entorno en el cliente son públicas y visibles en el bundle compilado. Por ningún motivo debe alojarse un `client_secret` de Google en el frontend.
