/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base de la API backend de AlToque (ej. http://localhost:8080) */
  readonly VITE_API_BASE_URL: string;
  readonly VITE_APP_TITLE: string;
  readonly VITE_GOOGLE_CLIENT_ID: string;
  readonly VITE_ENABLE_MOCK_API: string;
  /** Identificador público de cliente OAuth 2.0 de Google Identity Services */
  readonly VITE_GOOGLE_CLIENT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
