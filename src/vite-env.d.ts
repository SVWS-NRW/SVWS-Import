/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SVWS_URL: string
  readonly VITE_SVWS_SCHEMA: string
  readonly VITE_SVWS_USERNAME: string
  readonly VITE_SVWS_PASSWORD: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  /** Vorbelegung durch SVWS-Tools (optionale Datei ../svws-tools-config.js) */
  SVWS_TOOLS_CONFIG?: { serverUrl?: string; schema?: string }
}
