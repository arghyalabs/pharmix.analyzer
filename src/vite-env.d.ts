/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL for the Pharmix backend API (e.g., https://your-api.onrender.com) */
  readonly VITE_API_BASE_URL?: string;
  /** Backend URL for Vite dev server proxy (development only) */
  readonly VITE_BACKEND_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}